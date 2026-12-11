begin;
set local search_path = pg_catalog, extensions;
select funrun_game.lock_writes();

-- Match validated raw coordinates against repeated, well-observed movement
-- windows. No client mode, reported pace, speed or sensor metadata is used.
create function funrun_game.competitive_motion(evidence jsonb)
returns text language plpgsql stable
set search_path = pg_catalog, extensions
as $$
declare
  seg jsonb;
  fix jsonb;
  ts bigint;
  acc double precision;
  pos geometry;
  previous geometry;
  previous_ts bigint;
  anchor geometry;
  anchor_ts bigint;
  anchor_acc double precision;
  dt double precision;
  seconds double precision;
  speed double precision;
  previous_speed double precision;
  lower_speed double precision;
  median_speed double precision;
  speeds double precision[];
  fast_seconds double precision;
  very_fast_seconds double precision;
  abrupt_seconds double precision;
  fast_windows int;
  very_fast_windows int;
  suspicious boolean := false;
begin
  -- The caller runs measured() first, which validates every fix and window.
  for seg in select value from jsonb_array_elements(evidence) loop
    previous := null;
    for fix in select value from jsonb_array_elements(seg->'fixes') loop
      if (fix->>4)::boolean then return 'invalid'; end if;
      if jsonb_typeof(fix->3) is distinct from 'number' or (fix->>3)::double precision not between 0 and 15 then
        previous := null;
        continue;
      end if;
      ts := (fix->>0)::bigint;
      acc := (fix->>3)::double precision;
      pos := st_setsrid(st_makepoint((fix->>2)::double precision,(fix->>1)::double precision),4326);
      dt := (ts-previous_ts)/1000.0;
      if previous is null or dt>5 or abs(st_x(pos)-st_x(previous))>180 then
        anchor := pos;
        anchor_ts := ts;
        anchor_acc := acc;
        speeds := '{}';
        fast_seconds := 0;
        very_fast_seconds := 0;
        abrupt_seconds := 0;
        previous_speed := null;
        fast_windows := 0;
        very_fast_windows := 0;
      else
        speed := st_distance(previous::geography,pos::geography)/dt;
        if previous_speed is not null and abs(speed-previous_speed)/dt>4 then
          abrupt_seconds := abrupt_seconds + dt;
        end if;
        previous_speed := speed;
        speeds := array_append(speeds,speed);
        if speed>=9 then fast_seconds := fast_seconds + dt; end if;
        if speed>=13 then very_fast_seconds := very_fast_seconds + dt; end if;
        seconds := (ts-anchor_ts)/1000.0;
        if seconds>=6 then
          lower_speed := (st_distance(anchor::geography,pos::geography)-anchor_acc-acc)/seconds;
          select percentile_cont(0.5) within group (order by v) into median_speed from unnest(speeds) as v;
          fast_windows := case when cardinality(speeds)>=2 and lower_speed>=7.5 and median_speed>=9 and
            fast_seconds*3>=seconds*2 and abrupt_seconds*3<=seconds then fast_windows+1 else 0 end;
          very_fast_windows := case when cardinality(speeds)>=2 and lower_speed>=12 and median_speed>=13 and
            very_fast_seconds*3>=seconds*2 then very_fast_windows+1 else 0 end;
          suspicious := suspicious or fast_windows>=4 or very_fast_windows>=2;
          anchor := pos;
          anchor_ts := ts;
          anchor_acc := acc;
          speeds := '{}';
          fast_seconds := 0;
          very_fast_seconds := 0;
          abrupt_seconds := 0;
          previous_speed := null;
        end if;
      end if;
      previous := pos;
      previous_ts := ts;
    end loop;
  end loop;
  return case when suspicious then 'suspicious' else 'valid' end;
end $$;

revoke all on function funrun_game.competitive_motion(jsonb) from public, anon, authenticated;


create or replace function funrun_game.measured(evidence jsonb, received timestamptz)
returns table (path_num int, ordinal int, point geometry, accuracy double precision)
language plpgsql stable
set search_path = pg_catalog, extensions
as $$
declare
  seg jsonb;
  fix jsonb;
  following jsonb;
  start_ms bigint;
  end_ms bigint;
  previous_end bigint;
  first_start bigint;
  previous_ts bigint;
  ts bigint;
  received_ms bigint := (extract(epoch from received) * 1000)::bigint;
  lat double precision;
  lon double precision;
  meters double precision;
  deadband double precision;
  prior geometry;
  prior_accuracy double precision;
  signal_ts bigint;
  count_fixes int := 0;
