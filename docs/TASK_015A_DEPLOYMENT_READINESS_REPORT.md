# Task 015A gameplay integrity deployment readiness

6 December 2026. Reviewed Task 015 at `4c0b2bebeb2bfb5168894036b51b9b27bea52ce9` on `codex/task-015-gameplay-integrity`. Production remains on the existing SQL and public v1.0.2 APK. The first valid territory claim to commit receives the available unclaimed ground.

## Database verification

The disposable fixture used Supabase's official PostgreSQL 17.12 image, tag `17.12.0.006`, digest `sha256:1fe65f6411963e7aee04b9bbf4dbec784879cf179e447ca54b040454bb01e6a7`. The hosted and isolated servers reported PostGIS `3.3.7 a0c7967`, GEOS `3.14.1`, PROJ `9.7.1` and pg_cron `1.6.4`. The Docker container used Unix sockets and had no network or mounted user data. The test used migrations 004–011 and the proposed 013. Migration 012 was left out so the test matched the currently approved migration set. [Supabase PostgreSQL image release](https://github.com/supabase/postgres/releases/tag/17.12.0.006)

- [Forward migration 013](../database/migrations/202612060013_gameplay_integrity.sql) and [paired rollback](../database/rollback/202612060013_gameplay_integrity.sql) are the exact SQL under review. The release harness checks the original function definitions, Cron job and profile INSERT grant, and verifies that rollback preserves ownership already committed under 013. [Verification harness](../database/test/verify-gameplay-release.ps1)
- The v1.0.2 contract fixture exercises the six RPCs under the `authenticated` database role with the published client's named arguments. It covers the home and viewport shapes, owner settings, attack ticket and cancellation, successful claim, rival no-area response and retry. Optional result fields are additive. The fixture tests the baseline, forward migration and rollback. This is SQL-level coverage from the published client tag at `77f68b9`. [v1.0.2 contract fixture](../database/test/gameplay-v102-contract.sql)
- [Native territory SQL](../database/test/territory.sql) covers the covered-edge and straddling attack regressions, zero scoring outside the boundary, defense distance, disconnected recording windows and one authoritative transfer. [Concurrency harness](../database/test/concurrency.mjs) uses separate psql connections and observes transactions waiting on the lock. A separate [Cron fixture](../database/test/gameplay-cron-fixture.sql) leaves an expired defense for the background worker to resolve.

| Isolated check | Observed result |
| --- | --- |
| Identical rival route and partial overlap | No area for the identical route. Partial overlap excluded committed land and left the original boundary unchanged. |
| Three concurrent claims | Two waiters observed when each leader held the lock. The first valid commit won for identical routes. The interrupted leader rolled back. Shifted traces received only unclaimed strips. |
| Duplicate and retried submissions | Concurrent identical requests returned one parcel and the same receipt. Reuse of the activity ID for different evidence was rejected on 013. |
| Largest measured intersection between stored parcels | 0.0000026490 m², below the 0.0001 m² tolerance |
| Attack and defense | Covered and clipped distances passed the native assertions. Outside-only scored zero. A short defense left the territory contested and an eligible single activity defended it. Concurrent reconciliation produced one transfer. |
| Actual Cron worker and rollback | The worker committed one transfer for the expired defense on 013. Rollback retained the committed transfer, restored the baseline function definitions, preserved the existing Cron job and profiles INSERT grant, and removed the new detail RPC. |
| v1.0.2 compatibility | All six named RPC calls passed before 013, after 013 and after rollback. |

The first rollback fingerprint compared Windows and Unix line endings inside otherwise identical function bodies. The final check normalized carriage returns and verified the restored definitions. The migration files themselves required no edits.

To reproduce from the repository root, pull the pinned image and run the harness. It creates and removes its own isolated fixture.

```powershell
docker pull public.ecr.aws/supabase/postgres:17.12.0.006@sha256:1fe65f6411963e7aee04b9bbf4dbec784879cf179e447ca54b040454bb01e6a7
pwsh -File database/test/verify-gameplay-release.ps1
```

### Hosted read-only results

| Check | Observed result |
| --- | --- |
| Territory rows and invalid or empty shapes | 4 rows, 0 invalid or empty |
| Material overlap between different owners | 0 pairs, 0 m² |
| Material overlap between the same owner's parcels | 0 pairs, 0 m² |
| Negligible interior intersections | 3 pairs, 0.0000128495 m² total |
| Boundary-only intersections and empty interior overlays | 0 pairs in both categories |
| `funrun-resolve-defense` | Active every minute, latest run succeeded |
| Deployment preflight | 013 detail RPC and trigger absent. Existing table-level profiles INSERT grant present. |

