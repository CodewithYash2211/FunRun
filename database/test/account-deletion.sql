begin;
set local search_path = pg_catalog, extensions;
insert into auth.users values
  ('d0000000-0000-4000-8000-000000000001'),('d0000000-0000-4000-8000-000000000002'),
  ('d0000000-0000-4000-8000-000000000003'),('d0000000-0000-4000-8000-000000000004');
insert into public.profiles(id,display_name,discoverable)
  select id,'Athlete '||right(id::text,1),true from auth.users where id::text like 'd000%';

do $$
declare
  departing uuid := 'd0000000-0000-4000-8000-000000000001';
  rival uuid := 'd0000000-0000-4000-8000-000000000002';
  friend uuid := 'd0000000-0000-4000-8000-000000000003';
  spectator uuid := 'd0000000-0000-4000-8000-000000000004';
  g geometry := st_geomfromtext('MULTIPOLYGON(((10 10,10.1 10,10.1 10.1,10 10.1,10 10)))',4326);
  released uuid;
  protected uuid;
  reserved uuid;
  r text := repeat('a',64);
  r2 text := repeat('b',64);
  r3 text := repeat('c',64);
  avatar text := departing::text||'/1234-aaaa.jpg';
begin
  insert into funrun_game.territories(owner,name,shape,capture_kind,basis_m,target_m)
    values(departing,'Own area',g,'area',100,100) returning id into released;
  insert into funrun_game.territories(owner,name,shape,capture_kind,basis_m,target_m)
    values(rival,'Rival area',st_translate(g,1,1),'area',100,100) returning id into protected;
  insert into funrun_game.territories(owner,name,shape,capture_kind,basis_m,target_m)
    values(friend,'Reserved area',st_translate(g,2,2),'area',100,100) returning id into reserved;
  insert into funrun_game.challenges(territory,attacker,defender,state,opened_at,deadline,target_m,attack_inside_m,attack_distance_m,contested_at)
    values(released,rival,departing,'contested',now()-interval '1 hour',now()+interval '1 hour',100,110,130,now()),
      (protected,departing,rival,'contested',now()-interval '1 hour',now()+interval '1 hour',100,120,135,now()),
      (reserved,departing,friend,'attempt',now(),now()+interval '1 hour',100,null,null,null);
  insert into funrun_game.events(territory,actor,recipient,kind,activity_id) values
    (protected,departing,rival,'contested','1732000000000'),(released,rival,departing,'claimed','1732000000001');
  insert into funrun_game.submissions(actor,activity_id,kind,received_at,distance_m,result,evidence_hash) values
    (departing,'1732000000000','attack',now(),130,'{}','\x01'),(rival,'1732000000001','claim',now(),140,'{}','\x02');
  insert into funrun_social.connections(low_id,high_id,sender,accepted_at) values
    (departing,rival,departing,now()),(departing,friend,friend,null),(rival,friend,rival,now());
  insert into funrun_social.blocks(actor,target) values(departing,spectator);
  insert into funrun_social.shares(actor,activity_id,title,mode,distance_m,moving_s)
    values(departing,'1732000000000','Shared run','Run',130,20),(rival,'1732000000001','Rival run','Run',140,25);
  insert into storage.objects(bucket_id,name,metadata) values('funrun-avatars',avatar,'{"mimetype":"image/jpeg"}');
  update public.profiles set avatar_path=avatar where id=departing;

  perform set_config('request.jwt.claim.sub',rival::text,true);
  assert (select item->>'avatarAthlete' from jsonb_array_elements(public.funrun_game_home()->'leaderboard') item
    where item->>'name'='Athlete 1')=departing::text;
  perform set_config('request.jwt.claim.sub',spectator::text,true);
  assert (select item->>'avatarAthlete' from jsonb_array_elements(public.funrun_game_home()->'leaderboard') item
    where item->>'name'='Athlete 1') is null;

  execute 'set local role service_role';
  perform public.funrun_prepare_deletion(departing,r);
  assert public.funrun_deletion_job(r)->>'state'='unstarted';
  begin
    perform public.funrun_begin_deletion(rival,r);
    raise exception 'cross-account deletion was accepted';
  exception when invalid_parameter_value then null; end;
  assert public.funrun_cancel_deletion_intent(r);
  assert public.funrun_deletion_job(r) is null;
  begin
    perform public.funrun_begin_deletion(departing,r);
    raise exception 'cancelled intent was accepted';
  exception when invalid_parameter_value then null; end;
  perform public.funrun_prepare_deletion(departing,r);
  perform public.funrun_begin_deletion(departing,r);
  perform public.funrun_begin_deletion(departing,r);
  perform public.funrun_prepare_deletion(departing,r2);
  perform public.funrun_begin_deletion(departing,r2);
  assert public.funrun_deletion_job(r2)->>'state'='pending';
  assert not public.funrun_cancel_deletion_intent(r);
  begin
    perform public.funrun_finish_deletion(r,departing);
    raise exception 'confirmation succeeded before Auth and Storage removal';
  exception when check_violation then null; end;
  execute 'reset role';

  assert not exists(select 1 from public.profiles where id=departing);
  assert exists(select 1 from auth.users where id=departing);
  assert not exists(select 1 from funrun_game.territories where id=released);
  assert exists(select 1 from funrun_game.territories where id=protected and owner=rival);
  assert exists(select 1 from funrun_game.territories where id=reserved and owner=friend);
  assert not exists(select 1 from funrun_game.challenges where attacker=departing or defender=departing);
  assert not exists(select 1 from funrun_game.submissions where actor=departing);
  assert exists(select 1 from funrun_game.submissions where actor=rival);
  assert not exists(select 1 from funrun_social.connections where departing in(low_id,high_id));
  assert exists(select 1 from funrun_social.connections where low_id=rival and high_id=friend);
  assert not exists(select 1 from funrun_social.blocks where actor=departing);
  assert not exists(select 1 from funrun_social.shares where actor=departing);
  assert exists(select 1 from funrun_social.shares where actor=rival);
  assert exists(select 1 from funrun_game.events where territory=protected and actor is null and activity_id is null);
  assert exists(select 1 from funrun_game.events where territory is null and released_territory=released and actor=rival and recipient is null);
  perform funrun_game.reconcile();
  perform set_config('request.jwt.claim.sub',rival::text,true);
  assert public.funrun_social_home()->'competitive'->>'claims'='1';
  assert not exists(select 1 from jsonb_array_elements(public.funrun_game_home()->'leaderboard') item where item->>'name'='Athlete 1');

  perform set_config('request.jwt.claim.sub',departing::text,true);
  execute 'set local role authenticated';
  begin
    perform public.funrun_begin_deletion(rival,r);
    raise exception 'client used service RPC';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.profiles(id,display_name) values(departing,'Recreated');
    raise exception 'profile was resurrected';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects(bucket_id,name) values('funrun-avatars',departing::text||'/1234-bbbb.jpg');
    raise exception 'avatar write was allowed during deletion';
  exception when insufficient_privilege then null; end;
  assert not exists(select 1 from storage.objects where name=avatar);
  execute 'reset role';

  delete from storage.objects where name=avatar;
  delete from auth.users where id=departing;
  perform public.funrun_finish_deletion(r,departing);
  perform public.funrun_finish_deletion(r,departing);
  assert public.funrun_deletion_job(r)->>'state'='complete';
  assert public.funrun_deletion_job(r2)->>'actor' is null;
  assert not exists(select 1 from auth.users where id=departing);
  execute 'set local role authenticated';
  begin
    insert into storage.objects(bucket_id,name) values('funrun-avatars',departing::text||'/1234-cccc.jpg');
    raise exception 'a deleted Auth user reused a cached token to write an avatar';
  exception when insufficient_privilege then null; end;
  execute 'reset role';
  perform public.funrun_prepare_deletion(spectator,r3);
  perform public.funrun_begin_deletion(spectator,r3);
  delete from auth.users where id=spectator;
  perform public.funrun_finish_deletion(r3,spectator);
  assert public.funrun_deletion_job(r3)->>'state'='complete';
end $$;
rollback;
