begin;

insert into auth.users(id) values ('d1400000-0000-4000-8000-000000000003');

do $$
declare
  actor uuid := 'd1400000-0000-4000-8000-000000000003';
  original_time timestamptz := '2020-01-01 12:00:00+00';
begin
  if not has_table_privilege('authenticated','public.profiles','INSERT') then
    raise exception 'Profile insert rollback did not restore the original grant';
  end if;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',actor::text,true);
  insert into public.profiles(id,display_name,created_at) values(actor,'Rollback fixture',original_time);
  if not exists(select 1 from public.profiles where id=actor and created_at=original_time) then
    raise exception 'Rollback did not restore the original profile insert behavior';
  end if;
  execute 'reset role';
end $$;

rollback;
