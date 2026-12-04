begin;

insert into auth.users (id) values
  ('d1400000-0000-4000-8000-000000000001'),
  ('d1400000-0000-4000-8000-000000000002');

do $$
declare
  a uuid := 'd1400000-0000-4000-8000-000000000001';
  b uuid := 'd1400000-0000-4000-8000-000000000002';
  functions text[] := array[
    'funrun_avatar_path','funrun_set_avatar','funrun_begin_challenge',
    'funrun_cancel_attack','funrun_community_home','funrun_configure',
    'funrun_find_athlete','funrun_friend','funrun_game_home',
    'funrun_join_community','funrun_share_activity','funrun_social_home',
    'funrun_submit','funrun_territories','funrun_update_athlete'
  ];
  reviewed integer;
begin
  select count(*) into reviewed
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname=any(functions) and p.prosecdef
    and (p.proconfig @> array['search_path=pg_catalog']
      or p.proconfig @> array['search_path=pg_catalog, extensions'])
    and has_function_privilege('authenticated',p.oid,'EXECUTE')
    and has_function_privilege('anon',p.oid,'EXECUTE')=(p.proname='funrun_community_home')
    and not exists(select 1 from aclexplode(p.proacl) acl where acl.grantee=0 and acl.privilege_type='EXECUTE');
  if reviewed <> 15 then raise exception 'Unexpected RPC authorization'; end if;

  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',a::text,true);
  begin
    insert into public.profiles(id,display_name) values(b,'Other');
    raise exception 'Cross-account insert permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.profiles(id,display_name,avatar_path) values(a,'Overwide',a||'/1234-abcd.jpg');
    raise exception 'Unapproved avatar column insert permitted';
  exception when insufficient_privilege then null;
  end;
  insert into public.profiles(id,display_name) values(a,'Athlete A');
  if not exists(select 1 from public.profiles where id=a and created_at is not null and avatar_path is null)
     then raise exception 'Server defaults were not assigned on normal profile creation'; end if;
  begin
    insert into public.profiles(id,display_name,created_at) values(a,'Overwide',now());
    raise exception 'Unapproved profile column insert permitted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if exists(select 1 from public.profiles where id=a) then raise exception 'Cross-account read permitted'; end if;
  update public.profiles set display_name='Other' where id=a;
  if found then raise exception 'Cross-account update permitted'; end if;
  insert into public.profiles(id,display_name) values(b,'Athlete B');
  update public.profiles set display_name='Updated B' where id=b;
  if not found then raise exception 'Legitimate profile update failed'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub','',true);
  execute 'set local role anon';
  if jsonb_array_length(public.funrun_community_home()->'catalog')=0
      or jsonb_array_length(public.funrun_community_home()->'joined')<>0 then
    raise exception 'Guest catalog returned an invalid result';
  end if;
  begin
    perform id from public.profiles;
    raise exception 'Anonymous profile read permitted';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
end $$;

rollback;
