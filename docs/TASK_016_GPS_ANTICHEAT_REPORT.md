# Task 016 GPS reliability and competitive integrity

11 December 2026 · `codex/task-016-gps-anticheat` · Verified baseline `93fd83da1b46ac85225b7a57cdd026dc8d998e03`

## Recording audit and measured changes

GO still requires a measured fix within 20 m that is at most five seconds old. On Android, foreground collection uses a location watcher and screen-off collection uses the existing Expo background task with a foreground service. Both request one-second updates with a zero distance interval. Actual delivery frequency depends on Android and the provider. Measured timestamps determine the recording window even when a callback arrives late or out of order. A pause closes its window, a resume opens a separate one, and accepted lines remain disconnected across signal loss. Finish keeps the existing bounded final-fix check and freezes evidence at the cutoff. Samples delivered after that freeze are outside the finalized result.

Personal distance is still computed from spherical geodesic distances between measured points. Competitive scoring independently reconstructs paths and uses WGS84 geography distances. Both now suppress an isolated low-confidence excursion that immediately returns to the accepted anchor. This uses the measured fix accuracy and next measured point. It can suppress a real short out-and-back inside the uncertainty radius, while precise routes and turns outside that radius remain eligible. Neither path interpolates fixes or closes a measured gap. [PostGIS geography distance](https://postgis.net/docs/ST_Distance.html)

The app keeps the canonical raw fix per measured timestamp, separately from the accepted route. A usable duplicate can replace a weak fix without adding a second point. A mock flag from either delivery is retained for competitive assessment. After a confirmed stop, moving time resumes from the last near-anchor fix, removing the stationary interval from pace without changing the accepted route coordinates. Existing records retain their stored points and statistics. Live status distinguishes acquisition, good and weak fixes, and temporary loss. Setup reports unavailable location if the provider or permission check fails.

| Deterministic fixture | v1.0.3-rc.1 source | Task 016 |
| --- | ---: | ---: |
| Movement immediately following a stationary stop | 39 s moving time | 3 s moving time |
| Low-confidence isolated excursion and return | 11.12 m locally, three server points | 0 m locally, one server point |
| Good duplicate arrives after a weak fix at the same timestamp | 0 m | 11.12 m measured once |

## Server decisions and personal activity

[Migration 014](../database/migrations/202612110014_competitive_gps_evidence.sql) adds an internal motion check before claims, attacks or defenses are scored. It uses reconstructed speed over raw coordinate pairs and a conservative speed estimate across windows, subtracting endpoint accuracy estimates. The check considers median edge speed, how much of each window is consistently fast, abrupt speed changes, cadence, and continuity. A result can become suspicious after repeated corroborating windows. One fast edge is insufficient on its own. Weak fixes and timestamp gaps break the windows. Android's reported accuracy is an estimate, so the adjusted window speed is also an estimate. [Android location accuracy](https://developer.android.com/reference/android/location/Location#getAccuracy())

The server retains the recording duration, sample limit, timestamp, geometry-jump, minimum useful route and exact same-account payload replay checks. A mock location flag anywhere in the submitted windows makes the evidence invalid. The actor comes from the authenticated session. Client activity mode, speed, identity, distance, area and achievement values play no part in awards. Receipts preserve the existing `rejected` status and use optional `evidenceStatus` to distinguish invalid, insufficient and suspicious cases. Server validation runs for all three competitive actions, including old clients. The v1.0.2 RPC arguments and response statuses remain compatible.

Personal saving, history and fitness analytics remain independent. A rejected receipt prevents territory, ranking, attack, defense and competitive community progress. The territory-based challenge counters are still driven by verified server events. Personal distance and activity-day challenges remain device-local. These skip invalid or suspicious GPS in the app, and opted-in activities wait for a server receipt before counting toward local challenge progress. A verified no-area result can count toward personal challenge progress. Existing local awards are preserved. The completion screen uses neutral evidence messages.

| Isolated native fixture | Migration 013 | Proposed 014 |
| --- | --- | --- |
| Stationary or weak trace | Rejected | Insufficient evidence |
| Slow and brisk walk, jog, normal run, fast runner, short sprint | Claimed | Claimed |
| Slow bicycle at running speed | Claimed | Claimed, movement is ambiguous |
| Sustained fast cycling, motorcycle, car, mixed run and vehicle | Claimed | Suspicious, competitive rewards withheld |
| Isolated jump followed by valid movement | Claimed | Claimed from the valid movement |
| Mixed genuine and mocked fixes | Claimed from remaining fixes | Invalid competitive evidence |

These results describe controlled fixtures. Field detection rates remain unmeasured, and slow cycling overlaps with running speed. Sustained elite pace, downhill running and correlated GPS errors can produce false positives. Curves, weak GPS or short vehicle sections can leave insufficient corroboration. A modified client can fabricate plausible coordinates or omit mock flags. Exact payload replay protection covers identical evidence per account. Collect consensual paired traces and review false positives before authorizing deployment. The extra motion pass runs within the existing submission transaction, so staging should also measure lock waits for long tracks. Device attestation would be a separate improvement and would still leave route authenticity uncertain.

## Territory fairness and ownership

The 10 m route buffer, minimum new area, geometric subtraction, owner-defined targets and 24-hour defense window are intact. Native pairwise fixtures used the same 57 m corridor with measured traces shifted sideways. An identical trace yielded zero new area. Offsets of 0.3 m, 1 m, 2.8 m and 5.5 m yielded 23.05, 76.80, 214.79 and 420.92 m² of unclaimed land respectively. Their area-to-perimeter width estimates were 0.26, 0.87, 2.43 and 4.77 m. A measured 39 m spur yielded 752.77 m² and eight polygon parts, seven below 0.01 m². These experiments explain why even a small shift can appear to award meaningful area along a long corridor. A genuinely different narrow path can produce the same outline as a shifted measurement.

The candidate removes only the demonstrated low-confidence excursion from measured geometry. Leave parcel-width and fragment rules for a reviewed field dataset with paired recordings on the same pavement and on genuinely separate narrow paths. Compare the accuracy distribution, component area and width, and whether the measured route persistently leaves the existing parcel. Use those measurements to justify any future change. Task 015's exclusivity guard and first-successful-commit lock remain active in the proposed migration tests. The maximum stored pairwise overlap in native concurrency tests was 0.000002649 m², below the 0.0001 m² tolerance.

## Verification and rollback

- The focused mobile run passed 66 tests. It covers the movement cases above, weak/lost/recovered signal, duplicated and delayed callbacks, timestamp windows, original pause/resume and finish checks, local history, and private versus competitive rewards. Six API tests, the API build, workspace TypeScript and affected-file ESLint passed.
- Native PostgreSQL 17.12 and PostGIS 3.3.7 ran the movement fixtures on migration 013 and on 014. The suite passed timestamp rejection, idempotent rejected receipts, live overlap locking with three clients, expansion, ranking consistency, measurable clipping inside and outside territory, and legitimate attack and defense. It verified a real scheduled pg_cron 1.6.4 transfer and compatible v1.0.2 RPCs. Community SQL verified the separate verified-event challenge path.
- The Android Hermes export passed. The workspace export script includes all platforms by default. The outputs stay local, and no APK was rebuilt or published.
- Run `pwsh -File database/test/verify-gameplay-release.ps1 -CompetitiveEvidence` from the repository root to repeat the isolated SQL verification using the pinned image from Task 015A. [Test harness](../database/test/verify-gameplay-release.ps1)
- [Rollback 014](../database/rollback/202612110014_competitive_gps_evidence.sql) restores the 013 submission definition and original measured-path function, drops the private helper and reloads PostgREST. The isolated rollback matched the previous function definitions and retained committed ownership. Existing receipts remain with their original outcomes. Deployment and rollback require separate approval. Production remains on 013. Migration 012 remains independently pending.

## Physical calibration plan

The owner reports completing device testing on `1.0.3-rc.1`. No case-level notes were found in the Task 015C evidence. Task 016 has no new device results. For calibration, use the integrated build on spare phones and an authorized staging backend with disposable accounts.

1. Leave a phone stationary for two minutes on open pavement, then repeat beside tall buildings. Resume walking from the same spot. Record GPS accuracy, stationary distance, moving time and whether any route spike appears.
2. Use a marked loop for slow and brisk walks and a normal run. Record route length, turns, total and moving time, and evidence outcome. Include a short safe sprint and compare both viewport geometry and history.
3. Walk the same loop with screen off, then repeat with a deliberate pause and movement during the pause. Compare history, route gaps, duplicate distance and the finish cutoff with the screen-on run.
4. On a safe route, compare slow and sustained cycling with the phone mounted. Start and stop while stationary. For a vehicle comparison, have the tester ride as a passenger and keep the phone stowed until parked. Record classification and GPS conditions, and keep location traces private.
5. On staging only, repeat the identical and shifted two-athlete route, the three-client claim and a legitimate attack and defense. Compare the receipt, geometry, ranking totals, personal history and regression outcomes.

The deferred encrypted backup UI and signing identity are unchanged. Legacy backup v1 files preserve points and gaps. They do not carry the new per-edge moving-time adjustment, so exact moving-time round trips for post-016 recordings need verification before re-enabling backup. Production SQL, public APK, OTA and signing migration remain gated separately.

## Implementation commits

- `3265540ac16856c5ce8d9099e4a962f6ef24ea2a` preserves measured routes and corrects stationary time, duplicate fixes and signal feedback.
- `e2341ea3336d96366b470c01833b2f875f42edcd` adds competitive validation, forward and rollback SQL, and paired native and mobile fixtures.
