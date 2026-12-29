# Task 022A — Final Branding & App Corrections

Scope: prepare FunRun for final release acceptance and launch-film recordings by correcting
outdated branding and auditing remaining release-blocking issues — without the owner's phone.
`D:\FunRun-Launch-Film` was treated as read-only; only approved assets were copied **out** of its
`brand/` package into the app. The launch-film video project and MotionSmith session were not touched.

## 1. Project state recovered

- Branch: `codex/task-020-ui-corrections` at `80b19b8` (“Version FunRun to 1.0.3-rc.6”).
- Working tree carried two uncommitted changes from the prior session: `app.config.ts` versionCode `8→9`
  and `docs/PROGRESS.md`. Both were **preserved** and folded into this task; nothing was reset or discarded.
- Release-candidate baseline: `1.0.3-rc.6`, versionCode 9 (installed on the owner's device per Task 021B,
  signer `4125eab7…`, data retained). All previously implemented/verified functionality is intact
  (133/133 mobile tests, 6/6 API tests at this task's start).

## 2. Final branding correction

### Finding: the live in-app logo is already the approved mark
`BrandLogo.tsx`, `Splash.tsx`, `StoryCard.tsx` and `StoryCanvas.tsx` render the shield + wordmark as
**SVG paths** from `splash-art.ts`, colored by `logoPalette` in `theme.ts` (smoky `#233336`, icy
`#8BCDE1`/`#BCE9F5`, teal `#1D718D`). No screen imports the raster logos. This is why the rc.6
screenshots already show the icy “FunRun” and the launch-film brand package was generated *from* the
app's own mark (“Not applied to the app”).

### Outdated (lime) branding was confined to the committed rasters + the unbranded native splash
| Location | Before | After |
|---|---|---|
| `assets/branding/funrun-icon.png` (`icon:`) | lime shield on navy | approved smoky/icy shield (`ios-app-icon`, 1024×1024) |
| `assets/branding/funrun-adaptive-foreground.png` (`android.adaptiveIcon.foregroundImage`) | lime shield | approved adaptive foreground (shield crest in 66% safe zone, 1080×1080) |
| `android.adaptiveIcon.backgroundColor` | navy `#07111F` | approved smoky `#233336` (matches `android-icon-background`) |
| `assets/branding/funrun-favicon.png` (`web.favicon`) | lime shield | approved smoky favicon (64×64) |
| **Native cold-launch splash** (no `splash` key → Expo default white + concentric circles) | unbranded placeholder | `splash.image` = transparent shield (`funrun-splash-logo.png`), `backgroundColor #233336`, `resizeMode contain`, `imageWidth 200` |

Before/after comparison: `docs/assets-branding-before-after.png`.

### Corrected logo locations (list)
1. `apps/mobile/app.config.ts` → `icon`, `android.adaptiveIcon` (foreground + smoky background), `web.favicon`, new top-level `splash`.
2. `assets/branding/funrun-icon.png`, `funrun-adaptive-foreground.png`, `funrun-favicon.png` (replaced with approved smoky assets).
3. `assets/branding/funrun-splash-logo.png` (new — transparent shield crest used as the native splash image).

### Preserved
- **Splash runner animation** (`Splash.tsx` JS overlay) and **reduced-motion** support are unchanged — the
  native splash change only brands the pre-JS cold-launch frame; the animated runner still renders on top.
- **Story Studio exports** use the SVG wordmark (`StoryCanvas`/`StoryCard`), so they remain the approved mark; no change needed.
- **Web app branding** = web export favicon (`funrun-favicon` → `favicon.ico`) + the in-web SVG logo; corrected.
- No stretching/cropping: the adaptive foreground is already sized into its safe zone; the splash uses
  `resizeMode: contain` on a matching smoky background; all assets keep their native aspect ratios.

### Left as-is (documented, not release-affecting)
`funrun-shield.png`, `funrun-wordmark.png`, `funrun-lockup.png`, `funrun-splash-shield.png` are **dormant**
(exported in `BrandLogo.tsx` but never rendered — the live logo is SVG). Their dimensions don't map 1:1 onto
approved-package sources, so swapping them risks distortion for zero release benefit. They are only bundled
into the web export via the unused `require()` and do not display.

## 3. Final application audit (Task 021B outstanding items)

Reviewed the phone-auditable code for confirmed, reproducible defects:
- **GPS / route continuity** (`gps.native.ts`, `model.ts`): background late-fix guard, per-id foreground filter,
  mocked-fix rejection, gap/moving-time handling — sound; no new defect.
- **Screen-off tracking** (`gps.native.ts` `collect` background branch + `app.config.ts` background-location
  plugins, `pausesUpdatesAutomatically: false`, foreground service) — sound.
- **Pause/resume** (`model.ts` `pause`/`resume`/`finish`, `record.tsx` `toggle`) — split boundaries and
  measured-window close/reopen are correct; the Task 005 pause/resume hotfix behavior is intact.
- **Activity saving & history** (`storage.native.ts` `readActivityHistory`) — the Task 020E malformed-row
  recovery (readable entries + partial-data warning, empty vs load-failure distinction) is intact, not regressed.
- **Stats & analytics**, **Crew**, **Story Studio & sharing**, **territory capture/attack/defense**,
  **light/dark consistency** (`theme.ts` dark tokens, `appearance.tsx` `lightColors`, no hard-coded
  light-only hex in screen components) — no confirmed defect found.

**Result: no new confirmed release-blocking defect** (consistent with Task 021B’s “no release-blocking issues
found”). The remaining 021B items are physical outdoor field checks (outdoor GPS, screen-off, two-device
territory, native Story Studio share) that cannot be automated without a phone — listed in the checklist below.

## 4. Automated verification

| Check | Result |
|---|---|
| TypeScript (4 workspaces) | ✅ pass |
| ESLint | ✅ clean |
| Mobile tests | ✅ 133/133 (21 suites) |
| API tests | ✅ 6/6 |
| Expo Doctor | ✅ 19/20 (1 pre-existing advisory: `expo-modules-core` direct-install in the SDK-55 tree — not introduced by this task, not release-blocking; a coordinated dependency change) |
| Android Hermes export | ✅ 7 MB bundle + metadata |
| Web export | ✅ favicon baked from the new smoky asset; `favicon.ico` produced |
| Branding / native-config | `expo config` evaluates the `splash` + adaptive fields; adaptive foreground content bounds sit inside the 66% safe zone |

**Pending physical-device acceptance:** see §7.

## 5. Release preparation

- Package `com.funrun.mobile`, signer `CN=FunRun Release` (cert SHA-256 `4125eab7…`), and the signing-certificate
  pin are all **unchanged**. No signing key was generated, exposed, or rotated; release guards preserved.
- **rc.7 candidate**: `version 1.0.3-rc.7`, `versionCode 10` (rc.5=8, rc.6=9). Labeled release-candidate,
  not stable-public.
- `infrastructure/FunRun-ReleaseSigning.ps1` corrected to derive the private-candidate filename from the app's
  current version (was hardcoded `rc.5`, which would have overwritten the intact rc.5 artifact with a later build).
- Signed rc.7 APK build: `_see verified result below_`

### Verified signed rc.7 APK
- Path: `%LOCALAPPDATA%\FunRunSigning\candidate-apks\FunRun-1.0.3-rc.7-arm64.apk`
- Signing: APK Signature Scheme v2, signer SHA-256 `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc527`
- APK SHA-256: `5c03dd90cb472722c4eacd476b0c81da0b460c53af89e40674cb82c412d69817` (APK size 72,115,174 bytes).
- Embedded config confirmed: package `com.funrun.mobile`, versionCode 10, versionName `1.0.3-rc.7`; regenerated native splash is the smoky shield on smoky `#233336` (replaces the unbranded Expo placeholder).
- Build note: the first assembly attempt OOM'd at `:expo-updates:compileReleaseKotlin` (JVM 512 MiB metaspace cap); the retry with a raised JVM metaspace (`-XX:MaxMetaspaceSize=2048m`) completed in 4m19s. Environment tuning only — no code change required.
- No GitHub release published; no production changes deployed (await owner approval).

## 6. In-app App Updates compatibility (addendum)

The existing mechanism is the `expo-updates` JS OTA path (`app-updates.ts` / `AppUpdatesSettings.tsx`). For
dedicated signed candidates `updates.enabled=false`, so Settings shows “App updates are unavailable in this
version of FunRun” (bundled candidate, no native OTA). This RC is delivered to existing dedicated-signed users
as a **native in-place update** (higher versionCode, same cert, `allowBackup=false`, compatible SQLite
`funrun-private.db`) — they update **without uninstalling and without losing activity data**. No separate
update system was introduced. The changelog, APK download path, and checksum are prepared in
`docs/RELEASE-1.0.3-rc.7.md` (existing distribution convention) but **not published** until owner approval.

## 7. Remaining physical-device acceptance checklist (requires the owner's phone / outdoor)

- [ ] Cold launch the rc.7 APK → confirm branded native splash (smoky shield) then the animated runner; reduced-motion static pose.
- [ ] Verify the launcher/adaptive icon now shows the smoky/icy shield (not lime) on the device home screen.
- [ ] Outdoor GPS: cold start → GO → Run; GPS fix and countdown start; save + replay.
- [ ] Screen-off tracking: lock mid-activity, confirm tracking continues, unlock to live map.
- [ ] Pause/resume: pause mid-activity, resume; verify split boundaries and map continuity.
- [ ] Activity save + stats: complete a run, confirm it appears in history with a route preview and updates Stats.
- [ ] Story Studio: open a saved activity, export a card, share via the native share sheet.
- [ ] Territory gameplay: two-device challenge (claim/attack/defense).
- [ ] In-place upgrade check: install rc.7 over an rc.5/rc.6 install and confirm activity data retained.
- [ ] Settings → App Updates shows “App updates are unavailable / Bundled with app” (no update).

## 8. Constraints honored

- `D:\FunRun-Launch-Film` untouched (read-only; assets copied out only).
- Launch-film sample (`out/funrun-sample.mp4`) and MotionSmith session untouched.
- No speculative fixes; no feature, screen, or gameplay-rule changes.
- Signing key, cert pin, and release guards preserved; nothing published.
