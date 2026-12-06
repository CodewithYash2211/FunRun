-- Minimal roles and objects for a disposable PostgreSQL/PostGIS database.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create schema storage;
create table storage.buckets(
  id text primary key, name text, public boolean,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects(
  bucket_id text references storage.buckets(id), name text, metadata jsonb,
  primary key(bucket_id,name)
);
alter table storage.objects enable row level security;
grant usage on schema storage,auth to authenticated;
grant select,insert,delete on storage.objects to authenticated;
create function auth.uid() returns uuid language sql stable
as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
