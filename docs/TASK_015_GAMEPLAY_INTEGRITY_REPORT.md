# Task 015 gameplay integrity report

Verified locally on 6 December 2026. The public Android release remains v1.0.2. The candidate SQL and app changes are on `codex/task-015-gameplay-integrity`.

## Reported territory clash

The historical incident remains unconfirmed. A read-only hosted snapshot showed zero material overlaps. In isolated PostgreSQL, Athlete A captured unclaimed land and Athlete B's identical route earned no area. A lateral offset of about 2.8 m yielded a narrow unclaimed strip of 171.51 m² for B. A partial overlap yielded only the unclaimed remainder. A's original geometry hash and ownership stayed unchanged. Repeating A's route earned no area. Extending it added only the unclaimed portion. The same isolated outcomes occurred before and after the proposed migration.

GPS variation can therefore explain an award beside an existing territory. An independently confirmed display issue could also explain the impression of duplicate ownership. The activity result could draw the geometry from a historical success receipt as `mine` after ownership changed. The candidate uses current account-scoped gameplay data for that overlay. The review used aggregate production data and isolated receipts, so it could not identify the original event or reproduce what either athlete saw at the time.

### Read-only hosted audit

SQL is in [territory-integrity.sql](../database/audits/territory-integrity.sql). The hosted session used Read Committed and PostGIS 3.3.7. The query returned counts and pairwise areas only.

| Check | Result |
| --- | ---: |
| Stored territories | 4 |
| Invalid or empty geometries | 0 |
| Material overlap between the same owner's parcels | 0 pairs · 0 m² |
| Material overlap between different owners | 0 pairs · 0 m² |
| Intersections confined to a shared boundary | 0 pairs |
| Negligible polygon interior intersections | 3 pairs · 0.0000128495 m² total |
| Interior intersections with a zero-area overlay | 0 pairs |

The pairwise numerical tolerance is 0.0001 m², equivalent to 1 cm². There is no production geometry repair proposed from this snapshot. If a later audit finds material overlap, use verified ownership and transfer events to reconstruct which owner had each disputed portion first. Stage any clipping in isolation, preserve territory IDs and challenge relationships, and hold ambiguous cases for owner review. Deploy any data repair separately with an approved row-level backup and rollback.

## Concurrent claims and exclusive ownership

The current and proposed policy awards each piece of unclaimed ground to the first valid transaction that processes it and commits. The database uses one transaction-scoped advisory write lock. When a waiter acquires the lock, its Read Committed statements see the winner's committed geometry before calculating the next award. Recording start, finish and client clocks do not settle races. Network latency matters insofar as it changes the order in which transactions reach the lock. An interrupted transaction rolls back and its award becomes available to a later contender. [PostgreSQL visibility rules](https://www.postgresql.org/docs/current/spi-visibility.html)

Three separate `psql` clients used identical timestamps for the race fixtures. Each held-transaction case observed two blocked advisory-lock waiters in `pg_stat_activity` before allowing the leading transaction to commit or disconnect. Both the baseline and the candidate passed the following races.

| Observed race | Outcome |
| --- | --- |
| A reaches the lock first, all traces identical | A claims. B and C receive no area. |
| C reaches the lock first, all traces identical | C claims. A and B receive no area. |
| B reaches the lock first, A and C shifted in opposite directions by about 2.8 m | B claims the initial corridor. A and C each earn only their separate unclaimed strips. |
| A disconnects while holding its transaction open | A's receipt and parcel roll back. One waiter claims and the other receives no area. |

The candidate also passed concurrent partial overlap, a rejected mocked route among valid submissions, duplicate submission, retry, two expansions by one owner, attack reservation and concurrent defense reconciliation. The largest stored pairwise intersection in the native test was **0.00000498434 m²**, below the 0.0001 m² tolerance. Ranks and profile totals matched the server's ownership records.

### Migration and rollback

