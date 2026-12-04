# Task 014D security migration verification

The verification branch starts at `263f4ae`. It preserves the Task 013 redesign and Task 014 hardening. Story Studio V2 remains on `codex/task-013-story-studio-v2` for a separate integration decision.

## Private Android APKs

Both APKs are in `%LOCALAPPDATA%\FunRunSigning\migration-apks`. They assembled as non-debuggable ARM64 releases and verified with Android APK Signature Scheme v2. Their embedded Hermes bundles and native Mapbox resources match the intended public configuration. OTA fetching and Android system backup are disabled. Gradle’s Android lint task was excluded for the private packaging runs because the offline lint toolchain was incomplete. Workspace lint and tests passed.

| APK | Public certificate SHA-256 | File SHA-256 |
| --- | --- | --- |
| `FunRun-Legacy-Backup-Bridge.apk` | `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` | `9314af05827b15d1f422571470a9ea4e8a32f0c9759e8395dbc3197ca7ae8d5c` |
| `FunRun-Secure-Migration-production.apk` | `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827` | `fb51e084ee97a66d59db61e81b524e830b52a646e2a33a4886d69e2a20b4ca9f` |

The bridge matches the published v1.0.2 package ID, version code and signing certificate. The secure build uses version code 3 and the dedicated signing certificate. ADB detected no Android device. The spare-device installation and physical backup and restore rehearsal remain pending.

## Back up the Android signing identity

The protected local keystore is `%LOCALAPPDATA%\FunRunSigning\funrun-release.p12` on the owner’s Windows account. The alias is `funrun-release`. The public RSA certificate SHA-256 is `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827`. The local passphrase is sealed to this Windows user with DPAPI.

1. Connect owner-controlled removable media, preferably protected with volume encryption, and create a backup folder on it. Replace `X:\Protected` with its actual path.
2. Run these commands from the repository root. Enter a unique high-entropy recovery passphrase only at the masked prompt. The script confirms the passphrase, creates an independently encrypted PKCS#12, reads back its public certificate, and prints the encrypted file’s SHA-256.

   ```powershell
   ./infrastructure/FunRun-ReleaseSigning.ps1 -Action Fingerprint
   ./infrastructure/FunRun-ReleaseSigning.ps1 -Action Backup -OfflineDirectory 'X:\Protected'
   ```

3. Record the encrypted file hash and certificate fingerprint separately from the media. Keep the recovery passphrase in the owner’s password manager and eject the media. Keep the encrypted copy, the passphrase, and the local signing directory out of Git, file-sharing services, and chat.
4. For a recovery drill, reattach the media and compare `Get-FileHash -LiteralPath 'X:\Protected\funrun-release-offline.p12' -Algorithm SHA256` with the recorded value. Inspect the encrypted archive with `keytool -list -v -storetype PKCS12 -alias funrun-release -keystore 'X:\Protected\funrun-release-offline.p12'`. Enter the offline passphrase at the prompt. Confirm that the entry is `PrivateKeyEntry` and that its SHA-256 matches the public certificate above. Ignore letter case and colon separators when comparing fingerprints.

### Restore on a fresh Windows profile

Use the backup hash and certificate checks above before importing. Use a fresh owner profile or an empty destination. If the signing directory already exists, preserve it and resolve its status before proceeding.

```powershell
$vault = Join-Path $env:LOCALAPPDATA 'FunRunSigning'
if (Test-Path -LiteralPath $vault) { throw 'Preserve the existing signing directory.' }
New-Item -ItemType Directory -Path $vault | Out-Null
$sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
icacls.exe $vault /inheritance:r /grant:r "*${sid}:(OI)(CI)F" | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not protect the signing directory.' }
$store = Join-Path $vault 'funrun-release.p12'
keytool -importkeystore -srckeystore 'X:\Protected\funrun-release-offline.p12' `
  -srcstoretype PKCS12 -srcalias funrun-release -destkeystore $store `
  -deststoretype PKCS12 -destalias funrun-release
if ($LASTEXITCODE -ne 0) { throw 'Import failed.' }
$cert = Join-Path $vault 'funrun-release.cer'
keytool -exportcert -storetype PKCS12 -alias funrun-release -keystore $store -file $cert
if ($LASTEXITCODE -ne 0) { throw 'Certificate verification failed.' }
if ((Get-FileHash -LiteralPath $cert -Algorithm SHA256).Hash -ne '4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827') {
    throw 'Recovered certificate does not match the approved identity.'
}
$localPass = Read-Host 'Enter the new local destination passphrase again' -AsSecureString
try {
    ConvertFrom-SecureString $localPass | Set-Content -LiteralPath (Join-Path $vault 'funrun-release-password.dpapi')
} finally { $localPass.Dispose() }
```

At the import prompt use a fresh high-entropy destination passphrase and use the offline recovery passphrase for the source. The DPAPI command must run as the Windows user who will sign builds. Confirm a private APK against the approved fingerprint before relying on a recovered signing environment. The offline media backup and recovery drill are owner actions.

## Disposable Android rehearsal

