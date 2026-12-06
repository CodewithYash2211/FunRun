-- Run on a disposable database after migration 013. Everything rolls back.
begin;
set local search_path = pg_catalog, extensions;

create function pg_temp.check(ok boolean, label text) returns void
language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL: %',label; end if;
  raise notice 'PASS: %',label;
end $$;

create function pg_temp.route(coords jsonb, offset_seconds int)
returns jsonb language sql as $$
  select jsonb_build_object('start',s,'end',s+jsonb_array_length(coords)*4000,
    'fixes',jsonb_agg(jsonb_build_array(s+(i-1)*4000,p->0,p->1,4,false) order by i))
  from jsonb_array_elements(coords) with ordinality points(p,i)
  cross join (select (extract(epoch from transaction_timestamp())*1000)::bigint-offset_seconds*1000 as s) t
  group by s
$$;

do $$
declare
  g record;
  open_path geometry := st_geomfromtext('LINESTRING (73 19,73.0001 19,73.0002 19)',4326);
  loop_path geometry := st_geomfromtext('LINESTRING (73 19,73.0004 19,73.0004 19.0004,73 19.0004,73.00001 19.00001)',4326);
  closed_path geometry := st_setpoint(loop_path,4,st_startpoint(loop_path));
  figure_eight geometry := st_geomfromtext('LINESTRING (73 19,73.0003 19.0003,73 19.0003,73.0003 19,73 19)',4326);
  lead_in geometry := st_geomfromtext('LINESTRING (72.9997 19,73 19,73.0003 19,73.0003 19.0003,73 19.0003,73 19)',4326);
  start int8 := (extract(epoch from transaction_timestamp())*1000)::int8-60000;
  evidence jsonb;
begin
  select * into g from funrun_game.capture(array[open_path],array[5::float8]);
  perform pg_temp.check(g.kind='trail' and st_isvalid(g.shape) and st_area(g.shape::geography)>500,'measured open route gets a valid 10 m corridor');
  perform pg_temp.check(abs(funrun_game.covered_m(open_path,g.shape)-st_length(open_path::geography))<0.001,
    'fully covered measured edges keep their complete distance on native PostGIS');
  select * into g from funrun_game.capture(array[loop_path],array[5::float8]);
  perform pg_temp.check(g.kind='trail' and st_isvalid(g.shape),'near endpoints stay open');
  select * into g from funrun_game.capture(array[closed_path],array[5::float8]);
  perform pg_temp.check(g.kind='area' and st_area(g.shape::geography)>1000,'measured closed loop produces an area');
  select * into g from funrun_game.capture(array[lead_in],array[5::float8]);
  perform pg_temp.check(g.kind='mixed' and st_isvalid(g.shape),'measured loop and trail on one continuous path');
  select * into g from funrun_game.capture(array[figure_eight],array[5::float8]);
  perform pg_temp.check(g.kind='area' and st_numgeometries(g.shape)=2,'node self-crossing into two valid loops');
  select * into g from funrun_game.capture(array[closed_path,st_translate(closed_path,0.002,0)],array[5::float8,5::float8]);
  perform pg_temp.check(g.kind='area' and st_numgeometries(g.shape)=2,'union multiple disjoint loop areas');
  select * into g from funrun_game.capture(array[open_path,open_path],array[5::float8,5::float8]);
  perform pg_temp.check(st_area(g.shape::geography)<800,'repeat corridor does not double geographical area');

  evidence := jsonb_build_array(jsonb_build_object('start',start,'end',start+60000,'fixes',jsonb_build_array(
    jsonb_build_array(start,19,73,4,false),jsonb_build_array(start+2000,19,73.00006,4,false),
    jsonb_build_array(start+8000,19,73.0002,70,false),jsonb_build_array(start+15000,19,73.0002,4,false),
    jsonb_build_array(start+17000,19,73.00026,4,false),jsonb_build_array(start+18000,19,73.00040,4,true)
  )));
  perform pg_temp.check((select count(distinct path_num)=2 and count(*)=4 from funrun_game.measured(evidence,clock_timestamp())),
    'significant signal loss splits paths and weak or mocked fixes are excluded');
  begin
    perform * from funrun_game.measured(jsonb_set(evidence,'{0,fixes,1,0}',to_jsonb(start-1)),clock_timestamp());
    raise exception 'invalid timestamp accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform * from funrun_game.measured(jsonb_set(evidence,'{0,fixes,1,1}','92'),clock_timestamp());
    raise exception 'invalid latitude accepted';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform * from funrun_game.measured(evidence || evidence,clock_timestamp());
    raise exception 'overlapping recording windows accepted';
  exception when invalid_parameter_value then null;
  end;
  perform pg_temp.check(true,'bad coordinates, timestamps and overlapping windows are rejected');
end $$;

