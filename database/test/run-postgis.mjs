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
  await pg.exec(readFileSync("database/test/supabase-fixture.sql", "utf8"));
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
    "database/migrations/202612060013_gameplay_integrity.sql",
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
