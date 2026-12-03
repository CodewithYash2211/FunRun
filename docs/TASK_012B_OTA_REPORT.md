# Task 012B · Over-the-air updates

FunRun v1.0.2 includes the Task 012A location onboarding fix and the first Expo Update runtime. Existing v1.0.1 installations need the new APK once before they can receive OTA updates.

## Configuration

| Setting | Value |
| --- | --- |
| Expo project | `@yashvaidya/funrun` |
| EAS project ID | `160f1724-a504-415f-b959-e1b9b1a7af92` |
| Update URL | `https://u.expo.dev/160f1724-a504-415f-b959-e1b9b1a7af92` |
| Expo SDK and updates module | SDK 55 and `expo-updates` `~55.0.33` |
| EAS CLI used | `27.11.0` |
| App version and Android version code | `1.0.2`, code `2` |
| Android package | `com.funrun.mobile` |
| Runtime | `1.0.2-native.1` |
| Channel routing | `preview` → `preview`, `production` → `production` |
| Local Gradle channel | `production` by default. Set `FUNRUN_UPDATE_CHANNEL=preview` before prebuild for an internal APK. |

`apps/mobile/app.config.ts` writes the channel, runtime and update URL into the generated Android configuration. `apps/mobile/eas.json` declares the same EAS profiles. The two EAS environments contain the existing three public Supabase and Mapbox values. Preview currently uses the same hosted services as production. Use a disposable account for preview testing that writes data.

FunRun checks for a manifest at startup and on returning to the foreground, with six hours between automatic checks within a running process. Settings → App Updates provides a manual check and an explicit install action. Native automatic checking is disabled. The install action checks for a persisted activity draft and holds a restart guard through download and restart. A recording, pause, countdown, save or discard in progress defers installation. A draft-read failure also prevents restart.

## Local Android build

Run from the repository root in PowerShell. Use the existing Gradle 9.0.0 setup, Android SDK, Java runtime and signing keystore. Keep the normal prebuild in place to retain the local signing configuration. Prebuild embeds the selected channel. Use ARM64 for both channels.

```powershell
$env:JAVA_HOME = 'C:/Program Files/Android/Android Studio/jbr'
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android/Sdk'
$env:FUNRUN_UPDATE_CHANNEL = 'production' # Use 'preview' for an internal device build.
Remove-Item Env:EXPO_NO_DOTENV, Env:EXPO_NO_CLIENT_ENV_VARS -ErrorAction SilentlyContinue
Push-Location apps/mobile
npx expo prebuild --platform android --no-install
Pop-Location
Push-Location apps/mobile/android
.\gradlew.bat -I ../../../infrastructure/gradle-toolchain.init.gradle :app:assembleRelease '-PreactNativeArchitectures=arm64-v8a' '-Pkotlin.compiler.execution.strategy=in-process' '-Dorg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=1024m -Dfile.encoding=UTF-8' --max-workers=3
Pop-Location
```

The build output is `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`. Copy it to a channel-specific artifact path before building the other channel. The verified build used the existing Maven relay with `-I ../../../artifacts/task-004-1/maven-relay.init.gradle`. The first attempt exhausted the default 512 MiB JVM metaspace during Android dependency lint. The command above increases the limit and completed Android release lint and assembly.

## Publish and roll back

Run these commands from `D:\FunRun\apps\mobile`. Preview JavaScript and asset changes on a preview APK before approving a production publish. Use the named EAS environment on SDK 55 so the public client configuration is present. Keep the runtime fixed for compatible JS and asset changes. Increase the runtime and Android version code and ship a new APK first for native module, SDK, Hermes, config plugin, permission or Android build changes. Review local-storage changes for compatibility with the embedded bundle before permitting rollback.

```powershell
$env:FUNRUN_UPDATE_CHANNEL = 'preview'
npx --yes eas-cli update --channel preview --environment preview --platform android --message 'Describe the change' --non-interactive

# Run only after preview device verification and release approval.
$env:FUNRUN_UPDATE_CHANNEL = 'production'
npx --yes eas-cli update --channel production --environment production --platform android --message 'Describe the verified change' --non-interactive
```

