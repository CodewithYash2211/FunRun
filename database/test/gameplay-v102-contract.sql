-- Run before, after and after rollback of 013 on a disposable database.
-- Exercise the six RPCs and named arguments shipped in Android v1.0.2.
begin;
insert into auth.users(id) values
  ('a015a000-0000-4000-8000-000000000001'),
  ('b015a000-0000-4000-8000-000000000002');
insert into public.profiles(id,display_name) values
  ('a015a000-0000-4000-8000-000000000001','Fixture Athlete A'),
  ('b015a000-0000-4000-8000-000000000002','Fixture Athlete B');

set local role authenticated;
do $$
declare
  a uuid := 'a015a000-0000-4000-8000-000000000001';
  b uuid := 'b015a000-0000-4000-8000-000000000002';
  route_start bigint := (extract(epoch from now()) * 1000)::bigint - 60000;
  evidence jsonb;
  claim jsonb;
  original_id uuid;
  target double precision;
  reply jsonb;
begin
  evidence := jsonb_build_array(jsonb_build_object('start',route_start,'end',route_start+12000,'fixes',jsonb_build_array(
    jsonb_build_array(route_start,19,73,4,false),
    jsonb_build_array(route_start+4000,19,73.0001,4,false),
    jsonb_build_array(route_start+8000,19,73.0002,4,false)
  )));
  perform set_config('request.jwt.claim.sub',a::text,true);
  claim := public.funrun_submit(p_activity_id => route_start::text,p_kind => 'claim',p_challenge => null,p_evidence => evidence);
  if (claim->>'status'='claimed' and claim->'territory' ?& array[
    'id','name','ownerName','mine','areaM2','basisM','targetM','captureKind','state','deadline','defenseM','myAttempt','lastEligibleM','geometry'
  ]) is distinct from true then
    raise exception 'v1.0.2 claim response changed';
  end if;
  if public.funrun_submit(p_activity_id => route_start::text,p_kind => 'claim',p_challenge => null,p_evidence => evidence) is distinct from claim then
    raise exception 'v1.0.2 retry did not return the original receipt';
  end if;
  original_id := (claim->'territory'->>'id')::uuid;
  target := (claim->'territory'->>'targetM')::double precision;
  reply := public.funrun_configure(p_territory => original_id,p_name => 'Fixture lane',p_target_m => target);
  if reply->>'name' is distinct from 'Fixture lane' then
    raise exception 'v1.0.2 owner settings response changed';
  end if;
  reply := public.funrun_game_home();
  if (reply ?& array['territories','challenges','events','leaderboard','stats'] and
      (reply->'stats'->>'count')::int=1 and (reply->'territories'->0->>'mine')::boolean) is distinct from true then
    raise exception 'v1.0.2 home response changed';
  end if;

  perform set_config('request.jwt.claim.sub',b::text,true);
  reply := public.funrun_territories(west => 72.999,south => 18.999,east => 73.001,north => 19.001);
  if (reply->0->>'id'=original_id::text and not (reply->0->>'mine')::boolean) is distinct from true then
    raise exception 'v1.0.2 viewport did not mark rival territory';
  end if;
  reply := public.funrun_submit(p_activity_id => route_start::text,p_kind => 'claim',p_challenge => null,p_evidence => evidence);
  if (reply->>'status'='no_area' and jsonb_typeof(reply->'reason')='string') is distinct from true then
    raise exception 'v1.0.2 no-area response changed';
  end if;
  reply := public.funrun_begin_challenge(p_territory => original_id,p_kind => 'attack');
  if (reply ?& array['id','kind','name','targetM','deadline','geometry'] and reply->>'kind'='attack') is distinct from true then
    raise exception 'v1.0.2 attack ticket changed';
  end if;
  perform public.funrun_cancel_attack(p_territory => original_id);
  reply := public.funrun_territories(west => 72.999,south => 18.999,east => 73.001,north => 19.001);
  if reply->0->>'state' is distinct from 'owned' then
    raise exception 'v1.0.2 cancel did not restore normal ownership state';
  end if;
end $$;
rollback;
