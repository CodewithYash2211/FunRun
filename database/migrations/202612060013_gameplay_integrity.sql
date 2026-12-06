begin;
set local search_path = pg_catalog, extensions;

-- Serialize all writers before reading ownership. API RPCs run at Read Committed.
-- A repeatable snapshot cannot see the winner's commit after waiting on a lock.
create or replace function funrun_game.lock_writes()
returns void language plpgsql volatile set search_path = pg_catalog
as $$
begin
  if current_setting('transaction_isolation') <> 'read committed' then
    raise feature_not_supported using message = 'Territory writes require Read Committed';
  end if;
  perform pg_advisory_xact_lock(19029421,1);
end $$;

create function funrun_game.overlap_m2(a geometry,b geometry)
returns double precision language sql immutable strict
set search_path = pg_catalog, extensions
as $$
  select case
    when not (a && b) or not st_relate(a,b,'2********') then 0
    when st_covers(a,b) then st_area(b::geography)
    when st_covers(b,a) then st_area(a::geography)
    else st_area(st_collectionextract(st_intersection(a,b),3)::geography)
  end
$$;

-- Existing material overlaps require a separate reviewed repair first.
select funrun_game.lock_writes();
do $$
begin
  if exists (
    select 1 from funrun_game.territories a join funrun_game.territories b
      on a.id<b.id and a.shape && b.shape
    where funrun_game.overlap_m2(a.shape,b.shape)>0.0001
  ) then
    raise check_violation using message = 'Material territory overlaps require a separate repair';
  end if;
end $$;

create function funrun_game.check_territory_ownership()
returns trigger language plpgsql volatile
set search_path = pg_catalog, extensions
as $$
begin
  perform funrun_game.lock_writes();
  if exists (
    select 1 from funrun_game.territories t
    where t.id<>new.id and t.shape && new.shape
      and funrun_game.overlap_m2(t.shape,new.shape)>0.0001
  ) then
    raise check_violation using message = 'Territory interiors overlap';
  end if;
  return new;
end $$;

create trigger territory_exclusive_ownership
before insert or update of shape,owner on funrun_game.territories
for each row execute function funrun_game.check_territory_ownership();

-- Some native GEOS/PostGIS builds return an empty overlay for a fully covered
-- WGS84 edge. Take its measured length directly when coverage is proven.
create function funrun_game.covered_m(edge geometry,territory geometry)
returns double precision language sql immutable strict
set search_path = pg_catalog, extensions
as $$
  select case
    when st_covers(territory,edge) then st_length(edge::geography)
    else st_length(st_collectionextract(st_intersection(edge,territory),2)::geography)
  end
$$;

-- Keep the internal signature for rollback while removing endpoint snapping.
create or replace function funrun_game.capture(paths geometry[], tolerances double precision[])
returns table (shape geometry, kind text)
language plpgsql immutable
set search_path = pg_catalog, extensions
as $$
declare
  i int;
  path geometry;
  enclosed geometry;
  all_enclosed geometry[] := '{}';
  trails geometry[] := '{}';
  open_part geometry;
  area_union geometry;
  trail_union geometry;
begin
  for i in 1..coalesce(array_length(paths,1),0) loop
    path := paths[i];
    select st_unaryunion(st_collect(d.geom)) into enclosed
    from st_dump(st_polygonize(array[st_node(path)])) d
    where st_area(d.geom::geography) >= 25;

    if enclosed is null then
      open_part := path;
    else
      all_enclosed := array_append(all_enclosed,enclosed);
      -- Noding can round an intersection by fractions of a millimeter. Treat
      -- the measured line touching an enclosed boundary as part of that loop.
      open_part := st_collectionextract(st_difference(path, st_buffer(enclosed::geography,0.1)::geometry),2);
    end if;
    if open_part is not null and not st_isempty(open_part) then
      trails := array_append(trails, st_buffer(open_part::geography, 10)::geometry);
    end if;
  end loop;
  area_union := st_unaryunion(st_collect(all_enclosed));
  trail_union := st_unaryunion(st_collect(trails));
  shape := funrun_game.polygons(st_unaryunion(st_collect(array_remove(array[area_union,trail_union],null))));
  kind := case when area_union is null then 'trail' when trail_union is null then 'area' else 'mixed' end;
  return next;
