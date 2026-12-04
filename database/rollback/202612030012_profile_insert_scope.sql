begin;

revoke insert (id, display_name) on table public.profiles from authenticated;
grant insert on table public.profiles to authenticated;

notify pgrst,'reload schema';
commit;
