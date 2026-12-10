# Task 015C integrated secure Android candidate

10 December 2026 · Internal submission target 15 December 2026 · Branch `codex/task-015-gameplay-integrity`

## Private APK

`%LOCALAPPDATA%/FunRunSigning/candidate-apks/FunRun-1.0.3-rc.1-arm64.apk`

| Check | Verified value |
| --- | --- |
| Version / version code | `1.0.3-rc.1` / `4` |
| Package and ABI | `com.funrun.mobile`, `arm64-v8a` only |
| Size | 72,050,849 bytes |
| APK SHA-256 | `e21eda936bfca72a38d790d1d1335e7e7dfd7a8ab06f245632a0d5232ab74584` |
| Certificate SHA-256 | `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827` |
| Android signature | `apksigner` verified one signer using APK Signature Scheme v2 |
| Native runtime | `1.0.2-native.2` |
| Embedded backend | FunRun production project `owjmfivoxjsxhskjuuyy` |
| Startup configuration | Embedded Hermes, native Mapbox token resource and launcher assets present |
| Feature gates | OTA, Activity Backup and Android system backup disabled in the packaged configuration |

The embedded Supabase URL, publishable key and Mapbox token matched the local public client configuration without revealing their values. The package passed checks for recognized privileged client keys, environment files and signing material. The public v1.0.2 APK and both private Task 014D migration APK hashes matched their previous records.

## Integrated baseline

The candidate builds on Task 015B commit `c0e323d0dc1dc0a7cfb76d2209cc3a0f17517154`. Git ancestry confirmed Task 013 premium UI, Story Studio V2, Task 014 security and signing through Task 014D, Task 015 gameplay integrity, and the Task 015A and 015B verification records. The existing theme and animated dock, Arena, Crew and Friends, analytics, territory details, Settings, GO, countdown, recorder and activity completion remain in the branch. Story Studio retains Morning Diary, Run Club, Clean Overlay, After Hours and The Editorial. Clean Overlay's transparent PNG mode is currently web-only. Android retains photo-based Clean Overlay and the native PNG share path.

The candidate build option uses code 4, following the private migration APK's code 3 and public v1.0.2's code 2. It requires the existing dedicated signing mode, pins the bundled configuration and keeps Activity Backup hidden even if the private migration opt-in is set. The deferred backup source and APK paths remain available for the separate migration task.

## Hosted read-only preflight

Production still had the active migration 013 guard and territory detail RPC. All four stored territories were valid, and the aggregate audit found zero material cross-owner overlaps. The defense job was active every minute and its latest completed run succeeded at 14:15 IST. No authorized FunRun staging project was available in the linked account. The candidate uses **FunRun production** and is suitable for private launch and navigation checks. Use a separate staging backend for field claims and other tests that change gameplay state. Migration 012 remains pending independent approval. [Production deployment record](TASK_015B_PRODUCTION_DEPLOYMENT_REPORT.md)

## Local verification

Workspace TypeScript and ESLint passed. The focused run passed 54 mobile tests in 10 suites covering release signing, update safeguards, onboarding, the recorder and its permissions, storage, pause and resume, gameplay isolation, Story Studio and deferred backup. Expo config evaluation confirmed that the candidate disables OTA, Activity Backup and Android system backup. The same evaluation rejected the preview channel.

Gradle passed `:app:createBundleReleaseJsAndAssets`, `:app:lintVitalRelease` and `:app:assembleRelease` with the existing cached toolchain. The build emitted Gradle deprecation and metaspace warnings and completed successfully. ADB found no device before or after packaging, so installation, startup and phone workflows remain unverified for this APK.

```powershell
./infrastructure/FunRun-ReleaseSigning.ps1 -Action Gradle -ReleaseCandidate -Channel production -Offline -DependencyCache artifacts/private-security/task-014d/official-maven-cache
```

## Private installation

1. Use a spare ARM64 phone with Android 7.0 or later and no existing FunRun installation, or a separate Android instance that supports ARM64. Keep the primary phone's installation and data in place. Android uses the signing certificate for updates, so a secondary profile that shares the primary device's installed package can still hit a signing conflict. [Android application signing](https://developer.android.com/studio/publish/app-signing)
2. Copy the private APK directly to the spare device or use ADB. Verify the SHA-256 before installing. With ADB, select the spare explicitly and check `adb -s <spare-serial> shell pm path com.funrun.mobile` first. For a fresh install, run `adb -s <spare-serial> install <private-apk-path>`. If Android reports a signing conflict, use a different device or independent Android instance.
3. Launch FunRun cold with the laptop and Metro disconnected. Confirm Welcome, branding, login entry, and bundled update status. Use only an authorized disposable test account. Leave territory capture off on this production-connected candidate during field checks until the staging build is available.

## Remaining physical verification

| Area | Acceptance check |
| --- | --- |
| Startup and account | Cold launch, Welcome and disposable account login. Verify the app stays open, and check for fatal exceptions. |
| Navigation and visual consistency | Home, animated dock, Explore, Arena, Challenges, Territories, Rankings, Crew, Friends, You, Stats and Settings. Confirm the native map loads and Activity Data hides Backup and Restore. |
| GPS and persistence | Outdoor Run and Walk, measured GPS readiness, countdown, pause and resume, screen-off recording, save and reopened history. Confirm route gaps and paused-distance exclusion. |
| Territory on staging | Two athletes on the same route, three simultaneous unclaimed-ground submissions, viewer colors and totals, a saved rival no-area result and zero material duplicate ownership. |
| Native Story Studio | Preview all five templates, select and replace a personal photo, export a 1080 × 1920 PNG, open the Android share sheet, and verify exact-route sharing starts off. Native alpha export is unavailable in this candidate. The existing web transparent PNG output remains available. |

The dedicated-signing migration rehearsal and public release gates remain separate from this candidate. Production OTA and public APK publication remain on hold. Expo's managed update code signing currently requires its Production or Enterprise plan. The candidate is configured to use its embedded bundle with OTA disabled. [Expo update code signing](https://docs.expo.dev/eas-update/code-signing/)