The aggregate query returned no coordinates, raw evidence or owner identities. The pairwise numerical tolerance remains 0.0001 m². [Hosted audit SQL](../database/audits/territory-integrity.sql)

## Integrated candidate

The branch includes the Task 013 premium UI (`d30c4de`), Story Studio V2 (`124633b`), Task 014 security hardening (`b432032`), Task 014D secure signing and migration verification (`12c64a5`) and Task 015 gameplay changes (`867eba7`). Git ancestry verifies all five. The Story Studio screen, layout and fonts, Task 014 signing plugin, encrypted transfer format and migration 012 SQL match their accepted commits. Activity Backup remains hidden in normal Settings and its deep link redirects to Activity Data by default. The private recovery option remains behind the prior explicit native build flag.

Workspace TypeScript and lint passed. The focused run passed 35 mobile tests across gameplay, GPS pause and resume, Story Studio, avatar privacy, encrypted backup, onboarding, OTA safeguards and release signing. Six API tests passed. This task added SQL fixtures and readiness documentation, with no app code changes.

## Production deployment after explicit approval

1. Confirm the approved commit and target FunRun production project. Select a quiet period and confirm the database's available recovery point. Run `database/audits/territory-integrity.sql` using a read-only session. Stop if there is a material overlap, an invalid shape, or an unexpected schema or active Cron job. Verify `to_regprocedure('public.funrun_territory_detail(uuid)')` returns `NULL` before a first deployment. Record the existing `has_table_privilege('authenticated','public.profiles','INSERT')` result so the independent 012 grant can be compared afterward.
2. Use PostgreSQL `psql` with an owner-controlled libpq service named `funrun-production`. Configure it from the correct Supabase project's **Connect** details, using the direct connection or session pooler with TLS verification. Keep authentication in the owner's protected local configuration or masked prompt. This applies the one reviewed file from the repository root. It uses the transaction in the file and stops at the first SQL error.

   ```powershell
   psql --dbname='service=funrun-production' -v ON_ERROR_STOP=1 --file='database/migrations/202612060013_gameplay_integrity.sql'
   ```

