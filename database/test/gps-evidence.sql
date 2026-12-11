-- Run with the fixture JSON set by verify-gameplay-release.ps1.
begin;
set local search_path = pg_catalog, extensions;

create function pg_temp.motion(spec jsonb, lat double precision, t bigint)
returns jsonb language sql as $$
  with entries as (
    select row_number() over(order by leg_num,step) as n, (leg->>1)::float8 as meters
    from jsonb_array_elements(spec->'legs') with ordinality as l(leg,leg_num)
    cross join lateral generate_series(1,(leg->>0)::int) s(step)
    union all select 0,0
  ), points as (
    select n,73+sum(meters) over(order by n)/(111320*cos(radians(lat))) as lon from entries
  )
  select jsonb_build_array(jsonb_build_object('start',t,'end',t+1000*max(n),'fixes',jsonb_agg(
    jsonb_build_array(t+1000*n,lat,lon,(spec->>'accuracy')::float8,coalesce(n=(spec->>'mockedAt')::int,false)) order by n)))
  from points
$$;

insert into auth.users(id) values ('a0160000-0000-4000-8000-000000000001'), ('b0160000-0000-4000-8000-000000000002');
insert into public.profiles(id,display_name) values
  ('a0160000-0000-4000-8000-000000000001','Evidence fixture A'),
  ('b0160000-0000-4000-8000-000000000002','Evidence fixture B');

do $$
declare
  a uuid := 'a0160000-0000-4000-8000-000000000001';
  b uuid := 'b0160000-0000-4000-8000-000000000002';
  cases jsonb := current_setting('funrun.test.motion')::jsonb;
  proposed boolean := to_regprocedure('funrun_game.competitive_motion(jsonb)') is not null;
  t bigint := (extract(epoch from now())*1000)::bigint-120000;
  spec jsonb;
  evidence jsonb;
  response jsonb;
  seq int := 0;
  expected text;
  actual text;
  before_events int;
  before_owned int;
  fid text;
  territory_id uuid;
  ticket uuid;
  test_car jsonb := '{"legs":[[15,17]],"accuracy":3}';
  test_walk jsonb := '{"legs":[[70,4]],"accuracy":3}';
  jitter jsonb;