Keep the primary phone’s existing FunRun installation and activities in place throughout the trial. Use a spare Android device for the legacy source and a second Android device or compatible emulator for the secure destination. The builds target ARM64 on Android API 24 or later. Android uses the package ID and signer to determine update compatibility, so the two signing identities need separate installations for the rehearsal. [Android app signing](https://developer.android.com/studio/publish/app-signing)

1. Install the public v1.0.2 APK on the spare source device. Create disposable accounts A and B using addresses you control. Sign in as A and save a short walk with a pause and resume. Write down the activity count, timestamps, distance, moving time, badge state, and visible route gap. Change an inbox notification preference and record it. Keep the source installation with these fixtures.
2. Open the private legacy bridge APK on the source device. Choose **Update** in Android’s installer. If using ADB, target the spare explicitly with `adb -s <source-serial> install -r <bridge-apk>`. Launch and verify A’s activity still opens with the same totals and route gap.
3. Go to **You → Settings → Activity data → Encrypted activity backup**. Choose **Prepare encrypted backup**, save the recovery code in a protected place, and select **Save encrypted file**. In Android’s folder picker choose a local subfolder such as `Documents/FunRunMigration-014D`. Keep exactly one FunRun backup file in that folder. The source app reads back the encrypted file after writing it.
4. Enter the recovery code and choose **Verify backup file**. Use the same folder and confirm the expected activity count. From Android’s Files app or USB, confirm the file is in Documents and copy it to the destination’s corresponding folder. Keep a separate original copy. If transferring through Windows, compare each local copy with `Get-FileHash -Algorithm SHA256`. Transfer the recovery code separately.
5. Install the private secure APK on the clean destination. Sign in as A with the same account. In **Encrypted activity backup**, enter the code, verify the transferred file, and choose **Restore saved activities**. Open the activity and compare timestamps, actual route, pause gap, distance and moving time. Check personal analytics, badge dates and the allowlisted inbox preference. Existing destination notification choices take precedence if already set.
6. Restore the same file again and check that the existing ID is skipped. Sign in as disposable B and verify that the file is rejected and A’s history is absent. Return to A and confirm that the original hosted account state remains intact. Imported activities are visible in personal history and analytics. They are excluded from territory submission and personal challenge progress. Use isolated fixtures for scoring checks.
7. Record a new disposable walk on the secure destination and test pause, resume and saving. Check **Settings → App Updates** for the bundled state. Continue any primary-device migration discussion only after this complete rehearsal succeeds.

## Database checks

- Forward SQL is [migration 012](../database/migrations/202612030012_profile_insert_scope.sql) and rollback is [the paired rollback file](../database/rollback/202612030012_profile_insert_scope.sql). Both ran against an isolated database with disposable records. The forward grant restricted INSERT to `id` and `display_name`. Owner creation and display-name updates worked, server defaults populated correctly, explicit `created_at` and `avatar_path` values were refused, and RLS continued to isolate profiles. The rollback restored the original table INSERT privilege and behavior.
- Hosted checks used two disposable accounts scoped to this run. Both signed in to Supabase Auth. Same-account profile creation and updates, private avatar access, reciprocal profile isolation, the friend sender/recipient checks, and friend avatar access passed. Blocking prevented a new signed avatar URL from being issued. Guests retained the community catalog and had no private participation, profile or avatar access. Anonymous account deletion availability was denied. Both authenticated availability requests returned `available`. Account deletion execution and hosted territory mutation were left for isolated tests. The fixtures were cleaned up after their ownership tags were verified.
- The encrypted backup accepted the verified hosted identity of A and rejected B. A separate isolated Chrome rehearsal verified a v1.0.2-format activity, read-back integrity, restored preferences, a preserved pause gap, and a duplicate-safe second restore.
- The hosted read-only baseline confirmed the original table INSERT grant and the active defense Cron job 1 on its every-minute schedule. Migration 012 and its rollback preserved the isolated Cron job’s ID, schedule and command. The real `pg_cron` worker executed defense reconciliation after the forward grant.
- The PGlite/PostGIS territory, social, avatar, community and account deletion suites passed. The native PostgreSQL 16/PostGIS 3.5 territory fixture reported the same route-clipping assertion before and after the grant change. The native territory suite therefore remains unresolved. Territory ownership and cross-account deletion checks used disposable SQL fixtures.

## OTA release gate

The bridge is pinned to runtime `1.0.2-native.1` with OTA disabled. The secure candidate uses runtime `1.0.2-native.2` and checks its bundled update only. Configuration tests confirmed that a dedicated preview can enable OTA only with a separate public verification certificate. A production configuration stays bundled even when a preview certificate is supplied. Restart protection for active and paused recording passed the application tests.

Read-only Expo Update requests returned HTTP 200 for the legacy preview runtime and HTTP 204 for legacy production and both channels on the secure runtime. Workspace TypeScript and lint passed, along with 84 mobile tests and six API tests.

Managed Expo Update code signing requires the Production or Enterprise plan. Secure update delivery and rollback on the new runtime still require an approved signed preview and a physical check. The legacy preview verification from Task 012B applies to the old runtime. [Expo Update Code Signing](https://docs.expo.dev/eas-update/code-signing/)