3. Confirm `public.funrun_territory_detail(uuid)` now exists, `authenticated` has EXECUTE, `anon` lacks EXECUTE, and `territory_exclusive_ownership` is enabled on `funrun_game.territories`. Confirm the profile grant matches its preflight value. Rerun the aggregate audit and confirm a fresh successful run of `funrun-resolve-defense`. The file already asks PostgREST to reload its schema after commit. Record the specific file, hash and application time in the production migration record. A single-file `psql` operation does not update Supabase CLI migration history. Reconcile that history only if this project tracks its manually applied migrations there. [Supabase migration tracking](https://supabase.com/docs/guides/deployment/database-migrations)
4. Compare v1.0.2 with the candidate on authorized staging accounts before any production rollout. Hosted gameplay smoke checks that can mutate state require separate authorization. Even read-looking gameplay RPCs can reconcile an expired challenge. Use catalog and aggregate SQL for read-only production checks.

Migration 012 has its own approval and remains outside this deployment. A generic `supabase db push` can include other pending files and is unsuitable for this single-migration rollout.

### Rollback after approval

Use the exact paired file if the deployment needs to be reversed. Verify 013 is currently applied before running it. The rollback removes the new detail RPC and the overlap guard, restores the previous function behavior and triggers a PostgREST schema reload. Existing committed awards, challenges and receipts remain. Any correction to committed gameplay data requires a separate review.

```powershell
psql --dbname='service=funrun-production' -v ON_ERROR_STOP=1 --file='database/rollback/202612060013_gameplay_integrity.sql'
```

Check that the detail RPC and trigger are gone, the old v1.0.2 RPC signatures remain, the 012 grant is unchanged, the aggregate audit still passes, and the next defense Cron run succeeds. If the forward transaction failed before commit, PostgreSQL already discarded it.

## Private native verification plan

**Preferred setup.** Use an authorized non-production Supabase project with migrations through 011 and reviewed 013. Provision three new disposable accounts and use public test paths with consent. Build one private integrated ARM64 candidate on the dedicated signing identity and runtime `1.0.2-native.2`, with bundled JavaScript and OTA disabled. Set only the staging Supabase URL and public client key in the isolated build process. Preserve native Mapbox token injection and use the normal consumer configuration with Activity Backup disabled. Leave the production environment files intact.

Use the Task 014D [dedicated signing workflow](TASK_014D_MIGRATION_VERIFICATION.md) and [`FunRun-ReleaseSigning.ps1`](../infrastructure/FunRun-ReleaseSigning.ps1) with `-Action Gradle -Channel production`, which selects the bundled release configuration. Before building, preserve the previous Task 014D private APK under a separate protected filename because the script reuses its output name. Verify the resulting APK against the approved public certificate fingerprint, package ID, runtime, staging endpoint and SHA-256. Share it only with authorized testers. The prior Task 014D APK predates the integrated candidate.

Use three spare ARM64 Android phones for the group test. Two spare phones support the same-route test. A compatible emulator can supplement UI, the Android photo picker and share-sheet checks. Outdoor GPS, concurrent device recording and Android screen-off behavior require physical phones. Install only on devices or profiles with no legacy FunRun package, or update a test installation already signed by the dedicated key. Target a spare explicitly if installing by ADB. The primary phone's existing app and activities stay in place. A backup or restore rehearsal is outside this verification. [Android signing identity](https://developer.android.com/studio/publish/app-signing)

| Physical check | Procedure and acceptance |
| --- | --- |
| Two athletes, same route | In **You → Settings → Privacy & safety**, enable Territory capture for A and B. Outside, wait for a good GPS fix in **GO**, record and save A's public test walk, then repeat using B. Both personal walks save. A's parcel remains unchanged. B receives either no ground or verified unclaimed strips. Capture the server receipt and measure any awarded strip using staging aggregates. |
| Three athletes, unclaimed ground | Start with an empty staging section. A, B and C record the same stretch together and finish close together. Compare committed awards, individual area and overall area. The first valid transaction to commit receives the available area, and later claims earn only their unclaimed remainder. All three walks remain in personal history. Repeat with reversed finish submission order. |
| Map colors and personal totals | Open **Explore**, tap the same polygon on A and B, and check the owner, lime own fill and coral rival fill. Check **You** and **Arena** owned area and count against staging aggregates. Sign out and sign in as another disposable athlete on one spare. The previous athlete's ownership treatment must clear. |
| Rival-route activity result | Use B's repeat of A's route. Check the saved confirmation and receipt. A no-area result has no capture celebration. If GPS variation produces a valid new strip, the result reports the new area and exclusion of rival ground. Open the saved activity in history. |
| Pause, resume and screen off | While recording, pause and walk several steps. Resume, wait for a measured fix and continue. Save and verify the paused movement adds neither moving time nor scored distance and the gap stays open. Run a separate short walk with background permission and the screen locked. Unlock, finish, and verify the measured route and totals in history. |
| Native Story Studio | From the activity detail select **Create story**, choose **Run Club**, tap **Choose photo**, try cancel, then select an ordinary non-sensitive photo. Reframe or replace it and verify the preview updates. Confirm exact route begins disabled. Enable it once on the disposable paused walk and check both measured strokes and the gap. Tap **Share story image**, verify the Android share sheet and share privately to a test target. Repeat with Clean Overlay to verify transparency in the actual native PNG. |

Record APK hash, OS version, GPS accuracy range, and pass or fail for each case. Keep screenshots and exported routes private. Avoid residential locations and crop personal identifiers from shared evidence. A connected Android device was visible to ADB, but no candidate installation or physical native verification was performed in this readiness task.

## Remaining approvals and security gates

- Approval is still required to apply or roll back 013 in production. 012 remains independent. Adding the new authenticated `SECURITY DEFINER` RPC may generate an Advisor warning. Its authenticated grant, server-derived identity and pinned `search_path` are intentional.
- The earlier publicly distributed signer remains a release blocker. The dedicated production signing identity and offline owner recovery procedure are unchanged. The public migration release gate remains separate from this field verification plan.
- Production OTA and public APK publication are on hold. A future secure OTA would need a separately authorized signed preview on the dedicated runtime, followed by native delivery and rollback verification. Expo's managed update code signing currently requires its Production or Enterprise plan. The private bundled candidate can be tested on the existing plan. [Expo update code signing](https://docs.expo.dev/eas-update/code-signing/)
