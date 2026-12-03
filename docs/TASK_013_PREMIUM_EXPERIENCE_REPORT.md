# Task 013 Premium Consumer Experience

The redesign is on `codex/task-013-premium-experience`, based on the v1.0.2 release at `77f68b97fe583c605b5360a20d60cf13d542f4c8`. It uses the existing Android runtime `1.0.2-native.1`.

## Implementation and review history

| Stage | Commit | Changes |
| --- | --- | --- |
| A | `ce0ec29` | Theme-aware surfaces, rows, empty states and segmented controls. The dock keeps its position as the selected icon and indicator animate. Reduced motion applies to navigation and screen transitions. |
| B | `424c913` | Arena separates joined, featured and upcoming challenges. Challenge details show measured progress and genuine completion. Territory cards use real boundaries when authorized geometry is loaded. Rankings show the actual leaders and the viewer's rank, including single-leader and unranked states. |
| C | `c18f5d0` | Crew separates shared activity, friends and requests. Exact-username search, confirmations for relationship actions, permitted athlete profiles and the private photo viewer remain available. Shared feed entries contain authorized summaries. |
| D | `7660a35` | You exposes activity history, measured charts, personal records, the territory collection and earned badges. Charts have axis labels and screen-reader-friendly values. Badges show real progress and distinguish earned and locked states. |
| E | `0c17b28` | Settings uses a compact hub with separate screens for preferences, privacy and account security, notifications and App Updates. Each route keeps the existing preference and account handlers. |
| F | `48e14c2` | GO presents Run and Walk choices, real map context, GPS readiness and optional targets. The countdown uses the recorder's existing state and cancellation. Active recording provides Map and Stats views, moving time, measured distance and Avg. pace. |
| G | `52c3587` | The activity summary presents the measured result, route, genuinely earned milestones and actions to save, view or share. Territory submission status comes from the existing authoritative result. |
| H | `f616e0b` | Story Studio uses the same SVG composition for preview and export. It can select, crop and frame a local photo, apply warm or cool tones, edit a caption, choose type and alignment, show or hide statistics, reposition or resize the route, and reset the composition. |
| I | `efa4361` | Integrated verification, accessibility state for segmented controls, map control contrast, consistent area units and territory management in the detail flow. |

Area formatting uses the selected units for display. The held geometry and canonical scoring values still come from the existing gameplay data. Cards render a small SVG boundary from authorized geometry instead of mounting individual Mapbox views. The territory detail screen renders Mapbox when geometry is available. Some territories need to be loaded through Explore first. The hosted dashboard does not provide a verified capture date or event-to-territory identifier, so the Arena timeline remains the source for recent events.

## Story Studio

| Template | Visual direction and eligibility |
| --- | --- |
| Street Running | Dark athletic typography, diagonal track lines and an optional photo at the top. |
| Morning Miles | Warm paper, large serif figures and a framed photo or original sunrise graphic. |
| Editorial | A light grid, compact rules and an optional photo panel. |
| The Route | An open route composition with a grid-ring motif. The measured route appears after consent. |
| Ground Claimed | A confirmed claim and its real boundary unlock this template. |
| Milestone | An achievement earned by the selected saved activity unlocks this template. |

Every new story starts with exact GPS route consent off. The route renderer preserves separate recorded segments and never connects missing data. Story options are scoped to the current owner and activity. Photos and image rendering stay on the device or in the browser. Captions are separate from measured results.

The browser downloads a 1080 × 1920 PNG. Android uses the already embedded ViewShot and Expo Sharing pipeline. Native PNG quality, crop framing and the Android share sheet need a physical preview check. Advanced gesture and undo editing, transparent overlays, direct Instagram integration and direct Android gallery save are deferred. Users can share through the existing Android share sheet.

## Automated and browser verification