begin
  jitter := jsonb_build_array(jsonb_build_object('start',t,'end',t+2000,'fixes',jsonb_build_array(
    jsonb_build_array(t,19,73,14,false),jsonb_build_array(t+1000,19.00005,73,14,false),jsonb_build_array(t+2000,19,73,14,false)
  )));
  if (select count(*) from funrun_game.measured(jitter,now())) <> (case when proposed then 1 else 3 end) then
    raise exception 'Isolated position spike outcome did not match the expected baseline or candidate';
  end if;
  raise notice 'PASS isolated noisy spike yields % measured points',case when proposed then 1 else 3 end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  for spec in select value from jsonb_array_elements(cases) loop
    seq := seq+1;
    fid := (1700160000000+seq)::text;
    evidence := pg_temp.motion(spec,0.005*seq,t);
    before_events := (select count(*) from funrun_game.events);
    before_owned := (select count(*) from funrun_game.territories where owner=a);
    response := public.funrun_submit(fid,'claim',null,evidence);
    actual := coalesce(response->>'evidenceStatus',response->>'status');
    expected := spec->>'expected';
    if proposed and actual is distinct from (case when expected='valid' then 'claimed' else expected end) then
      raise exception 'Expected % for %, got %',expected,spec->>'name',response;
    end if;
    if proposed and expected<>'valid' and (
      (select count(*) from funrun_game.events)<>before_events or
      (select count(*) from funrun_game.territories where owner=a)<>before_owned or
      public.funrun_submit(fid,'claim',null,evidence) is distinct from response or
      public.funrun_submit((1700160001000+seq)::text,'claim',null,evidence)->>'status'<>'rejected'
    ) then raise exception 'Rejected evidence changed competition or retry behavior'; end if;
    raise notice '[013 baseline or 014 candidate: %] % => %',proposed,spec->>'name',actual;
  end loop;

  evidence := pg_temp.motion(test_walk,0.2,t);
  territory_id := (public.funrun_submit('1700160000020','claim',null,evidence)->'territory'->>'id')::uuid;
  if territory_id is null then raise exception 'Could not seed the protected lane'; end if;
  if proposed then
    perform set_config('request.jwt.claim.sub',b::text,true);
    ticket := (public.funrun_begin_challenge(territory_id,'attack')->>'id')::uuid;
    update funrun_game.challenges set opened_at=now()-interval '5 minutes' where id=ticket;
    evidence := pg_temp.motion(test_car,0.2,t);
    response := public.funrun_submit('1700160000021','attack',ticket,evidence);
    if response->>'evidenceStatus' is distinct from 'suspicious' or
       (select state from funrun_game.challenges where id=ticket) is distinct from 'attempt' then
      raise exception 'Suspicious attack changed the challenge';
    end if;
    response := public.funrun_submit('1700160000022','attack',ticket,pg_temp.motion(test_walk,0.2,t+1000));
    if response->>'status' is distinct from 'contested' then raise exception 'Valid attack did not open defense: %', response; end if;
    update funrun_game.challenges set contested_at=now()-interval '3 minutes' where id=ticket;
    perform set_config('request.jwt.claim.sub',a::text,true);
    response := public.funrun_submit('1700160000023','defense',ticket,evidence);
    if response->>'evidenceStatus' is distinct from 'suspicious' or
       (select state from funrun_game.challenges where id=ticket) is distinct from 'contested' then
      raise exception 'Suspicious defense modified the challenge';
    end if;
    response := public.funrun_submit('1700160000024','defense',ticket,pg_temp.motion(test_walk,0.2,t+2000));
    if response->>'status' is distinct from 'defended' then raise exception 'Valid defense did not hold the lane: %', response; end if;
    if (public.funrun_game_home()->'stats'->>'defenses')::int<>1 or
      (select owner from funrun_game.territories where id=territory_id)<>a then
      raise exception 'Defense or ranking was counted incorrectly';
    end if;
    raise notice 'PASS suspicious challenge evidence withheld and legitimate attack/defense preserved';

    evidence := jsonb_set(pg_temp.motion(test_walk,0.3,t),'{0,fixes,1,0}',to_jsonb(t));
    if public.funrun_submit('1700160000025','claim',null,evidence)->>'evidenceStatus' is distinct from 'invalid' then
      raise exception 'Malformed timestamp did not yield invalid evidence';
    end if;
  end if;
end $$;

-- Synthetic paired corridors and a measured spur. Area/perimeter gives an
-- approximate width for narrow strips. The experiment changes no claim rules.
with route as (select st_geomfromtext('LINESTRING(73 19,73.00018 19,73.00036 19,73.00054 19)',4326) as line),
original as (select st_buffer(line::geography,10)::geometry as shape from route),
variants as (
  select 'parallel '||m||' m' as label,st_translate(line,0,m/110700.0) as line
  from route cross join unnest(array[0,0.3,1,2.8,5.5]::float8[]) m
  union all select 'measured spur',st_addpoint(line,st_setsrid(st_makepoint(73.00054,19.00035),4326)) from route
), clipped as (
  select label,st_collectionextract(st_difference(st_buffer(line::geography,10)::geometry,shape),3) as parcel
  from variants cross join original
)
select label,st_numgeometries(parcel) as polygons,
  round(st_area(parcel::geography)::numeric,2) as new_m2,
  (select count(*) from st_dump(parcel) d where st_area(d.geom::geography)<0.01) as pieces_below_0_01_m2,
  round((2*st_area(parcel::geography)/nullif(st_perimeter(parcel::geography),0))::numeric,2) as approx_width_m
from clipped;

rollback;
