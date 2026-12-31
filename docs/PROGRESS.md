# Progress

## Task 023 final stable release & Embarko deployment (v1.0.3)

- In progress. Owner confirmed rc.7 physical outdoor-device acceptance (all application tests passed, no
  regressions in auth, GPS, activity history, territory, Stats, Crew or Story Studio) on 31 December 2026.
  Stable v1.0.3 is advanced from the accepted rc.7 source to versionName `1.0.3` / Android versionCode
  **11** (greater than rc.7's 10), package `com.funrun.mobile` and the dedicated signing identity
  (`CN=FunRun Release`, cert `4125eab7…`) unchanged → in-place update for existing installs, local data
  retained. Build, quality gates, publication (stable `v1.0.3` as `latest` via the existing authorized
  GitHub release workflow, `FunRun.apk` asset), Embarko page version-text update, and production
  verification follow. Stable `v1.0.2` is preserved as a full rollback. See [Task 023](TASK_023_FINAL_STABLE_RELEASE_AND_DEPLOYMENT.md).

## Task 022B in-app update distribution (rc.7)

- Determined. The in-app App Updates section is `expo-updates` **JS-bundle OTA only** (`u.expo.dev`); for the dedicated signed candidate `updates.enabled=false`, so it cannot install a native APK. The existing authorized distribution path is the **GitHub release download**.
- Staged. rc.7 is published as a **prerelease candidate** (not `latest`), distinct asset name, hard guard that `latest` stays `v1.0.2`. Reuses the owner's `release-v1.0.2` credential + upload helpers. Task branch pushed so the release is traceable to the build commit.
- Verified. Candidate APK 72,115,174 bytes, SHA-256 `5c03dd90…`, package `com.funrun.mobile`, versionCode 10, signer `CN=FunRun Release` (`4125eab7…`). In-place update over rc.6 (code 9), no uninstall, data retained.
- Published & verified. The rc.7 prerelease candidate is live at `…/releases/tag/v1.0.3-rc.7` (download
  confirmed HTTP 200); the stable `v1.0.2` `latest` and the live FunRun deployment URL are unchanged.
  Two publish-script defects (`make_latest` type, `const` reassignment) were found and fixed during
  publication. Re-run anytime with `node artifacts\release-v1.0.3-rc.7\github.cjs verify`.
- Owner install steps: download the rc.7 asset → verify SHA-256 `5c03dd90…` → tap the APK → Install/Update
  (in-place over rc.6, data retained; do **not** use `…/latest/download/FunRun.apk` for the candidate).
- See [Task 022B report](TASK_022B_IN_APP_UPDATE_DISTRIBUTION.md).

## Task 020A UI stabilization

- Implemented. Restored Home’s weekly distance chart, compact first-run action and inbox link. Unified light and dark surfaces, lettering, route preview contrast and the six-tab dock. Glass styling uses translucent surfaces with a single tint per card.
- Tested. Workspace TypeScript and lint, 41 focused mobile tests, and the running web preview at 320 and 390 px. Reviewed all six destinations in light and dark with isolated empty and populated states. The local screenshot archive contains 24 full-resolution captures.
- In progress. No release activity for this UI branch.
- Blocked. Physical Android verification of the integrated candidate remains pending.
- Planned. Reuse the Task 020 physical checklist when an authorized spare device is available.

## Task 020 integrated secure Android candidate

- Implemented. Integrated the Claude glass UI and functional baseline. Fixed appearance contrast, dock accessibility, and native blur compatibility. Built private ARM64 rc.2 with the dedicated signer and disabled OTA.
- Tested. 131 mobile tests, six API tests, TypeScript, lint, Android Hermes export, native release lint, APK assembly and signature verification. Chrome covered both themes and six destinations. The production catalog check confirmed the 013 boundaries.
- In progress. Device verification of the [private rc.2 candidate](TASK_020_INTEGRATED_RELEASE_REPORT.md).
- Blocked. Physical verification awaits a spare phone. Migration 014 staging calibration and the public signing transition remain separate release gates.
- Planned. Verify rc.1 data retention, native glass, outdoor GPS, Mapbox replay, Story Studio and controlled multi-athlete gameplay.

## Task 018 final readiness

- Implemented. Matched elapsed-time comparisons, explicit limited GPS coverage in split analysis, Home recovery from invalid routes, and the [Claude UI handoff](CLAUDE_FINAL_UI_HANDOFF.md).
- Tested. 125 mobile tests, six API tests, TypeScript, affected-file lint and isolated browser checks. Reviewed existing hosted-compatible migration 014 and rollback evidence.
- In progress. Separate premium UI worktree handoff.
- Blocked. Migration 014 field calibration, secure signing transition and release approvals remain pending. Migration 012 requires independent approval.
- Planned. Follow the [final integrated Android checklist](TASK_018_FINAL_READINESS_REPORT.md#final-integrated-android-checklist) on spare devices and authorized staging.

## Task 017 fitness experience

- Implemented. Measured kilometer and mile splits, pace and elevation analysis, local route replay, personal bests, weekly and monthly comparisons, private fitness goals, and scoped history filters and notes.
- Tested. 123 mobile tests, six API tests, workspace TypeScript and lint, API build, Android Hermes export, and an isolated Chrome walkthrough of history, replay, Stats, and goals.
- In progress. Premium presentation handoff uses the typed contracts in the [Task 017 report](TASK_017_FITNESS_EXPERIENCE_REPORT.md).
- Blocked. Native field verification awaits an approved Android build. Production signing and release gates remain in place.
- Planned. Verify replay on native Mapbox and compare measured pace and altitude against a physical outdoor session with a pause and screen-off recording.

## Task 016 GPS and competitive integrity

- Implemented. Stationary time correction, isolated GPS spike rejection, duplicate fix recovery, signal feedback, and proposed multi-signal competitive validation. Personal history is independent of competitive receipts.
- Tested. 66 mobile tests, six API tests, TypeScript, affected-file lint, API build, Android Hermes export, and PostgreSQL 17.12/PostGIS 3.3.7 forward and rollback tests. Concurrent claims, rankings, covered-edge scoring and a real scheduled Cron transfer passed.
- In progress. Field calibration of GPS and movement classifications awaits a staging build and paired physical recordings.
- Blocked. Migration 014 requires separate production approval. The public signing and release gates remain in place.
- Planned. Stationary, walking, running, screen-off and safe bicycle and passenger vehicle comparisons on disposable accounts.

## Task 015C integrated secure Android candidate

- Implemented. Private ARM64 `1.0.3-rc.1` build with dedicated signing, embedded runtime `1.0.2-native.2`, and disabled OTA and Activity Backup. Previous APK hashes are preserved.
- Tested. TypeScript, ESLint, 54 focused tests, Android Hermes bundling, native release lint, release assembly, APK signature and embedded configuration. Production guard, integrity and Cron passed their read-only checks.
- In progress. Private field and visual verification on an authorized spare Android phone.
- Blocked. Physical verification awaits a device. Gameplay field tests need staging. Native transparent PNG remains unavailable in the accepted Story Studio implementation. Public release remains gated on signing migration and verification.
- Planned. Follow the Task 015C spare-device checklist for cold startup, gameplay, GPS and Story Studio sharing.

## Task 015B controlled production deployment

- Implemented. Owner-approved migration 013 committed on the FunRun production database at 19:00:40 IST on 6 December 2026. The separately gated profile grant migration was excluded.
- Tested. Encrypted logical recovery archive and readback, production RPC privileges, six v1.0.2 catalog contracts, the overlap guard, four valid territories with zero material overlap, and successful post-commit Cron run `10042`.
- In progress. Private Android field verification awaits staging accounts and spare devices.
- Blocked. Public APK and production OTA remain held by signing and native verification. Migration 012 requires its own approval.
- Planned. Complete the private two- and three-athlete gameplay, screen-off recording and Story Studio checks from Task 015A.

## Task 015A deployment readiness

- Implemented. Reproducible gameplay forward and rollback harness, a v1.0.2 RPC contract fixture, an actual Cron worker check and the private native test plan.
- Tested. Baseline, 013 and rollback on PostgreSQL 17.12 and PostGIS 3.3.7, with pg_cron 1.6.4. The hosted read-only audit found zero material overlap. Integrated branch ancestry, TypeScript, lint and 41 focused tests passed.
- In progress. The private native plan is ready for an authorized staging backend and spare Android devices.
- Blocked. Production SQL requires explicit approval. Public publication remains held by signing and native verification. Migration 012 requires its own approval.
- Planned. Run the physical two- and three-athlete checks, background recording and Story Studio photo and sharing checks using the private bundled candidate.

## Task 015 gameplay integrity

- Implemented. Proposed exclusive ownership guard, deterministic claim retries, native PostGIS distance correction, measured-only closure, current ownership views and outcome labels. The public Activity Backup entry and deep link are hidden.
- Tested. Real three-client PostgreSQL/PostGIS races, migration rollback, PGlite, 94 workspace tests, TypeScript, lint, API build and Expo JavaScript bundles. Browser screenshots show both owners' perspectives and a saved rival-route result. Read-only hosted audit found zero material overlaps.
- In progress. Staging review for the proposed gameplay migration on a hosted-compatible PostGIS version.
- Blocked. Production SQL requires owner approval. Public APK and OTA remain held by signing and native migration verification.
- Planned. Physical Android GPS comparison with several athletes and current ownership checks on approved staging.

## Task 014D signing migration verification

- Implemented. Private legacy bridge and dedicated signing modes with certificate checks. The bridge and secure production candidate use their bundles. Secure preview requires a separate OTA verification certificate.
- Tested. Forward grant and rollback passed on isolated PostgreSQL, where the defense Cron job also ran. Hosted disposable accounts verified profiles, avatars, social authorization, guest access and encrypted backup isolation. Workspace TypeScript, lint and 90 tests passed. Both private ARM64 APKs passed signature and embedded configuration checks.
- In progress. Device verification awaits the disposable Android rehearsal.
- Blocked. Hosted SQL deployment and signed preview publication require separate owner approval. The native PostGIS route-clipping assertion fails before and after the grant, while the PGlite suite passes.
- Planned. Owner-controlled offline keystore backup and recovery drill, followed by the disposable Android rehearsal in the Task 014D report.

## Task 013 Story Studio V2

- Implemented. Refined Morning Diary, featured Run Club, and Clean Overlay. Added After Hours and the photo-free Editorial. Photo framing, monochrome treatment, text position and color, captions, and individual stats are editable. Clean Overlay also supports resizing and transparent PNG export in the web editor.
- Tested. Exported all five styles at 1080 × 1920 in Chrome, checked metric and long imperial layouts, and verified the alpha channel and separate route strokes in both transparent variants. Exact-route sharing starts off. Workspace TypeScript, lint, 88 tests, and the Android Hermes bundle passed.
- In progress. Final visual review using the five local exports. The Story Studio branch includes Task 014 security hardening.
- Blocked. The Task 014 publication hold remains in effect.
- Planned. Verify the native share sheet and image output on a physical device when native testing resumes.

## Task 005 Phase A

- Implemented. Fresh GPS start checks, one-second native sampling requests, timestamped pause boundaries, bounded finish-time fix recovery, and separate drawable paths across gaps. Raw fixes within recording windows stay local.
- Tested. Focused GPS regressions cover slow turns, reordered background batches, stationary jitter, weak or mocked fixes, pause boundaries and the measured endpoint.
- In progress. Outdoor comparison awaits a Phase A APK build.
- Blocked. The three-condition distance comparison cannot be verified on the previous APK.
- Planned. Repeat the same outdoor loop with the screen on, the screen off and a pause, then compare the saved map and share-card routes.

## Task 003 running-first update

**Implemented** for Task 003: untargeted native recorder, Mapbox configuration, foreground and opt-in background capture, local draft/history, route summary and private-by-default image sharing. **Tested:** synthetic sample filtering, browser setup and Android prebuild. **In progress:** native acceptance. **Blocked:** physical device QA and configured public map token. **Planned:** native QA, reviewed overlays, authenticated sync and optional game evaluation.


Updated 27 November 2026. Task 001 P00/P01 foundation is implemented and locally checked; release readiness is not claimed.

## Implemented

- Read remote README and all six v2 DOCX specifications; preserve originals; extract readable Markdown including tables and record conflicts.
- npm workspace foundation, strict TypeScript, shared branding/contracts/configurable defaults, API and worker boundaries.
- Expo shell with five destinations, expanding animated dock, central Go, text splash, design tokens, vector icons, shared UI states and all 26 route definitions.
- Opt-in development-only demo, fictional irregular territories, filters/selection/detail sheet, run/walk setup, example Arena/ranking states and local preferences.
- Health endpoint and API middleware, request validation utility, error/logging policy; no false gameplay endpoints.
- Test infrastructure, CI configuration, README and permanent design/architecture/roadmap documentation.

## Tested

- Clean npm ci; typecheck across all four workspaces; lint; 12 tests; API compilation; Android/iOS/web bundle exports.
- Expo dependency check and Doctor 20/20; live health HTTP 200.
- Browser interactions, release-mode demo guard, representative screenshots and 320px dock target bounds. Full evidence/limits in TESTING.md.

## In progress

None within the authored Task 001 code scope. Native acceptance and release gates below remain outstanding.

## Blocked

- Release: 15 npm advisories remain in the SDK-55 tree; coordinated upgrade/security regression required.
- Native map: SDK integration/build, Mapbox configuration and licensed/safety-reviewed pilot polygons.
- Production auth/database: Supabase setup and privacy/age/retention decisions.
- Native acceptance: actual Android/iPhone testing, safe areas, accessibility and frame measurements; no devices verified.
- Gameplay: coverage formula, GPS tolerance, shield/cooldown and deadline-grace decisions must precede implementation.

## Planned

P02–P09: full interaction flows/localization; real Mapbox; Supabase/RLS/PostGIS; GPS buffering/background activity; durable worker/server validation/transactional neutral claims; then battles, rankings, progression; security/native polish; release and competition submission. Clans/seasons/advanced social features deferred.

No real authentication, GPS, production territories, earned XP, ownership validation, queue execution, DB migration deployment, remote CI, APK/IPA or public deployment is complete.

## Task 002 update

- Implemented: field guide, light demo cartography, compact sheet, practice recording, scenario validation, capture/defense feedback, shared progression, Arena and saved preferences.
- Tested: 23 automated tests, bundle exports, Expo checks and browser practice journeys. Browser screenshots cover 360 × 800, 390 × 844 and 430 × 932.
- In progress: native acceptance and accessibility review.
- Blocked: release dependency remediation and physical device evidence.
- Planned: native geographic map and reviewed pilot boundaries for Task 003; authenticated GPS validation follows.

## Task 004.2 update

- Implemented. Session-aware Welcome and account onboarding, real Supabase integration, browser foreground GPS, cross-platform discard confirmation, and a redesigned active recorder.
- Tested. Chrome loaded live Mapbox tiles using injected browser coordinates. The walkthrough verified GPS readiness, recording, pause and resume, local history, and discard from all four draft states. Account fixtures exercised registration, profile setup and both permission paths. Hosted probes verified connectivity and anonymous profile denial.
- In progress. Physical-device and successful hosted account acceptance.
- Blocked. Hosted signup verification requires an inbox the owner controls. Android runtime acceptance requires an authorized ARM64 device. The dependency audit still reports 16 advisories.
- Planned. Verify the authenticated profile row, retained session and native map and GPS on a device before external submission.

## Android startup hotfix

- Implemented. Expo prebuild generates the Android Mapbox public-token resource. The native map waits for token setup before calling telemetry or mounting, and shows an unavailable state when the token is missing.
- Tested. Mobile TypeScript passed. The signed incremental standalone APK contains the three configured public values and matching native resource. An in-place update on a physical Android phone cold-launched without Metro, rendered native Mapbox tiles and produced no fresh FunRun crash entries.
- Blocked. First-run Welcome on the phone requires a fresh app profile. The existing session and data were retained.

## Task 006 branding

- Implemented. Supplied shield and wordmark on Welcome, account and brand headers, shield-only launcher icons and favicon, startup-bound runner animation, and a 9:16 story card using measured activity statistics. The existing route opt-in and native share sheet remain in place.
- Tested. Focused mobile TypeScript and lint checks and Expo icon asset-path resolution.
- Blocked. Native animation, scale positioning and actual shared PNG rendering await device QA on a future APK build.

## Task 005 Phase B

- Implemented. Measured trail and loop captures, transactional ownership, configurable attacks and single-activity defense, gameplay alerts, viewport overlays, leaderboard and isolated practice.
- Tested. Executed the geometry and gameplay SQL against disposable PostgreSQL/PostGIS. Focused mobile tests and TypeScript cover GPS regressions, retry scoping and distance preview.
- In progress. Hosted multiplayer and native overlay acceptance.
- Blocked. Hosted verification requires applying the three Phase B migrations and enabling the deadline job. Parallel-session lock verification requires a disposable multi-connection PostgreSQL instance.
- Planned. Apply migrations to staging, test two real profiles and scheduled expiry, then build and verify one integrated Android APK.

## Task 007 final integration

- Implemented. Fixed Metro resolution of the shared branding images and built the standalone ARM64 APK.
- Tested. APK signature, Hermes, native Mapbox token, public configuration, launcher and branding resources, hosted RPC availability and anonymous denial, 29 mobile regressions, workspace TypeScript and local PostGIS.
- Tested on-device. Installed in place, cold-launched without Metro, rendered native Mapbox and loaded signed-in Arena. The fresh app crash buffer was clear.
- In progress. Full visual verification of the corrected splash and final field regression.
- Blocked. Hosted multiplayer writes and Cron execution still require two-profile acceptance.
- Planned. Verify the splash on first run and exercise capture, attack, defense and deadline transfer with real activities.

## Task 008 consumer upgrade

- Implemented. Home, six destinations, athlete profile, scoped local history, analytics, badges, territory receipt celebration, map styles, cancellable countdown, friends, inbox and settings.
- Tested. Focused mobile regressions and the real SQL migration against disposable PostGIS.
- Tested. Browser mobile-width flows and screenshots, signed ARM64 Android packaging, workspace TypeScript and affected lint.
- In progress. Hosted and on-device acceptance.
- Blocked. The hosted social RPCs require migration 008. A physical Android run requires an authorized connected device.
- Planned. Apply migration 008 and verify two real profiles, then exercise native maps, recording and sharing on this build.

## Task 009 final polish

- Implemented. Weekly Home with an empty and populated state, private avatar support and migration, persisted Dark, Light and System appearance, and the signed standalone ARM64 APK.
- Tested. Workspace TypeScript, affected lint, focused mobile regressions, disposable PostGIS, browser screenshots and isolated avatar flows, in-place Android install and cold launch to Home.
- In progress. Hosted avatar acceptance and full native acceptance of maps, themes, recording, sharing and authenticated gameplay on the final build.
- Blocked. Hosted photos require migration 009. Account deletion requires a deployed and verified server-side cleanup and reauthentication flow.
- Planned. Apply migration 009 and run the disposable-profile cases and remaining native checks described in the [Task 009 report](TASK_009_FINAL_POLISH_REPORT.md).

## Task 010 account and photo viewer

- Implemented. Full-screen private avatar viewing, reauthenticated account deletion, resumable backend and per-account device cleanup, and the signed standalone ARM64 APK.
- Tested. 44 mobile regressions, workspace TypeScript, affected lint, disposable PostGIS, Deno Edge test, browser fixtures and hosted deletion of the allowlisted disposable account. Physical Android passed an in-place cold launch, full-size hosted photo load, Close and Android Back.
- In progress. Submission handoff with general account deletion switched off.
- Blocked. General deletion availability requires owner authorization to enable it after disposable-account verification.
- Planned. Enable deletion for eligible accounts after the owner approves the general release. [Task 010 report](TASK_010_ACCOUNT_AND_AVATAR_REPORT.md)

## Task 011 final experience

- Implemented. Home avatar tab navigation, compact inbox refresh and pull-to-refresh, seven recurring Arena challenges, preserved territory and ranking sections, completion badges and general account deletion release.
- Tested. 47 mobile tests, workspace TypeScript, affected lint, disposable PostGIS, browser fixtures, hosted challenge participation and verified-event completion, nondestructive hosted deletion availability and in-place Android smoke tests.
- In progress. Product owner demo recording.
- Blocked. No implementation blockers in the requested scope.
- Planned. Repeat outdoor recording and screen-off field tests in the next field-testing pass. [Task 011 report](TASK_011_FINAL_EXPERIENCE_REPORT.md)

## GPS startup and pause/resume hotfix

- Implemented. Setup keeps a live readiness stream through the countdown. Pause and Resume use the tap timestamps to close and reopen measured windows while keeping the collector attached. Maps and story cards share the same selection of drawable measured lines. Live average pace appears after 25 m and five moving seconds.
- Tested. Workspace TypeScript, affected lint, 42 focused mobile tests, disposable PostGIS and browser fixtures passed. The combined ARM64 APK installed in place and cold-launched on the connected phone with zero fresh FunRun fatal log entries. The owner confirmed recording startup and pause/resume on a real outdoor activity.
- In progress. Separate outdoor screen-off pause/resume and native story-image export checks.
- Blocked. No publication blockers after owner field confirmation.
- Planned. Track the remaining field cases separately from the v1.0.1 release.

## Task 012A location onboarding hotfix

- Implemented. Allow location completes per-account onboarding and opens Home after foreground permission is granted, including approximate permission. Disabled location services and permanently denied permission offer a settings action. Skipping location still offers notification preferences.
- Tested. All 38 focused mobile tests, workspace TypeScript and lint for the changed files passed. A Chrome walkthrough with an isolated signup and 8-digit OTP fixture verified profile setup, permission granted without a GPS fix, direct navigation to Home and restoration after reload. Recording regressions covered the 20 m start threshold and pause/resume.
- Planned. Repeat first-run permission onboarding with a fresh account on Android. [Task 012A report](TASK_012A_LOCATION_ONBOARDING_REPORT.md)

## Task 012B OTA infrastructure

- Implemented. Linked the FunRun Expo project, added preview and production channels, and built the signed v1.0.2 ARM64 base. Settings checks for and applies updates. An on-device activity draft or recording action blocks an update-triggered restart.
- Tested. Workspace TypeScript, lint, 78 tests, Chrome fixtures and local Gradle assembly passed. The APK passed signature and embedded configuration checks. Hosted preview delivery and rollback passed against Expo's update endpoint. Production returned no update.
- Tested on-device. The owner installed preview A and B without ADB, verified restart protection during active and paused recording, saved the test walk, and rolled back to **preview · Bundled with app**. The saved walk still appeared and opened after rollback.
- Released. The signed production v1.0.2 base APK is the GitHub release asset. [Task 012B report and publishing commands](TASK_012B_OTA_REPORT.md)

## Task 013 premium consumer experience

- Implemented. Shared consumer controls and dock motion, Arena and Crew redesigns, You analytics and badges, grouped Settings, GO and recorder presentation, activity completion, and six original Story Studio designs.
- Tested. Workspace TypeScript, affected-file lint, API build, 76 mobile and six API regressions, and an isolated Chrome walkthrough passed. Visual QA includes 36 app screenshots and seven verified 1080 × 1920 story exports.
- In progress. Android acceptance on the existing preview APK. Expo delivered the preview update for runtime `1.0.2-native.1`, and the hosted Hermes SHA-256 matched the local export.
- Blocked. Production approval depends on the owner's physical preview verification.
- Planned. Validate outdoor recording and pause/resume, screen-off collection, native story sharing, appearance and preview rollback on the phone. [Task 013 report](TASK_013_PREMIUM_EXPERIENCE_REPORT.md)

## Task 014 security audit

- Implemented. Local hardening for authentication error messages, avatar cache invalidation, CI action pinning and a vulnerable tooling dependency. Added a disclosure policy and public-safe security overview.
- Tested. Hosted read-only database and endpoint checks, APK signature and configuration inspection, GitHub and website verification, disposable PostGIS and Edge Function tests, and workspace regressions.
- In progress. Private release signing migration review and staging checks for database grant tightening.
- Blocked. The production release requires owner approval of a native signing migration and physical verification of activity preservation.
- Planned. Validate a dedicated signer, native session protection, Auth policy and private reporting, and run the complete hosted A/B and Android acceptance passes. [Security overview](SECURITY_OVERVIEW.md)

## Tasks 014B and 014C signing, transfer and database review

- Implemented. Generated the dedicated local release signing identity, added a certificate-pinned Gradle guard, built account-scoped encrypted backup and restore, and prepared the profile INSERT migration and rollback.
- Tested. The disposable browser transfer verified account isolation, integrity, exact recording windows, scoped preferences and duplicate prevention. The PostGIS suites verified the proposed grant, rollback and reviewed RPC boundaries. Read-only hosted checks verified the active defense Cron, current grant and guest access.
- In progress. Owner custody of a verified encrypted offline key copy and physical verification of the transfer between Android installations.
- Blocked. Production rollout awaits a supported bridge delivery, device acceptance and explicit approval. The proposed Supabase migration also awaits separate approval.
- Planned. Verify physical GPS and rollback on the private signed candidate and repeat hosted authorization with disposable staging accounts. [Signing migration and Advisor report](TASK_014B_SIGNING_MIGRATION_REPORT.md)

## Task 020A.1 glass material refinement

- Implemented. Frosted aqua light surfaces, smoky silver dark surfaces, stronger sheet backings, a reflective six-destination dock with a circular GO control, and recolored original FunRun artwork. Default Mapbox streets follow app appearance. Explicit map layer choices retain their own styles.
- Tested. Workspace TypeScript, ESLint and 41 focused mobile tests passed. Inspected 72 Playwright captures of the running app across six destinations, two themes, two isolated fixture states and 320, 360 and 390 px widths. Explore rendered live Mapbox tiles in all captures. Browser smoke checks covered Satellite persistence after changing appearance and Walk setup with isolated geolocation.
- Planned. Verify native blur, safe areas, scroll performance and outdoor recording readability on Android. Android 12 and newer use the dock blur path. Older Android versions use the translucent fallback.

## Task 020A.2 glass and brand refinement

- Implemented. Added directional reflections, rim highlights and layered shadows to the shared glass surfaces. Each dock icon sits in a small glass lens. Restored the approved neutral dark palette and gave the original FunRun shield and wordmark a larger, two-tone header treatment.
- Tested. Workspace TypeScript, ESLint and 41 focused mobile tests passed. Playwright captured Home, GO and Explore in both themes at 320 and 390 px with isolated empty and populated data. The browser rendered live Mapbox tiles and kept the six dock destinations within the viewport.
- Planned. Verify blur and glass contrast on Android hardware. The dock diffuses its own backing, and cards and controls use SVG lighting. Android versions below 12 use the translucent dock fallback.

## Task 020B private Android candidate

- Implemented. Built FunRun 1.0.3-rc.3, version code 6, for ARM64 with dedicated release signing and OTA disabled. All 27 native libraries match rc.2, and runtime `1.0.3-native.1` is unchanged. The APK is stored in the owner's private candidate directory.
- Tested. Workspace TypeScript, ESLint, API build, 131 mobile tests, six API tests, isolated PostGIS regression, and Gradle release assembly with Android lint passed. APK verification confirmed the signer, 16 KB ZIP alignment, Hermes bundle, Task 020A.2 artwork and theme markers, public service configuration, and unchanged hashes for 19 earlier APKs. Read-only Supabase and Mapbox probes returned the expected responses.
- Planned. On a spare ARM64 device, upgrade the dedicated-signature rc.2 and check activity retention, then verify cold launch, both themes and the dock, GPS and screen-off recording, and native story sharing. ADB reported no attached device during this build.

## Task 020C glass finish and private Android candidate

- Implemented. Simplified shared glass to one soft tint and a thin edge, retained the six-tab dock and its selection animation, matched the Run and Walk icon strokes, compacted the empty weekly chart, and refined the Home and GO actions.
- Tested. TypeScript, ESLint, 39 focused tests, and Gradle release assembly with Android lint passed. Reviewed Playwright fixtures at 320 and 390 px in both themes. Verified the private ARM64 rc.4 APK, version code 7, with the dedicated signer, runtime `1.0.3-native.1`, OTA disabled, and all 20 earlier APK hashes intact.
- Planned. Verify the finish and in-place data retention on an Android device with the dedicated-signed rc.3 installed. ADB reported no attached device.

## Task 020D glass and Rankings visual review

- Implemented. Arena Rankings now features first place, pairs second and third, and groups the remaining ranks in a table with a distinct signed-in row. Shared frosted surfaces, circular controls, and dock finish follow the light and dark material references.
- Tested. TypeScript, ESLint, and 37 focused tests passed. Playwright captured both appearances at 320 and 390 px and checked ranking order, zero to two entries, profile-link visibility, and live Mapbox rendering.
- Approved. The visual review passed owner approval and was committed for Task 020E. Native appearance remains unverified.

## Task 020E activity stability and private release readiness

- Implemented. Saved history and details keep readable entries available when a row cannot be decoded. History and profile totals now distinguish incomplete storage from a confirmed empty account. The SQLite filename, schema, signing identity and ownership rules stay in place.
- Tested. TypeScript, ESLint, 132 mobile tests, six API tests, a real SQLite compatible-upgrade regression and a browser history walkthrough passed. Gradle built the dedicated-signed ARM64 rc.5 with OTA disabled. Artifact verification matched all 21 earlier APK checksums.
- Blocked. ADB did not detect the owner’s device, so its installed version and the status of its previous activity rows remain unknown.
- Planned. Check retained activity on a compatible Android upgrade, complete the public signing transition rehearsal and GPS calibration on staging, then revisit a signed OTA runtime with separate owner approval. [Task 020E release readiness](TASK_020E_RELEASE_READINESS.md)

## Task 021B final acceptance closure

- Implemented. Continued from the successfully installed v1.0.3-rc.6 (versionCode 9) Android build. Verified all screenshots, code paths and committed configuration.
- Tested. All 21 mobile tests, 6 API tests, TypeScript and ESLint passed. APK verified (v2 scheme, `CN=FunRun Release`, SHA-256 `00ef9463f0d5de94f97c476c616b89f82af4b4d9e5dbdf9b29b99566d38898d2`). Installed package confirmed at versionCode 9, `versionName=1.0.3-rc.6`, `firstInstallTime=2026-12-10 14:51:06` (data retained). Zero FunRun FATAL exceptions in logcat.
- Screenshots verified. Home (light, populated), You (profile with Ground Breaker badge), Stats (empty state), Crew (empty state), GO (Run/Walk), Explore (Mapbox), Arena (Challenges) — no visible UI regressions.
- Activity retention verified. You tab shows "Ground Breaker" badge earned 30/11/2026, confirming real historical activity data survived the rc.5→rc.6 upgrade.
- In progress. Owner-assisted outdoor field checks (GPS, screen-off, pause/resume, Story Studio sharing).
- Blocked. No release-blocking issues found.
- Planned. Stable v1.0.3 release procedure ready; requires owner approval to proceed.

## Task 022A final branding and app corrections

- Implemented. Corrected the outdated lime brand assets to the approved smoky/icy FunRun shield (from the read-only launch-film brand package): launcher/iOS `icon`, Android adaptive foreground + smoky `#233336` background, and web favicon. Added a branded native cold-launch `splash` (transparent shield on smoky) in place of the unbranded Expo default. The in-app SVG logo, animated runner splash, reduced-motion behavior and Story Studio exports were already the approved mark and are unchanged. Preserved the prior uncommitted rc.6→versionCode 9 work; no functionality was reset or discarded.
- Audited. Reviewed the Task 021B outstanding areas (GPS/route continuity, screen-off tracking, pause/resume, activity saving/history incl. the 020E malformed-row recovery, stats, Crew, Story Studio/sharing, territory capture/attack/defense, light/dark consistency) for reproducible defects. No new confirmed release-blocking defect found, consistent with Task 021B.
- Release prep. Prepared the signed `1.0.3-rc.7` (versionCode 10) dedicated-signed ARM64 candidate with the package id and certificate pin unchanged, so existing rc.5/rc.6 installs update in place without data loss. Corrected `FunRun-ReleaseSigning.ps1` to derive the private-candidate filename from the app version (was hardcoded `rc.5`). Kept the existing in-app App Updates mechanism (native in-place update for dedicated candidates; no new update system). No GitHub release or production change was published.
- Tested. Workspace TypeScript, ESLint, 133 mobile tests, 6 API tests, Expo Doctor (19/20; one pre-existing SDK-55 advisory), Android Hermes export, and web export (favicon baked from the new smoky asset) passed. Branding assets verified for safe-zone fit and transparency.
- In progress. Signed rc.7 APK assembly and signature verification; owner-assisted outdoor field acceptance on a physical device.
- Blocked. No release-blocking issues found; publication and stable-public rollout await owner approval. [Task 022A report](TASK_022A_FINAL_BRANDING_AND_APP_CORRECTIONS.md) · [rc.7 release candidate](RELEASE-1.0.3-rc.7.md)