- Workspace TypeScript, affected-file lint and API build passed. The workspace regression run passed 76 mobile and six API tests. Existing React `act` warnings appear in session tests.
- Automated coverage includes selected navigation, community progress, locale and unit formatting, measured route segmentation, GPS readiness, countdown cancellation, duplicate-start protection, recording permissions, pause and resume, private activity storage, story privacy and template eligibility, and OTA restart protection. The onboarding fixture was updated to supply the reduced-motion hook now used by the shared page.
- Chrome used isolated accounts, activities, routes, profile images and gameplay responses. The walkthrough blocked actual Supabase requests, exercised challenge joining, request acceptance, username search and appearance persistence, and checked the Arena and Settings layouts at 320, 360 and 390 px. Mapbox loaded real tiles behind the fixture territory and recording locations. The walk passed GPS acquisition, countdown, recording, pause with simulated movement, resumption with a fresh segment, and saving. The finished route showed separate segments.
- The six story compositions exported at 1080 × 1920. The browser also exported a sample photo with the warm filter and distance switched off. The exported images showed two separate route segments where explicitly enabled. Reopening the editor restored route privacy.

Visual QA is under `artifacts/task-013/`. The 36 app screenshots are grouped into `visual-review-1.png`, `visual-review-2.png` and `visual-review-3.png`. `story-studio/browser-export-contact.png` is a review sheet made from the seven exported PNGs. Run the browser walkthrough from the repository root with `node scripts/task013-visual.cjs` after starting Expo Web on port 8090.

## Android preview and physical acceptance

Expo published the integrated code at `efa436192aa78c2cbf7aeaf78a561c2ce08667e7` to Android **preview** on December 3, 2026 at 18:26 IST. The update group is `432aba9c-ac9c-4483-9ced-5dc5d6ffe56d` and the Android update ID is `01a23bfa-028a-7b0e-bd1f-3900b5952e0e`. [Expo preview update](https://expo.dev/accounts/yashvaidya/projects/funrun/updates/432aba9c-ac9c-4483-9ced-5dc5d6ffe56d)

- The manifest and its 4,332,276-byte Hermes bundle returned HTTP 200 for Android runtime `1.0.2-native.1`. The bundle matched the manifest and local export SHA-256 `9e8ff8c66c4534eb0f6f730f5fa4cc036dc33bc91d5146bc6c5c9b061e9f1566` and contained the expected public configuration and Task 013 UI. The audit covered the Task 013 diff and checked the compiled string table for privileged credential patterns.
- Production returned HTTP 204 both before and after publication. Preview also returned HTTP 204 when requested with an incompatible runtime.

Both existing APK hashes matched Task 012B. The production APK SHA-256 is `3c3dbc59d4beec25bde3c7ec6612061c8ec189e7f87e5a50398d9ea5bf730407`. The local preview APK SHA-256 is `51f12a84f28108c926381d434b61a29d85aa8ec31b461b45e0e39f1f7b00fdfd`. The task changes use the existing native permissions and packages. The signing identity, Mapbox native startup configuration, database migrations, and package lock retain the v1.0.2 versions.

The existing preview APK is at `D:\FunRun\artifacts\final\FunRun-v1.0.2-preview.apk`. On that APK, open **You → Settings → App Updates**, confirm the channel is **preview**, then choose **Check for updates**. Finish and save or discard any recording before choosing **Install and restart**. After launch, confirm the redesigned Arena and Settings and open **Create story** from a saved activity.

Use an outdoor Run or Walk to verify the 20 m GPS threshold, countdown, screen-off collection, pause and resume, save and reopen, route segment separation and the native share sheet. Test the territory and Crew flows with an authorized disposable account. Verify Light, Dark, System and reduced motion on the phone. Run a restart-safety check with an update available during active and paused recording. After a preview rollback, confirm an existing activity still opens from history.

Task 012B's physical OTA and rollback checks remain the baseline. Task 013 device acceptance is pending.

If the preview needs to return to the embedded bundle, run the documented preview rollback from `D:\FunRun\apps\mobile`. The owner can apply it from **App Updates** and verify **preview · Bundled with app**. [Task 012B publishing and rollback instructions](TASK_012B_OTA_REPORT.md)
