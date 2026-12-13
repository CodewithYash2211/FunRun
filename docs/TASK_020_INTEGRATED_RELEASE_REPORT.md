# Task 020 integrated secure Android candidate

13 December 2026 · `codex/task-020-integrated-release-candidate`

The candidate integrates the Task 018 functional baseline and Claude’s glass UI. Git ancestry verified Tasks 013 through 018, the concept commit `1150c98`, the UI commit `8a7de4d`, and the dependency commit `229e298`. The remote source branch matched `229e298` when inspected. The installed `expo-blur` version matches the Expo SDK manifest, the mobile package declaration and the committed root lockfile.

## Candidate and backend

| Property | Value |
| --- | --- |
| Private file | `%LOCALAPPDATA%/FunRunSigning/candidate-apks/FunRun-1.0.3-rc.2-arm64.apk` |
| Size | 72,113,910 bytes |
| APK SHA-256 | `40ce9368abd5d5329b7d123b68d646ef5b7faddc5ebe7c736392b43fb7548aaf` |
| Version | `1.0.3-rc.2`, version code `5` |
| Package and ABI | `com.funrun.mobile`, `arm64-v8a`, minimum API 24, target API 36 |
| Native runtime | `1.0.3-native.1` |
| Signing certificate SHA-256 | `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827` |
| Embedded backend | FunRun production Supabase |
| Release configuration | Dedicated release signer, bundled Hermes JavaScript, OTA disabled, Activity Backup hidden, and Android system backup disabled |

The existing owner-controlled signing script assembled the ARM64 release and verified the dedicated certificate before copying the APK to private storage. Twelve previous APKs matched their original hashes, including private rc.1. For repeatable offline assembly, populate the existing local Maven cache with the dependency required by Expo Blur, `com.github.Dimezis:BlurView:version-3.1.0`, from the upstream JitPack repository. Reuse the existing SDK, Java, Gradle and signer configurations.

```powershell
./infrastructure/FunRun-ReleaseSigning.ps1 -Action Gradle -ReleaseCandidate -Channel production -Offline -DependencyCache artifacts/private-security/task-014d/official-maven-cache
```

Production was checked over a TLS-verified read-only PostgreSQL connection. The 013 territory detail RPC, enabled exclusivity trigger, and active defense Cron were present. The 014 motion helper was absent. The existing profile INSERT grant showed that 012 remains independent. The APK uses the current production project because no authorized staging Android configuration was available. The integrated client includes Task 016 local recording corrections and its evidence checks for device-local challenge progress. Server-side 014 competitive classification is pending on production. Use an authorized 014 staging build for calibration or deliberate gameplay mutations.

## Native glass and accessibility

