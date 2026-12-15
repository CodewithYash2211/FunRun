# Task 020E stability and release readiness

## Activity history and recovery

Public v1.0.2 and the dedicated candidate open `funrun-private.db` in Expo SQLite's app-private directory. The `activities` table and the one-draft index are compatible. Android keeps that data during a compatible in-place upgrade. Public v1.0.2 and the private candidates have different signing certificates, so they cannot update over one another with this package identity. Both checked binaries disable Android application-data backup. [Android app update rules](https://developer.android.com/google/play/app-updates)

Two reproducible read and presentation defects were fixed. One malformed SQLite row could prevent all saved activities from loading, and You could present a load failure as zero saved activity. The history and detail screens now show readable activities alongside a partial-data warning, and profile totals distinguish a failed load from an empty library. The display path leaves every stored row intact. Backup and gameplay continue to use their existing read and authorization paths.

Explicit account ownership remains authoritative. An older row with a gameplay actor stays visible to that same account. Explicit guest records open in guest history, and unattributed older records open in the guest Device archive. None of these records are reassigned to another account. Dates, search and activity-type filters still apply inside the visible scope.

The owner’s missing activities have not been recovered or located. An uninstall or a different Android device or account could explain the symptom, but the current phone installation and database were not confirmed by ADB. Territories, ranks, and the social graph are hosted separately from raw local routes. Hosted achievements and game records cannot reconstruct those routes. If the original database was removed, recovery requires a surviving original installation or an existing compatible encrypted backup.

## OTA and signing

| APK verified from disk | Android signer SHA-256 | Runtime | Native OTA |
| --- | --- | --- | --- |
| Public v1.0.2 | `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` | `1.0.2-native.1` | Enabled on production, without an update verification certificate |
| Private 1.0.3-rc.4 | `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827` | `1.0.3-native.1` | Disabled |
| Private 1.0.3-rc.5, version code 8 | Dedicated signer as above | `1.0.3-native.1` | Disabled |

EAS channel inspection showed `preview → preview` and `production → production`. The legacy Android preview runtime still has a Task 013 update. The earlier rollback appears in the preview branch history. Legacy production and both channels on the current runtime returned HTTP 204. The public v1.0.2 binary lacks the Expo Blur native module required by the approved interface. The dedicated candidates disable Expo Updates at the native manifest, which requires a native rebuild to change.

On an OTA-enabled runtime the existing app checks after launch and when returning to the foreground, with a six-hour interval. Settings supports manual checking and a separate install and restart action. Active, paused, and other unsaved drafts block restarts. Check and apply failures surface retry states. The legacy preview rollback was physically verified in Task 012B. Signed-runtime rollback has yet to be rehearsed. Expo can fall back after an early launch failure. A later failure may require publishing a compatible fix, and rollback requires a compatible data format. [Expo error recovery](https://docs.expo.dev/eas-update/error-recovery/) · [Expo rollbacks](https://docs.expo.dev/eas-update/rollbacks/)

Use dedicated-signed APKs for releases on the current Free plan. Managed end-to-end OTA signing requires Expo Production or Enterprise. If approved later, use a separate update-signing key, embed its public verification certificate in a new runtime, and verify signed acceptance, unsigned rejection, restart protection, and rollback on an isolated preview channel before production. [Expo Update code signing](https://docs.expo.dev/eas-update/code-signing/)

## Completed verification

- Workspace TypeScript, ESLint, 132 mobile tests across 21 suites, and all six API tests passed.
- A disposable SQLite database with the v1.0.2 schema reopened through the new reader. Exact stored JSON remained intact across current-account, legacy attributed, unrelated-account, guest, unassigned, and malformed cases. The strict transfer read continued to fail explicitly on malformed JSON.
- Playwright reopened and displayed a synthetic legacy-attributed activity after reload. Guest and different-account activities stayed hidden.
- Task 020D's browser checks verified approved screens and ranking order, eye-level access to the final rows, and permitted profile navigation. The source commit is `29cbc90984b2d4d55dec01ff063805955572c577`. The history fix is `a1ba63fc1a88a5386d6c4d3c6bc192f982f6e16e`.

## Competition release blockers

1. Verify the installed package and signer on the owner's Android phone using read-only ADB. Before an upgrade on a spare device with the dedicated signer, record a disposable activity and compare its title, distance, moving time, raw route gaps and replay after updating. Confirm the owner's history scope using the original account or guest history.
2. Rehearse the public signing transition and encrypted backup and restore on a disposable device. A v1.0.2 debug-signed installation cannot take the dedicated release as a routine in-place update. [Task 014D migration verification](TASK_014D_MIGRATION_VERIFICATION.md)
3. Calibrate migration 014 on authorized staging with disposable athletes. Cover real outdoor running and walking, stationary drift, screen-off and both types of pauses, safe cycling or passenger trials, and territory acceptance. Existing production verification remains on 013. Migration 012 remains a separate approval. [Task 016 calibration plan](TASK_016_GPS_ANTICHEAT_REPORT.md)
4. On spare Android hardware, verify cold launch, native Mapbox and visual fidelity, GPS start through save and replay, screen-off recording, sign-in, Story Studio photo selection and sharing. Exercise authenticated friend, ranking, challenge, attack and defense behavior with approved disposable accounts on staging.
5. The live Embarko page responds HTTP 200 and links to GitHub's latest release and APK. The public download responds HTTP 200 and the latest public version is v1.0.2. Keep the public link pointed at the published build until a public signing transition and release receive approval. [Embarko landing page](https://funrun.embarko.app/) · [Public GitHub release](https://github.com/CodewithYash2211/FunRun/releases/latest)

## Private candidate

- APK `%LOCALAPPDATA%/FunRunSigning/candidate-apks/FunRun-1.0.3-rc.5-arm64.apk`
- SHA-256 `51ab6298485d7d2f34667aa2599ab3c79a6ffaca769b7e3d3bdd7b35297469bf`
- Gradle release assembly and Android release lint passed. The APK passed dedicated APK Signature Scheme v2 verification, 16 KB ZIP alignment, embedded Hermes and approved UI checks, and verification of the public Supabase and native Mapbox settings. All 27 ARM64 native libraries matched rc.4, and all 21 earlier APK hashes matched.
- ADB showed no connected device at handoff. Installed version, installed certificate, and actual activity retention on the owner’s device remain unverified.
- The candidate is private. No migrations, OTA updates, or public releases were published.