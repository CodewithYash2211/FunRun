# FunRun 1.0.3-rc.7 — release candidate

Private ARM64 Android release candidate. **Prepared for owner publication; not published.**

## What changed since rc.6

### Final branding correction (Task 022A)
- Replaced the outdated lime raster brand assets with the approved smoky / icy FunRun shield from the launch-film brand package:
  - `assets/branding/funrun-icon.png` → approved smoky shield (iOS app icon + legacy Android launcher, `icon:`).
  - `assets/branding/funrun-adaptive-foreground.png` → approved adaptive foreground (shield crest inside the 66% safe zone).
  - `assets/branding/funrun-favicon.png` → approved smoky favicon (web `favicon:`).
- `android.adaptiveIcon.backgroundColor` changed from navy `#07111F` to the approved smoky `#233336` to match `android-icon-background`.
- Added a branded **native cold-launch splash** (`splash.image` = transparent shield `funrun-splash-logo.png`, `backgroundColor #233336`, `resizeMode contain`, `imageWidth 200`), replacing the unbranded Expo default (white + concentric-circles placeholder).
- The in-app SVG logo (`BrandLogo` / `Splash` / `StoryCard` / `StoryCanvas`), the animated runner splash sequence, reduced-motion behavior, and all Story Studio exports are **unchanged** — they already rendered the approved icy/smoky mark.

### App audit (Task 022A)
- Confirmed no release-blocking defect in: GPS tracking / route continuity, screen-off tracking, pause/resume, activity saving / history (incl. the Task 020E malformed-row recovery), stats / analytics, Crew, Story Studio / sharing, territory capture / attack / defense, and light/dark token consistency. Consistent with Task 021B closure (“no release-blocking issues found”).

### Signing-pipeline correctness
- `infrastructure/FunRun-ReleaseSigning.ps1` now derives the private-candidate filename from the app’s current integrated version instead of a hardcoded `rc.5`, so a new candidate build no longer overwrites an earlier private artifact.

## In-place upgrade compatibility (existing users)

| Property | Value |
| --- | --- |
| Package | `com.funrun.mobile` (unchanged) |
| Signer | `CN=FunRun Release`, cert SHA-256 `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827` (unchanged) |
| versionName | `1.0.3-rc.7` |
| versionCode | `10` (rc.5 = 8, rc.6 = 9) |
| Activity Backup | `allowBackup=false` (unchanged) |
| SQLite DB | `funrun-private.db`, compatible schema |

Because the package identity and signing certificate are unchanged and the versionCode is higher than the installed candidates, an existing dedicated-signed installation (rc.5 code 8 or rc.6 code 9) can **update in place without uninstalling and without losing local activity data**. A debug/legacy-bridge installation is a different signing identity and cannot take this candidate as a routine in-place update (documented in Task 014D / 020E).

## Existing in-app App Updates mechanism

The in-app update path (`app-updates.ts` / `AppUpdatesSettings.tsx`, `expo-updates`) is **unchanged**. For dedicated signed candidates `updates.enabled=false`, so the Settings screen shows “App updates are unavailable in this version of FunRun” (bundled candidate, no native OTA) — matching the Task 021B “Bundled with app / no update” check. No separate update system was introduced. This RC is delivered as a native in-place update for existing dedicated-signed users.

## Update metadata (Task 022B — distributed as a prerelease candidate)

The in-app App Updates section is `expo-updates` **JS-bundle OTA only** and cannot install a native APK
(for a signed bundled candidate `updates.enabled=false` → “App updates are unavailable in this version of
FunRun”). rc.7 is therefore distributed through the **existing authorized path: the GitHub release
download, published as a prerelease candidate** (not `latest`, not a stable release). Stable `v1.0.2`
remains `latest`, and the live Embarko download link / FunRun deployment URL are **unchanged**.

- Candidate APK path: `%LOCALAPPDATA%\FunRunSigning\candidate-apks\FunRun-1.0.3-rc.7-arm64.apk` (72,115,174 bytes)
- SHA-256: `5c03dd90cb472722c4eacd476b0c81da0b460c53af89e40674cb82c412d69817`
- Signing (verified): APK Signature Scheme v2, `CN=FunRun Release`, certificate SHA-256 `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827`. Package `com.funrun.mobile`, versionCode 10, versionName `1.0.3-rc.7`.
- Candidate download URL: `https://github.com/CodewithYash2211/FunRun/releases/download/v1.0.3-rc.7/FunRun-1.0.3-rc.7-arm64.apk` (prerelease; **not** the stable `…/latest/download/FunRun.apk`, which stays v1.0.2).
- **Status: published & verified (2026-12-29).** Release live at `…/releases/tag/v1.0.3-rc.7`; download confirmed HTTP 200 (`application/vnd.android.package-archive`); stable `v1.0.2` `latest` and the Embarko download link unchanged.
- Publish / verify: `node artifacts\release-v1.0.3-rc.7\github.cjs publish` then `… verify` (guard asserts `latest` stays `v1.0.2`). See [Task 022B](TASK_022B_IN_APP_UPDATE_DISTRIBUTION.md).
- In-place: rc.6 (versionCode 9) → rc.7 (versionCode 10), same package + same certificate → in-place update, local data retained.
- Changelog: the “What changed since rc.6” section above.
