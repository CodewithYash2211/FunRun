import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const runtime = createRequire(
  resolve(process.argv[2] ?? "artifacts/task-005-b", "package.json"),
);
const load = (name) => import(pathToFileURL(runtime.resolve(name)).href);
const { PGlite } = await load("@electric-sql/pglite");
const { postgis } = await load("@electric-sql/pglite-postgis");
const pg = new PGlite({ extensions: { postgis } });
try {
  await pg.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key);
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text references storage.buckets(id),name text,metadata jsonb,primary key(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema storage,auth to authenticated;
    grant select,insert,delete on storage.objects to authenticated;
    create function auth.uid() returns uuid language sql stable
    as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
  `);
  const forward = "database/migrations/202612030012_profile_insert_scope.sql";
  const rollback = "database/rollback/202612030012_profile_insert_scope.sql";
  for (const file of [
    "database/migrations/202611270004_profiles.sql",
    "database/migrations/202611290005_territory_geometry.sql",
    "database/migrations/202611290006_territory_gameplay.sql",
    "database/migrations/202611290008_athletes_and_friends.sql",
    "database/migrations/202611300009_private_avatars.sql",
    "database/migrations/202611300010_account_deletion.sql",
    "database/migrations/202611300011_community_challenges.sql",
    forward,
    "database/test/authorization.sql",
    rollback,
    "database/test/profile-grant-rollback.sql",
    forward,
    "database/test/territory.sql",
    "database/test/social.sql",
    "database/test/avatars.sql",
    "database/test/community-challenges.sql",
    "database/test/account-deletion.sql",
  ]) {
    await pg.exec(readFileSync(file, "utf8"));
    process.stdout.write(`PASS ${file}\n`);
  }
} finally {
  await pg.close();
}
