# Task 022B — In-App Update Distribution (rc.7)

Objective: make the updated application available through the existing App Updates path without a
USB-connected device. Result: the in-app mechanism **cannot** ship a native APK; the safe, existing
distribution path is the **GitHub release download** as a **prerelease candidate**. rc.7 is prepared
and staged for publication; stable v1.0.2 and the live deployment URL are left unchanged.

## 1–2. What the in-app App Updates section actually is

- Screen: [`apps/mobile/src/AppUpdatesSettings.tsx`](apps/mobile/src/AppUpdatesSettings.tsx) — renders the
  check/install buttons and the "App updates are unavailable in this version of FunRun." fallback.
- Update-checking: [`apps/mobile/src/app-updates.ts`](apps/mobile/src/app-updates.ts) — the only update
  primitive is **`expo-updates` JS-bundle OTA**: `Updates.checkForUpdateAsync()` / `fetchUpdateAsync()` /
  `reloadAsync()` pull a **Hermes bundle** from `https://u.expo.dev/{projectId}` and reload the JS layer.
- Enabled gate: `appUpdatesEnabled() = Platform.OS !== 'web' && Updates.isEnabled`.

**Determination:** the in-app section supports **Expo OTA (JS) updates only — not native APK installs**.
It cannot bump `versionCode`, cannot install a new native package, and cannot ship new native code. For
the dedicated signed candidate, [`apps/mobile/app.config.ts:62`](apps/mobile/app.config.ts#L62) sets
`updates.enabled = false` (a signed candidate ships a bundled runtime), so the section renders
**"App updates are unavailable in this version of FunRun."** This confirms the task's warning that
publishing a GitHub release does *not* automatically light up in-app updates.

## 3. Existing authorized distribution mechanism

The established, owner-authorized path is the **GitHub release download**:
- Public repo `CodewithYash2211/FunRun` (private=false, `push: true`, GCM credential available).
- `FunRun.apk` assets on **v1.0.0 → v1.0.2** (owner's `artifacts/release-v1.0.2/github.cjs` pattern);
  `latest = v1.0.2`.
- Surfacd by the live Embarko page `funrun.embarko.app` via
  `…/releases/latest/download/FunRun.apk` (verified by `artifacts/embarko-funrun/verify.cjs`).

This mechanism **does** support release candidates via a **prerelease**. So rc.7 is published as a
prerelease with `make_latest: false` and a distinct asset name — it **never becomes `latest`**, which is
what keeps the stable `v1.0.2` and the Embarko download link (and the deployment URL) unchanged.

## 4. Publication (candidate, not stable)

- Script: [`artifacts/release-v1.0.3-rc.7/github.cjs`](artifacts/release-v1.0.3-rc.7/github.cjs) —
  reuses the owner's `release-v1.0.2` credential + request + upload helpers verbatim; adds `prerelease:
  true`, `make_latest: false`, a distinct asset name, and a hard guard that `latest` must remain `v1.0.2`.
- Staging done: the rc.7 build commit (`2532d15`, Task 022A branding) was pushed to
  `codex/task-020-ui-corrections` so the release is traceable to the exact code that built the APK.
- **Status: PUBLISHED and independently verified (2026-12-29).** The candidate is live:
  - Release: `https://github.com/CodewithYash2211/FunRun/releases/tag/v1.0.3-rc.7` (prerelease).
  - Download: `https://github.com/CodewithYash2211/FunRun/releases/download/v1.0.3-rc.7/FunRun-1.0.3-rc.7-arm64.apk` —
    confirmed **HTTP 200**, content-type `application/vnd.android.package-archive`.
  - Stable **unchanged**: `…/releases/latest/download/FunRun.apk` still resolves to **v1.0.2** (not rc.7),
    so the Embarko download link and the live FunRun deployment URL are untouched.
  - `verify` mode returned `ok: true`: candidate asset digest `5c03dd90…`, size 72,115,174; stable `v1.0.2`
    `FunRun.apk` digest `3c3dbc59…` intact.
- Two publish-script defects surfaced and were **fixed** during publication (no effect on the stable release):
  `make_latest` was passed as a boolean (`GitHub` requires the string `"false"`), and `existing` was declared
  `const` but reassigned on the create path. Both corrected in the script; `publish` is now idempotent.
- Commands: `node artifacts\release-v1.0.3-rc.7\github.cjs publish` then `… verify` (re-checks the candidate
  digest/size **and** that `latest` is still `v1.0.2` with the stable `FunRun.apk` digest intact).

## 5. Can an existing rc.6 install discover rc.7 in-app?

**No — and that is expected.** rc.6's App Updates section is the `expo-updates` JS-OTA channel, which for
the signed candidate is disabled; it fetches only a JS bundle from `u.expo.dev` and cannot surface a native
APK. So rc.7 is **not** auto-discovered by the in-app section. The rc.6 → rc.7 transition is delivered by
the **GitHub release download** (the owner's established convention), after which Android treats the newer
APK as an in-place update over rc.6.

## 6. Candidate integrity (verified)

- APK: `FunRun-1.0.3-rc.7-arm64.apk`, **72,115,174** bytes, SHA-256 `5c03dd90cb472722c4eacd476b0c81da0b460c53af89e40674cb82c412d69817`.
- Package `com.funrun.mobile`; **versionCode 10**, versionName `1.0.3-rc.7`.
- Signing: APK Signature Scheme **v2**, `CN=FunRun Release`, certificate SHA-256 `4125eab7…dc52827` (same as rc.6).

## 7. In-place installation (no uninstall / no data loss)

Confirmed: rc.6 is versionCode **9**; rc.7 is versionCode **10** with the **same package id and same
signing certificate**. Android therefore installs rc.7 **in place** over rc.6 — an **update**, not an
uninstall/reinstall — so local activity data and account state are retained. This matches the existing
`expo-updates` "in-place" model and the owner's prior "Update over an existing installation to keep local
activity data" instruction.

## 8. Owner steps inside the existing application / device

1. **Download the candidate** (no USB): open the GitHub release
   `github.com/CodewithYash2211/FunRun/releases/tag/v1.0.3-rc.7` and download the `FunRun-1.0.3-rc.7-arm64.apk`
   asset on the phone's browser (or on a PC and transfer via File transfer). Do **not** use
   `…/releases/latest/download/FunRun.apk` for the candidate — that remains the stable v1.0.2 asset.
2. **Verify the download:** the APK SHA-256 must equal `5c03dd90cb472722c4eacd476b0c81da0b460c53af89e40674cb82c412d69817`
   (see the release notes on the page).
3. **Install:** tap the APK → **Install / Update**. If Android prompts, allow "Install from this source."
   Because the package and signing certificate match rc.6, this is an in-place update — do **not** uninstall
   first, so local data is kept.
4. **Confirm:** on launch, Settings → App updates shows the version banner; the branded smoky/icy splash
   and launcher confirm the rc.7 branding. The App updates section will still read
   "App updates are unavailable in this version of FunRun" — that is correct for a signed bundled candidate
   (it is the OTA channel, not the APK path).

## Invariants preserved

- No new update system: only the existing GitHub release download path is used; the in-app OTA section and
  its `expo-updates` config are unchanged.
- Stable v1.0.2 remains `latest`; the Embarko download link and the live FunRun deployment URL are unchanged.
- No signing-safeguard bypass; no credentials exposed (GCM helper only). rc.7 is a prerelease candidate,
  **not** a stable production release.
- The launch-film project was not modified.