begin
  if jsonb_typeof(evidence) is distinct from 'array' or octet_length(evidence::text) > 2500000
     or jsonb_array_length(evidence) not between 1 and 200 then
    raise invalid_parameter_value using message = 'Invalid route evidence';
  end if;
  path_num := 0;
  ordinal := 0;
  for seg in select value from jsonb_array_elements(evidence) loop
    if jsonb_typeof(seg->'start') is distinct from 'number' or
       jsonb_typeof(seg->'end') is distinct from 'number' or
       jsonb_typeof(seg->'fixes') is distinct from 'array' then
      raise invalid_parameter_value using message = 'Invalid recording window';
    end if;
    start_ms := (seg->>'start')::bigint;
    end_ms := (seg->>'end')::bigint;
    first_start := coalesce(first_start,start_ms);
    if start_ms < received_ms - 1209600000 or end_ms > received_ms + 120000
       or end_ms < start_ms or end_ms - first_start > 28800000
       or (previous_end is not null and start_ms <= previous_end) then
      raise invalid_parameter_value using message = 'Invalid recording window';
    end if;
    previous_end := end_ms;
    previous_ts := null;
    prior := null;
    signal_ts := null;

    for fix,following in
      select value,lead(value) over(order by n) from jsonb_array_elements(seg->'fixes') with ordinality f(value,n)
    loop
      count_fixes := count_fixes + 1;
      if count_fixes > 30000 or jsonb_typeof(fix) is distinct from 'array'
         or jsonb_array_length(fix) <> 5 or jsonb_typeof(fix->0) is distinct from 'number'
         or jsonb_typeof(fix->1) is distinct from 'number'
         or jsonb_typeof(fix->2) is distinct from 'number'
         or jsonb_typeof(fix->4) is distinct from 'boolean' then
        raise invalid_parameter_value using message = 'Invalid fix format';
      end if;
      ts := (fix->>0)::bigint;
      if ts < start_ms or ts > end_ms or (previous_ts is not null and ts <= previous_ts) then
        raise invalid_parameter_value using message = 'Invalid fix timestamp';
      end if;
      previous_ts := ts;
      lat := (fix->>1)::double precision;
      lon := (fix->>2)::double precision;
      if not (lat between -90 and 90 and lon between -180 and 180) then
        raise invalid_parameter_value using message = 'Invalid coordinates';
      end if;
      if (fix->>4)::boolean or jsonb_typeof(fix->3) is distinct from 'number' then continue; end if;
      accuracy := (fix->>3)::double precision;
      if not (accuracy between 0 and 30) then continue; end if;
      point := st_setsrid(st_makepoint(lon,lat),4326);
      if prior is null or ts - signal_ts > 10000 or abs(lon - st_x(prior)) > 180 then
        path_num := path_num + 1;
      else
        meters := st_distance(prior::geography, point::geography);
        if meters > greatest(5, 12 * (ts - signal_ts) / 1000.0) then continue; end if;
        signal_ts := ts;
        deadband := greatest(2,least(5,greatest(accuracy,prior_accuracy)/4));
        if meters < deadband then continue; end if;
        -- A short low-confidence excursion followed by an immediate return
        -- is ignored. Both fixes remain available to motion validation.
        if meters <= least(12,accuracy/2) and following->>4='false' and
           jsonb_typeof(following->3)='number' and jsonb_typeof(following->0)='number' and
           jsonb_typeof(following->1)='number' and jsonb_typeof(following->2)='number' then
          if (following->>3)::double precision between 0 and 30 and
             (following->>0)::bigint between ts+1 and ts+4000 and
             (following->>1)::double precision between -90 and 90 and
             (following->>2)::double precision between -180 and 180 and
             st_distance(prior::geography,st_setsrid(st_makepoint((following->>2)::double precision,(following->>1)::double precision),4326)::geography)<deadband then
            continue;
          end if;
        end if;
      end if;
      signal_ts := ts;
      prior := point;
      prior_accuracy := accuracy;
      ordinal := ordinal + 1;
      return next;
    end loop;
  end loop;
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
  evidence_status text;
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
    receipt := jsonb_build_object('status','rejected','reason','Invalid GPS evidence','evidenceStatus','invalid');
  end;
  if receipt is null then
    evidence_status := funrun_game.competitive_motion(p_evidence);
    if evidence_status='invalid' then
      receipt := jsonb_build_object('status','rejected','reason','This activity needs valid GPS evidence for competitive rewards','evidenceStatus','invalid');
    elsif evidence_status='suspicious' then
      receipt := jsonb_build_object('status','rejected','reason','Competitive rewards are unavailable for this movement pattern','evidenceStatus','suspicious');
    elsif point_count<3 or total_m<10 then
      receipt := jsonb_build_object('status','rejected','reason','Too few usable measured GPS segments','evidenceStatus','insufficient');
    end if;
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

notify pgrst, 'reload schema';
commit;