Republish a known-good update group to the affected channel, or revert that channel and runtime to the APK's embedded bundle. These actions create new update entries. [Expo EAS CLI reference](https://docs.expo.dev/eas/cli/)

```powershell
npx --yes eas-cli update:roll-back-to-embedded --channel preview --runtime-version 1.0.2-native.1 --platform android --message 'Restore the embedded preview bundle' --non-interactive
npx --yes eas-cli update:republish --group '<known-good-group-id>' --destination-channel production --platform android --message 'Restore known-good update' --non-interactive
npx --yes eas-cli update:roll-back-to-embedded --channel production --runtime-version 1.0.2-native.1 --platform android --message 'Restore embedded v1.0.2 bundle' --non-interactive
```

Local Gradle is used for the APK build. The Expo Free allowance includes 1,000 monthly active EAS Update users and 100 GiB of edge bandwidth. Check usage in Expo before a wider rollout. [Expo pricing](https://expo.dev/pricing)

## Verification

- Workspace TypeScript, lint, 72 mobile tests, six API tests and the API build passed. The focused OTA and GPS run passed 45 tests. The OTA tests cover manifest-only automatic checks, active and paused drafts, an in-flight countdown, failure handling, and deferring a rollback when the app leaves the foreground. The full mobile test run emitted React `act` warnings from existing session tests.
- Chrome with isolated account fixtures passed 012A signup, eight-digit OTP, GPS-free location consent and session restoration. Settings rendered the unavailable update state on web.
- EAS served the Android `preview` update for runtime `1.0.2-native.1`. The Hermes asset returned HTTP 200, matched the manifest's SHA-256, and contained the three expected public client values. Both `production` and a mismatched runtime returned HTTP 204 during the delivery test.
- EAS then served `rollBackToEmbedded` to a simulated Android client running that preview update. The production channel remained empty. Preview delivery group `1596b985-1504-476c-89f3-36c227d67b23` and preview rollback group `25d25371-3dee-47e0-b867-da91e8de9b5c` are recorded in the [FunRun Expo project](https://expo.dev/accounts/yashvaidya/projects/funrun).

## Android artifact

- APK `D:\FunRun\artifacts\final\FunRun-v1.0.2.apk`, 71,766,585 bytes. SHA-256 `3c3dbc59d4beec25bde3c7ec6612061c8ec189e7f87e5a50398d9ea5bf730407`.
- Verified ARM64-only packaging, version code `2`, package `com.funrun.mobile`, APK Signature Scheme v2, and the same signer as the archived v1.0.1 APK. The v1.0.1 fallback remains at `D:\FunRun\artifacts\final\FunRun.apk`.
- Verified embedded Hermes, the Expo Updates native library and asset manifest, the production channel, runtime `1.0.2-native.1`, both task changes, launcher resources, the native Mapbox token resource and all three expected public client values. The bundled entry is available for standalone startup.
- The production APK passed local artifact checks. The physical Android acceptance below used the separately signed preview APK with the same package, signing certificate, and runtime.

## Physical Android acceptance

The owner manually installed the preview APK and verified the following without ADB.

| Check | Observed result |
| --- | --- |
| Preview test A | Installed from **Settings → App Updates**. The new label appeared after restart. |
| Preview test B | Detected while running A and installed after the test walk finished. The B label appeared after restart. |
| Active recording | An attempt to install B was blocked while the walk was recording. Recording continued. |
| Paused recording | A second attempt was blocked while paused. The owner could return to the walk, finish, and save it. |
| Rollback | **Settings → App Updates** returned to **preview · Bundled with app**. |
| Saved activity | The walk saved during Test B still appeared and opened in **You → View activity history** after rollback. |

The physical-test rollback group `94441b0a-2d5f-418c-b3d4-9863bdc597c2` targeted Android `preview` and runtime `1.0.2-native.1`. The Expo endpoint returned `rollBackToEmbedded` to a request reporting Test B as the running update. The production channel returned no update. [FunRun Expo project](https://expo.dev/accounts/yashvaidya/projects/funrun)

## Release

The production APK is the public `FunRun.apk` asset for v1.0.2. Update over an existing installation to keep local activity data. [GitHub release](https://github.com/CodewithYash2211/FunRun/releases/tag/v1.0.2) · [Latest APK](https://github.com/CodewithYash2211/FunRun/releases/latest/download/FunRun.apk)

### Physical preview test without ADB

The ARM64 preview APK is `D:\FunRun\artifacts\final\FunRun-v1.0.2-preview.apk`, SHA-256 `51f12a84f28108c926381d434b61a29d85aa8ec31b461b45e0e39f1f7b00fdfd`. The APK embeds `preview` and runtime `1.0.2-native.1`. It matches the production signer and has its own embedded update ID `15b3331a-a290-48a0-800e-faebcaea0721`. The production APK still matches its original SHA-256.

1. Finish any existing activity. Copy `D:\FunRun\artifacts\final\FunRun-v1.0.2-preview.apk` to the phone’s Downloads folder using USB **File transfer** in File Explorer. In the phone’s Files app, tap the APK and choose **Install** or **Update**. If Android asks, allow installation from Files for this install. Keep the existing app installed so its data is retained.
2. Open FunRun and go to **You → Settings → App Updates**. Confirm **preview · Bundled with app**. Tap **Check for updates** and confirm **An update is available**. Leave the update available for the recording test.
3. Go outdoors and start a short walk through **GO → Set up a run or walk → Walk → Start Walk**. While the display says **Recording**, tap **Test App Updates** on the recorder. Scroll to **App Updates** and tap **Install and restart**. Confirm the message reads **Save or discard the current activity before restarting FunRun.** Tap **Return to recording** and confirm the activity still says **Recording** and the timer continues.
4. Tap **Pause**. Open **Test App Updates** again and tap **Install and restart**. Confirm the same message, then use **Return to recording** and confirm the activity is still **Paused**. Finish and save the test walk, or discard it if you prefer.
5. Return to **You → Settings → App Updates**. Tap **Check for updates** if needed, then **Install and restart**. After FunRun reopens, check that the screen now reads **preview · OTA update · Preview test A**. Report whether both recording checks blocked the restart and whether the new label appeared.
6. Leave the preview APK installed. Once the rollback is published, open **App Updates**, choose **Check for updates**, then **Install and restart**. After the restart, confirm **preview · Bundled with app** and that the test label is gone. Confirm that an existing saved activity is still visible. This completes the physical test.

The preview APK and its test update include the **Test App Updates** and **Return to recording** shortcuts so the recorder can keep a draft while Settings is open. The published update changes only the Settings label. The production APK is tracked separately. After both checks pass, the production APK can be installed over the preview using the same Files app procedure.

The local preview build passed Android release assembly, TypeScript, affected-file lint and 19 focused tests. The Expo `preview` update group is `d1b2b03d-0e92-4d21-9e87-24bedd79ed34`. A protocol request using this APK’s embedded ID downloaded the Hermes bundle over HTTP 200, verified the manifest SHA-256, and found the **Preview test A** marker. Production and an incompatible runtime returned HTTP 204. The preview-only build edits were restored in the workspace after export.

### Preview test B

Test B was published to Expo `preview` for Android runtime `1.0.2-native.1` as group `d8233131-5a75-49dd-acfb-cc4f81a0a7ed`. A request reporting test A as the running update received test B. The hosted Hermes download returned HTTP 200, matched its manifest SHA-256, and contained **Preview test B** plus the two recording test shortcuts. Production and an incompatible runtime returned HTTP 204. Both APKs retained their original hashes and the original app sources were restored after export.