insert into auth.users (id) values
  ('a0000000-0000-0000-0000-000000000001'),
  ('b0000000-0000-0000-0000-000000000002'),
  ('c0000000-0000-0000-0000-000000000003');
insert into public.profiles(id,display_name)
select id,case left(id::text,1) when 'a' then 'Runner A' when 'b' then 'Runner B' else 'Runner C' end
from auth.users where id in (
  'a0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000003'
);

do $$
declare
  a uuid := 'a0000000-0000-0000-0000-000000000001';
  b uuid := 'b0000000-0000-0000-0000-000000000002';
  c uuid := 'c0000000-0000-0000-0000-000000000003';
  straight jsonb := '[[19,73],[19,73.00010],[19,73.00020]]';
  lap jsonb := '[[19,73],[19,73.00010],[19,73.00020],[19,73.00010],[19,73]]';
  short_route jsonb := '[[19,73.00004],[19,73.00009],[19,73.00014]]';
  claim_evidence jsonb := jsonb_build_array(pg_temp.route(straight,300));
  r jsonb;
  first_result jsonb;
  area_id uuid;
  battle_id uuid;
  initial_distance float8;
  defense_target float8;
begin
  perform set_config('request.jwt.claim.sub',a::text,true);
  first_result := public.funrun_submit('1700000000001','claim',null,claim_evidence);
  area_id := (first_result->'territory'->>'id')::uuid;
  initial_distance := (first_result->'territory'->>'basisM')::float8;
  perform pg_temp.check(first_result->>'status'='claimed' and initial_distance between 20 and 25,'authenticated unclaimed trail is awarded');
  perform pg_temp.check(public.funrun_submit('1700000000001','claim',null,claim_evidence)=first_result,'same activity returns exact receipt');
  perform pg_temp.check(public.funrun_submit('1700000000002','claim',null,claim_evidence)->>'status'='rejected','same evidence with a new activity id does not earn rewards');
  perform pg_temp.check(public.funrun_submit('1700000000003','claim',null,jsonb_build_array(pg_temp.route(straight,310)))->>'status'='no_area',
    'same-owner overlap cannot count again');
  r := public.funrun_submit('1700000000004','claim',null,jsonb_build_array(pg_temp.route('[[19,73.00017],[19,73.00027],[19,73.00037]]',320)));
  perform pg_temp.check(r->>'status'='claimed','same owner can expand by capturing only new area');

  perform set_config('request.jwt.claim.sub',b::text,true);
  r := public.funrun_submit('1700000000005','claim',null,jsonb_build_array(pg_temp.route('[[19,73.00032],[19,73.00042],[19,73.00052]]',330)));
  perform pg_temp.check(r->>'status'='claimed' and not exists (
    select 1 from funrun_game.territories t1 join funrun_game.territories t2 on t1.id<t2.id
    where st_area(st_collectionextract(st_intersection(t1.shape,t2.shape),3)::geography)>0.01
  ),'rival overlap is removed, with no overlapping ownership');
  begin
    perform public.funrun_configure(area_id,'Rival edit',initial_distance);
    raise exception 'rival edited challenge';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub',a::text,true);
  begin
    perform public.funrun_configure(area_id,'Loop lane',initial_distance*3.01);
    raise exception 'invalid target accepted';
  exception when invalid_parameter_value then null;
  end;
  perform public.funrun_configure(area_id,'Loop lane',initial_distance*1.2);
  perform set_config('request.jwt.claim.sub',b::text,true);
  r := public.funrun_begin_challenge(area_id,'attack');
  battle_id := (r->>'id')::uuid;
  perform pg_temp.check(abs((r->>'targetM')::float8-initial_distance*1.2)<0.001,'attack ticket snapshots configured challenge');
  update funrun_game.challenges set opened_at=clock_timestamp()-interval '10 minutes' where id=battle_id;

  perform set_config('request.jwt.claim.sub',c::text,true);
  begin
    perform public.funrun_begin_challenge(area_id,'attack');
    raise exception 'concurrent challenge accepted';
  exception when invalid_parameter_value then null;
  end;
  perform pg_temp.check(public.funrun_submit('1700000000010','attack',battle_id,jsonb_build_array(pg_temp.route(lap,90)))->>'status'='rejected',
    'another player cannot use the attack ticket');
  perform set_config('request.jwt.claim.sub',a::text,true);
  begin
    perform public.funrun_configure(area_id,'Locked',initial_distance);
    raise exception 'active challenge edited';
  exception when invalid_parameter_value then null;
  end;

  perform set_config('request.jwt.claim.sub',b::text,true);
  r := public.funrun_submit('1700000000011','attack',battle_id,jsonb_build_array(pg_temp.route('[[19.001,73],[19.001,73.0002],[19.001,73.0004]]',140)));
  perform pg_temp.check(r->>'status'='short' and (r->>'eligibleM')::float8=0,'outside-only activity has no eligible meters');
  r := public.funrun_submit('1700000000012','attack',battle_id,jsonb_build_array(pg_temp.route('[[19,72.9998],[19,73],[19,73.0001],[19,73.0002],[19,73.0004]]',180)));
  perform pg_temp.check(r->>'status'='contested' and (r->>'eligibleM')::float8 between 30 and 48,
    'straddling route scores only the clipped portions');
  perform pg_temp.check((select owner=a from funrun_game.territories where id=area_id),'attack success starts defense without transfer');
  defense_target := (r->>'eligibleM')::float8;
  update funrun_game.challenges set contested_at=clock_timestamp()-interval '9 minutes' where id=battle_id;
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform pg_temp.check((public.funrun_begin_challenge(area_id,'defense')->>'targetM')::float8=defense_target,'defense target equals actual validated attack meters');

  r := public.funrun_submit('1700000000013','defense',battle_id,jsonb_build_array(pg_temp.route(short_route,120)));
  perform pg_temp.check(r->>'status'='short','a single short defense leaves the territory contested');
  r := public.funrun_submit('1700000000014','defense',battle_id,jsonb_build_array(pg_temp.route(short_route,180)));
  perform pg_temp.check(r->>'status'='short','separate defenses do not stack');
  r := public.funrun_submit('1700000000015','defense',battle_id,jsonb_build_array(
    pg_temp.route(straight,240),pg_temp.route('[[19,73.0002],[19,73.0001],[19,73]]',120)
  ));
  perform pg_temp.check(r->>'status'='defended' and (select owner=a from funrun_game.territories where id=area_id),
    'one defense may have separate pause segments and retains ownership');

  perform set_config('request.jwt.claim.sub',b::text,true);
  battle_id := (public.funrun_begin_challenge(area_id,'attack')->>'id')::uuid;
  update funrun_game.challenges set opened_at=clock_timestamp()-interval '10 minutes' where id=battle_id;
  r := public.funrun_submit('1700000000016','attack',battle_id,jsonb_build_array(pg_temp.route(short_route,130)));
  perform pg_temp.check(r->>'status'='short','short activity does not contest territory');
  r := public.funrun_submit('1700000000017','attack',battle_id,jsonb_build_array(pg_temp.route(short_route,150)));
  perform pg_temp.check(r->>'status'='short','separate attack activities cannot be combined');
  r := public.funrun_submit('1700000000018','attack',battle_id,jsonb_build_array(pg_temp.route(lap,110)));
  perform pg_temp.check(r->>'status'='contested','one complete attack qualifies after shorter attempts');
  update funrun_game.challenges set deadline=clock_timestamp()-interval '1 second' where id=battle_id;
  perform set_config('request.jwt.claim.sub',a::text,true);
  r := public.funrun_submit('1700000000019','defense',battle_id,jsonb_build_array(pg_temp.route(lap,120)));
  perform pg_temp.check(r->>'status'='rejected' and (select owner=b from funrun_game.territories where id=area_id),
    'expired defense transfers ownership before accepting a late activity');
  perform pg_temp.check((select basis_m>initial_distance and target_m=basis_m from funrun_game.territories where id=area_id)
    and (select count(*) from funrun_game.events where territory=area_id and kind='transferred')=1,
    'transfer updates default target basis and records exactly one ownership event');
  perform funrun_game.reconcile();
  perform pg_temp.check((select count(*) from funrun_game.events where territory=area_id and kind='transferred')=1,
    'deadline reconciliation is idempotent');
  perform set_config('request.jwt.claim.sub',b::text,true);
  r := public.funrun_game_home();
  perform pg_temp.check((r->'stats'->>'count')::int=2 and (r->'stats'->>'attacks')::int=2
     and (r->'leaderboard'->0->>'rank')::int=1 and (r->'stats'->>'areaM2')::float8>500,
    'leaderboard and profile stats read authoritative owned area and events');
  perform pg_temp.check(jsonb_array_length(public.funrun_territories(72.999,18.999,73.01,19.01))=3,
    'viewport returns intersecting territories with current ownership');
  r := public.funrun_territory_detail(area_id);
  perform pg_temp.check((r->>'mine')::boolean and r ? 'geometry' and not (r ? 'evidence'),
    'detail shows current ownership and only public gameplay fields');
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform pg_temp.check(not (public.funrun_territory_detail(area_id)->>'mine')::boolean,
    'previous owner sees the transferred territory as rival');
  perform pg_temp.check(not has_function_privilege('anon','public.funrun_submit(text,text,uuid,jsonb)','EXECUTE')
    and not has_function_privilege('anon','public.funrun_territory_detail(uuid)','EXECUTE')
    and not has_table_privilege('authenticated','funrun_game.territories','UPDATE'),
    'anonymous gameplay reads and writes and authenticated direct ownership writes are denied');
end $$;
rollback;
