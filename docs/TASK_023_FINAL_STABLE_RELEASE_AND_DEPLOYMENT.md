# Task 023 — Final Stable Release & Embarko Deployment (v1.0.3)

Deadline: December 31, 2026 (Embarko submission). Status: **in progress — gated on the owner's physical
acceptance of the rc.7 candidate.** Stable v1.0.3 is **not yet built or published**; this document is a
working record of the verified current state and the exact path to completion. No new features, no UI
redesign, no launch-film changes.

## 0. Verified current state (recovered 2026-12-31, against live sources)

- **GitHub tags (live `git ls-remote`):** `v1.0.0`, `v1.0.1`, `v1.0.2`, `v1.0.3-rc.7` (prerelease).
  **`latest` = `v1.0.2`.** There is **no `v1.0.3` stable tag** yet.
- **Config (source of truth):** `apps/mobile/app.config.ts` = `1.0.3-rc.7` / versionCode **10**. No stable
  v1.0.3 build exists.
- **APKs on disk** (`%LOCALAPPDATA%\FunRunSigning\candidate-apks\`): rc.1 … **rc.7** (rc.7 SHA-256
  `5c03dd90cb472722c4eacd476b0c81da0b460c53af89e40674cb82c412d69817`, 72,115,174 B). **No stable APK.**
- **Embarko deployment:** `https://funrun.embarko.app/` is **live (HTTP 200, "FunRun for Android")**. Its
  "Download Android APK" button → `…/releases/latest/download/FunRun.apk` → **currently v1.0.2**. The site's
  visible version text is "Android · v1.0.2".
- **rc.7 physical acceptance:** **not recorded** in `docs/`. Task 021B's closure doc covers **rc.6** only;
  the 022B note records the "physical outdoor-device acceptance checklist" as **open**. So acceptance of rc.7
  must be obtained from the owner — it is the gate for the stable release and may not be inferred from
  recordings.

> **Note on the earlier draft of this file:** a prior draft described stable v1.0.3 as already "published &
> verified" with a SHA-256 of `940e629d…`; that did not occur. No stable tag, APK, or commit exists. This
> version supersedes it with the verified state above.

## 1. Gate (blocks steps 2–4): owner's physical acceptance of rc.7

Obtain the owner's actual results for the rc.7 outdoor-device pass. The recording's existence alone is not
acceptance. If any application test failed or a regression is present (auth, GPS, activity history,
territory, Stats, Crew, or Story Studio), the stable release is **not** ready and must be blocked.

## 2. Stable v1.0.3 release (after acceptance confirmed)

- Bump `apps/mobile/app.config.ts` from `1.0.3-rc.7`/code 10 → **stable `1.0.3` / versionCode 11**
  (greater than 10; in-place update from v1.0.2 code 7 and rc.7 code 10 — same package
  `com.funrun.mobile`, same dedicated signing identity `CN=FunRun Release` / cert `4125eab7…dc52827`,
  APK Signature Scheme v2).
- Build the signed stable ARM64 APK with the **existing** `infrastructure/FunRun-ReleaseSigning.ps1`
  (dedicated signer, OTA disabled for the signed build — matches the rc.7 build). Do **not** just rename the
  rc.7 APK: the stable build must embed `1.0.3` / code 11 and be independently verified.
- Run the release quality gates: workspace `typecheck`, `lint`, mobile + API test suites, `build`,
  Android Hermes/standalone export, and APK signature + embedded-config verification.
- Verify the stable APK's SHA-256, package identity, versionName `1.0.3`, versionCode 11, signing
  certificate `4125eab7…`, and integrity; confirm an in-place update over v1.0.2/rc.7 with no data loss.
- Publish stable **`v1.0.3`** via the existing authorized GitHub release workflow
  (`artifacts/release-v1.0.3-rc.7/github.cjs` pattern: GCM credential, `api.github.com` +
  `uploads.github.com`), producing the expected `FunRun.apk` asset and making `v1.0.3` the `latest`.
  **Preserve `v1.0.2` as a full rollback release** (re-pointing `latest` back to v1.0.2 restores the
  Embarko download; v1.0.2 users are unaffected).

## 3. Embarko deployment (owner-assisted)

The existing Embarko app `funrun` (`funrun.embarko.app`) is a static page. Because it links
`…/releases/latest/download/FunRun.apk`, publishing `v1.0.3` as `latest` automatically points the **APK
download** at stable v1.0.3. The only owner-assisted step is re-deploying the page's **visible version
text** ("Android · v1.0.2" → "v1.0.3") via `artifacts/embarko-stable-handoff/prepare.mjs` (or the Embarko
dashboard). No new project, domain, or unrelated deployment is created. **Do not fabricate deployment
footage** — the owner captures the genuine submission video (script in §5).

## 4. Production verification (after publication)

Public site availability; download destination = `v1.0.3 FunRun.apk`; HTTP 200 `APK`; APK integrity &
signing identity; stable release metadata; in-place compatibility for existing installs; and no regression
in auth, GPS, activity history, territory, Stats, Crew, or Story Studio. Rollback: re-point `latest` to
v1.0.2.

## 5. Exact owner actions required (for the genuine Embarko submission video)

Record on the owner's phone in one unedited pass:
1. Open `https://funrun.embarko.app/` — show the landing page and FunRun branding.
2. Tap **Download Android APK** — confirm the browser shows `FunRun.apk` from
   `github.com/CodewithYash2211/FunRun` (now resolving to v1.0.3 after publication).
3. Open the APK → **Install/Update** (in place; allow "Install from this source").
4. Launch FunRun — show the branded smoky/icy cold-launch splash, Home (GPS live), and Settings → App
   Updates reading "App updates are unavailable in this version of FunRun" (correct for a signed bundled
   build), with version **1.0.3**.
5. Quick walk-through of **Stats** and **Story Studio** to show no regression; return to the page and
   scroll once to show the footer/support content.

## 6. Rollback

Re-point `latest` from `v1.0.3` back to `v1.0.2` (the owner's `supersede` pattern: `make_latest:false` on
v1.0.3, `true` on v1.0.2). This instantly restores the Embarko page's download to the v1.0.2 asset
(digest `3c3dbc59…07`). No device uninstall; existing users are unaffected.