- [Forward 013](../database/migrations/202612060013_gameplay_integrity.sql) preserves the existing advisory lock and explicitly requires Read Committed to prevent stale snapshots from evaluating competing claims. A database trigger checks material intersections on territory inserts and ownership or geometry updates. The migration aborts if existing material overlaps are present.
- The claim subtracts all intersecting owned parcels before it writes an award, event and receipt in the same database transaction. An expansion adds a separate parcel, preserving the earlier parcel's ID, name and attack target. Geographic ownership has no material double-counting within tolerance. Exact submission retries return the original receipt and a reused activity ID with altered evidence, action or challenge is rejected.
- The authorized territory detail RPC uses the current viewer and exposes the same fields and gameplay geometry as the map. Existing RPC signatures and receipt statuses remain compatible with v1.0.2. New metadata is optional and the old client ignores it. The lock serializes writes across all geographic areas, which is appropriate at current scale. Monitor lock waits before considering a more granular locking strategy. A timed competition window would need separate product approval.
- [Rollback 013](../database/rollback/202612060013_gameplay_integrity.sql) restores the previous SQL functions, removes the new detail RPC and drops the ownership guard. It preserves gameplay records written while 013 was active. The candidate app can show detail from existing account data when the new RPC is unavailable. Migration 012 and its independent rollback are untouched.

## Native PostGIS clipping

Task 014D's straddling attack failed on PostgreSQL 16 with PostGIS 3.5.2 and GEOS 3.9.0. Its valid 10 m corridor was about 733.16 m². In WGS84, two measured edges of about 10.53 m each satisfied `ST_Contains` while `ST_Intersection` returned an empty line for each. The two crossing portions contributed about 10 m each, so the baseline returned `short` with 19.997 m instead of the expected 30–48 m. This was a native overlay behavior difference. Scoring fully covered edges directly with geodesic length recovers about 41.06 m for the same activity. Crossing edges still use the clipped line. Outside-only movement remains zero, successive laps stay cumulative, and the original assertion passes. [PostGIS intersection reference](https://postgis.net/docs/ST_Intersection.html)

A separate read-only check against hosted PostGIS 3.3.7 used a synthetic 10 m buffer and two wholly covered edges. Both scoring expressions returned 21.0584 m for that check. This did not call the private hosted capture function or test a live attack and cannot establish whether the original native clipping failure ever occurred in production.

## GPS, fairness and competitive evidence

- Native recording retains the 20 m, five-second start check, one-second sampling request, existing countdown, foreground and background delivery, timestamped pause boundaries, delayed fix handling and bounded finish acquisition. Fitness history, moving time, distance and sharing remain local independently of competitive acceptance. The candidate splits route lines at the antimeridian in agreement with the server, preserving the underlying raw fixes. Pauses and signal loss still split lines, distance and territory evidence.
- The candidate stops GPS tolerance from snapping a near-loop shut. Only a loop present in one continuous measured line can produce an enclosed polygon. Open parts use the existing 10 m geography buffer. PostGIS validates and extracts polygonal results, and the existing 1 m² minimum new area remains. An offset corridor can still produce a narrow valid award and separate components can arise from real measured segments. There was no evidence of invalid or materially overlapping results in the hosted audit. More paired routes from field tests are needed before choosing a minimum strip width, component area or change to the buffer.
- Existing server checks combine authentication, measured coordinate and time bounds, ordered recording windows, evidence size, fix accuracy up to 30 m, mock indicators, signal continuity, a stationary jitter deadband and an implausible step test. The step test uses the existing 12 m/s rule with a short-step allowance and is a plausibility check. The tightened receipt comparison complements the existing same-athlete evidence replay check. Invalid or insufficient evidence can reject a claim while retaining the personal activity.
- No new pace threshold or vehicle detector was added. Abrupt acceleration and suspicious repeated patterns are not independently scored. Exact replay by the same athlete is detected, while different athletes can legitimately record the same geometry and times. A modified client can still falsify plausible fixes or omit mock flags. Bicycle and vehicle conclusions require independent signals and field calibration. No device attestation or spoofing-prevention claim is made.

## App behavior and browser evidence

Ownership fills are lime for the authenticated viewer and coral for rival ground. Attack and defense outlines use aqua and violet. Unclaimed ground has no fill. Account changes remount gameplay state and clear the previous viewer's in-memory map, selection and receipts. Detail rechecks current ownership and uses authorized names, real area, target and challenge state. A saved result explains pending, rejected, new, expanded, revisited and rival outcomes. An exact rival repeat retains the personal activity without a capture celebration.

Activity Data keeps the stats export. Public consumer builds hide Activity Backup and redirect its deep link to Activity Data. The encrypted implementation, private migration APKs and signing configuration remain available. A private legacy bridge or release candidate can enable the entry with `FUNRUN_ACTIVITY_BACKUP=1` in its existing build mode.

The screenshots show the running Expo web app at 430 × 910 with actual Mapbox tiles. Gameplay data came from native PostGIS fixtures in a transaction that rolled back. The browser injected disposable sessions and replayed those RPC responses locally. It did not sign in to production or mutate a real account.

