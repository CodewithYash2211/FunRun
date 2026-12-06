-- Seed one expired defense on a disposable database that has migration 007.
-- Only the background worker should reconcile it during this check.
begin;
insert into auth.users(id) values
  ('a015a000-0000-4000-8000-000000000003'),
  ('b015a000-0000-4000-8000-000000000004');
insert into public.profiles(id,display_name) values
  ('a015a000-0000-4000-8000-000000000003','Cron Defender'),
  ('b015a000-0000-4000-8000-000000000004','Cron Attacker');
insert into funrun_game.territories(id,owner,shape,capture_kind,basis_m,target_m) values (
  'a015a000-0000-4000-8000-000000000005','a015a000-0000-4000-8000-000000000003',
  extensions.st_multi(extensions.st_makeenvelope(73.04,19,73.041,19.001,4326)),
  'area',25,25
);
insert into funrun_game.challenges(
  id,territory,attacker,defender,state,opened_at,deadline,target_m,
  attack_inside_m,attack_distance_m,contested_at
) values (
  'a015a000-0000-4000-8000-000000000006','a015a000-0000-4000-8000-000000000005',
  'b015a000-0000-4000-8000-000000000004','a015a000-0000-4000-8000-000000000003',
  'contested',now()-interval '26 hours',now()-interval '1 hour',25,30,40,
  now()-interval '25 hours'
);
commit;
