# Task 017 Fitness Experience

Implemented locally on `codex/task-017-fitness-experience` from Task 016 commit `6ef9907840fdac901efa034f51aac62d4c7d9f4d`. The existing GPS filter, recording windows, private activity stores, unit preferences, Stats, history, and Mapbox adapters provide the foundation.

## What users can do

- Open a saved activity and expand **Activity analysis** for kilometer or mile splits, the fastest eligible full split, a final partial split, pace charts, and elevation.
- Open **Replay route** to play, pause, restart, scrub, or change speed. Replay shows elapsed time, moving time, and measured distance. The offline route outline is the default. The optional Map view uses the existing Mapbox style.
- Open **You → Stats** for weekly and monthly comparisons, separate run and walk results, and all-time personal bests. Select an active calendar day to open history for that date.
- Open **You → Stats → Personal goals** to set, change, or disable weekly distance, monthly distance, weekly activity count, weekly active days, or weekly moving time.
- In **Activity history**, filter by Run, Walk, title, and an inclusive local date range. Sort by newest, oldest, measured distance, or elapsed duration. Use **Edit activity details** on a saved activity to change its title or private notes.

## Calculation and privacy

- **Measured distance and time.** The recorder and analytics share the iterator over accepted GPS edges. Each pause window and detected gap starts a new line. The separate legacy gap rule still makes older data readable. Task 016 stationary timing determines when a measured edge's movement begins. Raw fixes, timestamps, geometry, and competitive evidence stay intact.
- **Splits and pace.** Splits use cumulative measured meters and moving seconds. A mile is 1,609.344 meters. Timing at a split boundary is interpolated within its recorded edge. A split spanning several sections displays the sum of measured movement and is marked as split across sections. The fastest full split requires one continuous eligible section. Pace series use 100 m windows within those sections and keep final windows of at least 50 m. Variation is the difference between the slowest and fastest eligible window pace. Displayed activity analysis pace requires sufficient measured distance and time, plausible pace, and coverage by accepted fixes.
- **Elevation.** Both ends of an edge need supported horizontal quality and finite altitude with 0–10 m reported vertical accuracy. Gain and loss use changes after at least 8 m of measured movement and a height change of at least 3 m or the larger endpoint uncertainty, whichever is greater. Missing readings, stationary points, or a new recording segment reset the anchor. The profile preserves gaps and the UI shows unavailable when there is insufficient evidence.
- **Replay.** Playback advances over recorded elapsed time. Distance and moving time hold through a pause or GPS gap and the marker disappears until a measured position is available. The marker can move between the endpoints of a connected edge for display. Replay has no persistence, sync, or gameplay side effects. Mapbox receives the path as local render data when Map view is selected. Base-map tiles use the existing network connection.
- **Personal bests.** Longest run, longest walk, longest elapsed duration, and highest week and month distance use saved personal activity totals. The timed 1 km, 1 mile, 5 km, and 10 km records find the fastest fully measured rolling interval inside one eligible section, separately for Run and Walk. Existing restored activities can contribute personal totals and timed records when the available evidence qualifies. Personal activity remains visible when a competitive submission is rejected. Achievements, leaderboard, territory, and community scoring continue to rely on their existing rules.
- **Periods and goals.** Weeks start Monday and months start on the first day in local time. Comparisons show the current period to date versus the complete previous period. Percentage changes are unavailable for a zero baseline. Goals require saved movement and count distinct local dates for active days. Targets are stored in meters, seconds, or counts, with independent storage for each signed-in account and a separate device-local guest scope. Account deletion clears that account's goal preferences.
- **Private history.** The existing SQLite and IndexedDB saved-row transaction edits only title and notes after checking ownership. Notes stay on this device and are excluded from sharing and the deferred legacy backup format. Older cached summary metrics remain available for historical rollups. Activity detail analysis reads the underlying evidence when available.

## Data contracts for the UI handoff

| Module | Consumer contract |
| --- | --- |
| [activity-analysis.ts](../apps/mobile/src/fitness/activity-analysis.ts) | `analyzeActivity(activity, units)` returns the summary, typed splits, fastest eligible split, pace series and variation, elevation profile, and replay trace. Pace values are seconds per kilometer and elevation values are meters. Each chart series preserves separate measured sections. |
| [activity-analysis.ts](../apps/mobile/src/fitness/activity-analysis.ts) | `activityTrace(activity)`, `replayFrame(trace, elapsedSeconds)`, and `fastestEffort(trace, distanceM)` expose playback and timed records without writes. A frame has an optional position and cumulative meters and moving seconds. |
| [fitness/model.ts](../apps/mobile/src/fitness/model.ts) | `activityFacts(rows, owner, archive)` supplies scoped saved activities. `periodComparison(facts, period, now)` returns current and previous metrics, run and walk breakdowns, and nullable percentages. Use the existing unit formatters at render time. |
| [personal-records.ts](../apps/mobile/src/fitness/personal-records.ts) | `personalBests(facts)` exposes both mode-specific timed records and all-time totals. A null timed record means the evidence did not qualify. |
| [goals.ts](../apps/mobile/src/fitness/goals.ts) and [goal-storage.ts](../apps/mobile/src/fitness/goal-storage.ts) | `goalDefinitions`, `goalProgress`, `loadGoals(owner)`, and `saveGoal(owner, goal)` support the goal editor. Pass scoped facts to the progress selector. |
| [activity-history.ts](../apps/mobile/src/fitness/activity-history.ts) | `filterActivities(facts, filters)`, `validHistoryRange(from, through)`, and `withActivityDetails(activity, owner, archive, values)` support history, calendar, and the saved details editor. Calendar navigation uses `/local-history?date=YYYY-MM-DD`. |

The existing screen and navigation structure remains the integration point for Claude Code. The new controls use the current shared surfaces, buttons, input styles, and theme tokens. Keep calculations in the selectors when restyling the screens.

## Verification

| Check | Result |
| --- | --- |
| Workspace tests | 123 mobile tests across 19 suites and six API tests passed. The mobile tests include splits, elevation, replay controls, personal bests, calendar comparisons, scoped goals and history, notes persistence, GPS, pause and resume, permissions, Story Studio, authentication, and gameplay regressions. |
| TypeScript and lint | Workspace TypeScript and repository ESLint passed. The final replay adjustment also passed a focused lint and formatting check. |
| API build | `npm run build` passed. |
| Android JavaScript export | `npx --no-install expo export --platform android --output-dir ../../artifacts/task-017/android-export` passed from `apps/mobile`. It generated a Hermes bundle and 49 assets. |
| Browser on localhost | Chrome at a phone-sized viewport verified the guest empty state, a scoped synthetic activity loaded from IndexedDB, date and calendar navigation, sorting, activity analysis, mouse and keyboard replay scrubbing, saved title and notes after reload, Stats, and goal creation, persistence, and disabling. The disposable browser context blocked external requests. |

Native Mapbox replay, physical GPS and altitude accuracy, and screen-off field behavior still need a run on a physical Android device when an approved build is available. The browser run used the offline outline. Existing background, screen-off, GPS, and sharing regressions were covered by automated tests.

## Commits and release state

- `d4de01ea60a3a7e29290f9a0ab019aaa43610530` adds measured fitness selectors, local goal storage, and transactional history editing.
- `2e7aee0e0d5c3ec18f8028eb67cdaebbc5008de9` adds the functional screens, replay map adapters, and app regressions.

Production remains on migration 013. Migrations 012 and 014, OTA, APK publication, dedicated signing, and the deferred Activity Backup UI retain their existing release gates. Task 017 generated a local Android JavaScript export and left the APKs and production infrastructure untouched.