- Explore [Athlete A](screenshots/task-015/01-explore-athlete-a.png) · [Athlete B](screenshots/task-015/01-explore-athlete-b.png)
- Territory detail [owner](screenshots/task-015/02-territory-detail-a.png) · [rival viewer](screenshots/task-015/02-territory-detail-b.png)
- [Saved rival-route outcome](screenshots/task-015/03-saved-walk-rival-ground.png) · [Activity Data after the public backup deep link](screenshots/task-015/04-activity-data.png)

## Verification matrix

| Required cases | Result and evidence |
| --- | --- |
| 01–06 First capture, identical rival, shifted rival, partial rival, own repeat, own expansion | Passed on native PostGIS. Tests verified the original geometry hash and current ownership. |
| 07–11 Three identical and three shifted claims, concurrent partial overlap, duplicate and retried submission | Passed with overlapping native transactions. The race with a disconnected leader also passed. |
| 12 Invalid GPS evidence | Passed for mocks, malformed fixes and invalid or overlapping windows. |
| 13–17 Pause, signal loss, jitter, slow walking and implausible movement | Passed in Jest and SQL where applicable. Screen-off device behavior was outside this local verification. |
| 18–21 Attack authorization, defense authorization, concurrent transfer and ranking | Passed in native PostgreSQL. Attack reservation allowed one ticket, concurrent defensive retries wrote one event and concurrent deadline reconciliation wrote one transfer. |
| 22–24 Account switching, map colors and activity completion | The same-provider A-to-B switch clears the cached geometry in Jest. Two browser sessions showed the corresponding map and detail colors. The rival repeat saved locally and showed the server's no-area result. |
| 25–26 Guest and signed-in recording, and existing history preservation | Local recorder and account isolation regressions passed, including saving without a gameplay target and retrying only for the correct account. The browser opened pre-seeded saved history with its route. Verification of existing Android data after a native upgrade remains pending. |

The native SQL suite, rollback and reapplication passed. PGlite passed territory, authorization, social, private-avatar, community and account-deletion regressions, including the separate 012 grant and rollback checks. `npm run typecheck`, `npm run lint`, `npm test` (88 mobile and 6 API tests), `npm run build`, and `npm run bundle:mobile` passed. The last command exported JavaScript bundles for Android, iOS and web. The first heavily loaded test run timed out in an onboarding test, which passed in the final run without changes to onboarding.

The local concurrency tests called the same reconciliation function scheduled by `funrun-resolve-defense`. Migration 013 leaves the 24-hour defense window and Cron definition intact. Task 014D verified the actual Cron worker. Task 015 did not rerun the scheduler in its disconnected native fixture.

### Reproduction and deployment gates

- To reproduce natively, start a disposable `postgis/postgis:16-3.5` container with a name matching `funrun-task015-*`, `--network none`, `--label funrun.verification=task015` and a local-only database password. Use `psql` inside the container with `ON_ERROR_STOP=1`. Drop the image's default `postgis` extension in this new test database before loading [supabase-fixture.sql](../database/test/supabase-fixture.sql), so migration 005 can install it in `extensions`.
- Apply 004–006 and 008–011 in order in that fixture. Run `node database/test/concurrency.mjs funrun-task015-postgis --baseline`. Apply 013, then run `database/test/territory.sql` with `psql` and `node database/test/concurrency.mjs funrun-task015-postgis`. Apply the 013 rollback and rerun the baseline concurrency command to verify restored behavior. Use `node database/test/run-postgis.mjs` for the PGlite suite.
- Before considering hosted deployment, rerun the aggregate audit read-only. Verify forward and rollback on a staging instance aligned with the hosted PostGIS version, then obtain explicit owner approval for production 013. Keep 012 approval independent. After an approved deployment, verify detail and ownership on disposable accounts and check the existing Cron definition and next successful run.
- Physical two-athlete GPS comparison, same-route group GPS variability, Android native map and recording verification, and the deferred signing and activity migration rehearsal remain pending. The APK and production OTA release holds remain in effect.

## Commits

| Commit | Scope |
| --- | --- |
| `12c64a5222d34a92efb4e0970fe77283918a2e36` | Task 014D verified base |
| `124633b3880a7b89835f840b7cfaa6594128c9e0` | Story Studio V2 refinements |
| `07ae777` | Local integration of Story Studio V2 and Task 014D |
| `867eba7282911889ad8836ebdd82942b79fcd54d` | Task 015 implementation and verification |