The Claude baseline used translucent surfaces and an unused Expo Blur import. The Home weekly overview now renders one actual `BlurView` over its existing ambient backdrop, with a `BlurTargetView` for Android. The Android path uses `dimezisBlurViewSdk31Plus` on Android 12 and later. Older devices use the same translucent card without native blur. The dock, shared cards, and recorder keep their lightweight translucent treatment. The native blur is scoped to Home and does not sample Mapbox views or the active recording surface. The new runtime separates this native dependency from shipped OTA binaries. [Expo SDK 55 BlurView and Android performance](https://docs.expo.dev/versions/v55.0.0/sdk/blur-view/#android-support)

The Light root uses icy blue-white surfaces, dark readable text and a blue accent. Dark uses smoky grey, silver glass and light text. Buttons use dedicated on-accent text, and segment labels use readable foreground colors. The capsule dock keeps a reserved safe-area layout, switches to narrower margins on compact screens, and announces selection on all six destinations including GO. The app retains its existing reduced-motion behavior, recognizable map ownership outlines, and branded story and splash colors. The concept boards and local Claude files stay outside the Android bundle.

## Verification results

| Check | Result |
| --- | --- |
| Workspace TypeScript and ESLint | Passed after the final dock change. ESLint excludes the separate concept boards. |
| Mobile and API regression | 131 mobile tests across 20 suites and six API tests passed. The final dock accessibility adjustment also passed all 10 tests in the dock and navigation suites. |
| Expo dependency compatibility | SDK 55.0.32, `expo-blur` 55.0.18, React Native 0.83.10, Reanimated 4.2.1 and RNMapbox 10.2.10. Expo dependency validation passed against the locally installed SDK list. Native modules compiled together for Android. |
| Android JavaScript and native build | Android-only Hermes export passed. The final Gradle `:app:assembleRelease` ran the native `:app:lintVitalRelease` gate and passed. |
| Rendered browser | Chrome verified Light and Dark persistence, live System changes, all six tabs at 320, 360 and 390 px, the last Home action above the dock, correct root backgrounds, and browser CSS blur. It also opened guest workout setup in a reduced-motion context. Backend requests were blocked for these browser tests. |
| Signed APK | APK Signature Scheme v2 verified. Package, code, ABI and signer match the upgrade contract. The APK contains the Hermes bundle, native Blur module, launcher and brand resources, and native Mapbox token configuration. The three public environment values matched without outputting them. The Hermes string table contained no secret Supabase key or service-role token. |
| Physical Android | ADB reported no connected devices. Cold launch, native visual fidelity, field GPS, and in-place activity retention remain open. |

Source commits `e794caa4a4da1841de4ab9308ccc245e79c5d221` for UI compatibility and `73680c809bdab77bd17288ab394105515bc59842` for candidate versioning and runtime.

## Install on an authorized spare device

1. Confirm the device supports Android ARM64 and verify the APK SHA-256 against this report. If testing an in-place update, first open a disposable activity in rc.1 and record its title, distance, and pause gaps for comparison.
2. Confirm that the device already has the dedicated-signature rc.1 package at version code 4, or has no FunRun package installed. For a compatible rc.1 installation, open the APK and choose **Update**, or use the following command with the authorized spare serial.

   ```powershell
   $funRunCandidate = Join-Path $env:LOCALAPPDATA 'FunRunSigning/candidate-apks/FunRun-1.0.3-rc.2-arm64.apk'
   adb -s <spare-serial> install -r $funRunCandidate
   ```

3. Cold-launch from the launcher, reopen the disposable activity, and verify its geometry and metrics. A matching certificate, package and increasing version code establish update compatibility. Confirming retained data still requires an actual in-place install.
4. If Android reports a signing conflict, keep the existing installation and switch to an independent device or emulator. The public v1.0.2 signing identity differs. The public signing migration remains a release gate.

## Consolidated physical verification

All items below require device execution. Keep the owner's primary installation and actual private activities in place. Use disposable activities and accounts, and keep exact tracks out of shared logs.

| Check | Pass condition and environment |
| --- | --- |
| Install and cold-launch | Upgrade dedicated rc.1 on a spare phone, or use a clean spare. Open without Metro or a computer. Reopen an existing rc.1 activity and compare title, route, pause gaps, distance and time. Sign in with a disposable account and exercise guest mode. |
| Light, Dark, System and dock | Compare root background, text, icons and capsule safe areas in both fixed modes. Switch modes, restart and confirm persistence. Follow a System setting change. Reach all six destinations, scroll to the last action, and test larger font size and reduced motion. |
| Native glass and scrolling | On Android 12+ inspect Home’s weekly card and scroll while observing animation and touch response. Compare the translucent fallback on Android 7–11. Check the map and live recorder for smooth scrolling and updates. |
| Outdoor Run and Walk | Use a measured loop for a brisk walk and run. Check the fresh 20 m GPS start gate, countdown and first/last fixes. Compare distance, turns, moving time, and overall route. Observe drift for a two-minute stationary stop in open and obstructed conditions. |
| Pause, resume and screen-off | Record both stationary and moving pauses, then repeat with the screen off. Compare saved lines and moving time. Paused movement must remain excluded, valid movement after resume must remain, and gaps must stay disconnected. |
| Vehicle and competitive comparison | **Authorized staging with 014.** Compare genuine Run/Walk, safe cycling and a passenger vehicle traversal. Review false positives and limits. Slow cycling can resemble a run. Check that rejected routes still save privately and grant no competitive reward. |
| Multi-athlete territory | **Authorized staging.** Exercise same-route overlap, three concurrent claims, actual attack/defense, deadline resolution and rankings. Check ownership colors, personal area and rejection messages. |
| Native Mapbox replay and elevation | Inspect measured route, separate pause gaps, map marker/scrubbing and speed. Compare GPS elevation on a known route and verify the unavailable state on an inadequate trace. |
| Fitness data | Verify personal bests, metric and imperial splits, pace charts and comparisons. Set and disable a goal. Edit private notes and title and reopen them without changing evidence. |
| Story Studio | Pick or replace a photo and inspect all five templates. Confirm exact route is off by default and optional shared PNGs preserve disconnected geometry. Open the native share sheet and verify the 1080 × 1920 image. |
| Account isolation | Use a guest and two disposable accounts. Verify account-specific activities, notes, goals and private avatars after sign-out and restart. Use **authorized staging** for writable friend and gameplay tests. |

## Public release gates

The integrated APK still needs the physical checks above. Authorized staging calibration and a separate approval are required for migration 014. Migration 012 retains its own approval. The dedicated-signature migration for public users still needs its approved data-preservation rehearsal and release decision. The candidate is private and bundled.
