do $$
begin
  if not has_table_privilege('authenticated','public.profiles','INSERT') then
    raise exception 'Profile insert rollback did not restore the original grant';
  end if;
end $$;