end $$;

create or replace function public.funrun_submit(
  p_activity_id text,p_kind text,p_challenge uuid,p_evidence jsonb
)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, extensions
as $$
declare
  caller uuid := funrun_game.actor();
  now_at timestamptz;
  digest bytea;
  receipt jsonb;
  battle funrun_game.challenges;
  item funrun_game.territories;
  paths geometry[];
  captured geometry;
  consumed geometry;
  saw_own boolean;
  saw_rival boolean;
  expanded boolean;
  capture_kind text;
  total_m double precision := 0;
  inside_m double precision := 0;
  point_count int;
  start_at timestamptz;
  end_at timestamptz;
begin
  if not coalesce(p_activity_id ~ '^[0-9]{10,16}$' and p_kind in ('claim','attack','defense')
     and (p_kind='claim')=(p_challenge is null) and p_evidence is not null and
     octet_length(p_evidence::text)<=2500000,false) then
    return jsonb_build_object('status','rejected','reason','Invalid territory submission');
  end if;
  perform funrun_game.lock_writes();
  digest := sha256(convert_to(p_evidence::text,'UTF8'));
  select case when s.evidence_hash=digest and s.kind=p_kind
      and s.challenge is not distinct from p_challenge then s.result
    else jsonb_build_object('status','rejected','reason','This activity ID already has a different submission') end
  into receipt from funrun_game.submissions s
  where s.actor=caller and s.activity_id=p_activity_id;
  if found then return receipt; end if;
  if exists (select 1 from funrun_game.submissions s where s.actor=caller and s.evidence_hash=digest) then
    return jsonb_build_object('status','rejected','reason','This GPS evidence was already submitted');
  end if;
  perform funrun_game.reconcile();
  now_at := clock_timestamp();

  if p_kind<>'claim' then
    select * into battle from funrun_game.challenges where id=p_challenge;
    if battle.id is null or battle.deadline<=now_at or
       not ((p_kind='attack' and battle.state='attempt' and battle.attacker=caller) or
            (p_kind='defense' and battle.state='contested' and battle.defender=caller)) then
      return jsonb_build_object('status','rejected','reason','This challenge is unavailable or its deadline passed');
    end if;
    select * into item from funrun_game.territories where id=battle.territory;
  end if;

  begin
    with fixes as materialized (
      select * from funrun_game.measured(p_evidence,now_at)
    ), lines as (
      select path_num,st_makeline(point order by ordinal) as geom,count(*) as points
      from fixes group by path_num having count(*)>=2
    )
    select array_agg(geom order by path_num),
      coalesce(sum(st_length(geom::geography)),0), coalesce(sum(points),0)
    into paths,total_m,point_count from lines;
    start_at := to_timestamp(((p_evidence->0->>'start')::bigint)::double precision / 1000);
    end_at := to_timestamp(((p_evidence->-1->>'end')::bigint)::double precision / 1000);
  exception when data_exception then
    receipt := jsonb_build_object('status','rejected','reason','Invalid GPS evidence');
  end;
  if receipt is null and (point_count<3 or total_m<10) then
    receipt := jsonb_build_object('status','rejected','reason','Too few usable measured GPS segments');
  end if;
  if receipt is null and p_kind<>'claim' and
     (start_at < case when p_kind='attack' then battle.opened_at else battle.contested_at end
       or end_at > now_at or end_at > battle.deadline) then
    receipt := jsonb_build_object('status','rejected','reason','Activity is outside the challenge window');
  end if;

  if receipt is null and p_kind='claim' then
    select g.shape,g.kind into captured,capture_kind from funrun_game.capture(paths,null) g;
    if captured is null or st_isempty(captured) or st_xmax(captured)-st_xmin(captured)>180 then
      receipt := jsonb_build_object('status','rejected','reason','No supported territory geometry');
    else
      select st_union(t.shape),
        coalesce(bool_or(t.owner=caller and funrun_game.overlap_m2(t.shape,captured)>0.0001),false),
        coalesce(bool_or(t.owner<>caller and funrun_game.overlap_m2(t.shape,captured)>0.0001),false)
      into consumed,saw_own,saw_rival from funrun_game.territories t
      where st_intersects(t.shape,captured);
      if consumed is not null then
        captured := funrun_game.polygons(st_difference(captured,consumed));
      end if;
      if st_isempty(captured) or st_area(captured::geography)<1 then
        receipt := jsonb_build_object('status','no_area','reason','No unclaimed area on this route',
          'claimOutcome',case when saw_rival then 'rival' when saw_own then 'revisited' else 'no_area' end);
      else
        select exists(select 1 from funrun_game.territories t
          where t.owner=caller and st_intersects(t.shape,captured)) into expanded;
        begin
          insert into funrun_game.territories (owner,shape,capture_kind,basis_m,target_m)
          values (caller,captured,capture_kind,total_m,total_m) returning * into item;
          insert into funrun_game.events (territory,actor,kind,activity_id)
          values (item.id,caller,'claimed',p_activity_id);
          receipt := jsonb_build_object('status','claimed','territory',funrun_game.territory_view(item,caller,true),
            'claimOutcome',case when expanded then 'expanded' else 'captured' end,
            'rivalAreaExcluded',saw_rival);
        exception when check_violation then
          receipt := jsonb_build_object('status','rejected','reason','The submitted boundary could not be assigned exclusively');
        end;
      end if;
    end if;
  elsif receipt is null then
    -- Clip every measured edge separately so legitimate laps remain cumulative.
    -- Intersections are geometrical; the resulting lengths are measured on the spheroid.
    select least(total_m,coalesce(sum(funrun_game.covered_m(edge.geom,item.shape)),0))
    into inside_m from unnest(paths) p(path)
    cross join lateral generate_series(1,st_npoints(p.path)-1) n
    cross join lateral (select st_makeline(st_pointn(p.path,n),st_pointn(p.path,n+1)) as geom) edge;
    if p_kind='attack' and inside_m>=battle.target_m then
      update funrun_game.challenges set state='contested',contested_at=clock_timestamp(),
        deadline=clock_timestamp()+interval '24 hours',attack_inside_m=inside_m,attack_distance_m=total_m
      where id=battle.id returning * into battle;
      insert into funrun_game.events (territory,actor,recipient,kind,activity_id,challenge)
      values (item.id,caller,battle.defender,'contested',p_activity_id,battle.id);
      receipt := jsonb_build_object('status','contested','eligibleM',inside_m,'deadline',battle.deadline);
    elsif p_kind='defense' and inside_m>=battle.attack_inside_m then
      update funrun_game.challenges set state='defended' where id=battle.id;
      insert into funrun_game.events (territory,actor,recipient,kind,activity_id,challenge)
      values (item.id,caller,battle.attacker,'defended',p_activity_id,battle.id);
      receipt := jsonb_build_object('status','defended','eligibleM',inside_m);
    else
      receipt := jsonb_build_object('status','short','eligibleM',inside_m,'reason','Target not reached in this activity');
    end if;
  end if;

  insert into funrun_game.submissions (actor,activity_id,kind,challenge,received_at,distance_m,result,evidence_hash)
  values (caller,p_activity_id,p_kind,p_challenge,now_at,total_m,receipt,digest);
  return receipt;
end $$;

-- Return the same public gameplay fields as the viewport, for one current ID.
create function public.funrun_territory_detail(p_id uuid)
returns jsonb language plpgsql security definer
set search_path = pg_catalog
as $$
declare caller uuid := funrun_game.actor();
begin
  perform funrun_game.reconcile();
  return (select funrun_game.territory_view(t,caller,true)
    from funrun_game.territories t where t.id=p_id);
end $$;

revoke all on function public.funrun_territory_detail(uuid) from public, anon, authenticated;
grant execute on function public.funrun_territory_detail(uuid) to authenticated;
revoke all on function funrun_game.overlap_m2(geometry,geometry),
  funrun_game.covered_m(geometry,geometry), funrun_game.check_territory_ownership()
  from public, anon, authenticated;
notify pgrst, 'reload schema';
commit;
