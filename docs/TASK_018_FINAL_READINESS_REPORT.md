# Task 018 final readiness

11 December 2026 · `codex/task-018-final-readiness` · Base `7d52b5abb1dc51280a3e5ed3f1c7680931445a66`

The branch is ready for the visual handoff. The [Claude UI handoff](CLAUDE_FINAL_UI_HANDOFF.md) inventories the screens, presentation components, typed contracts and protected systems. The final integrated APK and physical staging verification are separate release gates.

## Integrated ancestry

`git merge-base --is-ancestor` passed for every commit below. Branch creation started from a clean Task 017 checkout with one existing worktree.

| Capability | Ancestor |
| --- | --- |
| Task 013 premium UI and navigation | `d30c4de` |
| Story Studio V2 and five templates | `124633b` |
| Auth, photo privacy and dependency hardening | `475ab76` |
| Dedicated signing configuration and isolated OTA runtime | `05b1338` |
| First-successful-commit territory ownership, claims and views | `867eba7` |
| Private Android candidate verification | `93fd83d` |
| Task 016 GPS reliability and competitive evidence | `3265540`, `e2341ea` |
| Task 017 fitness analysis, personal records, goals, history, notes and replay | `d4de01e`, `2e7aee0` |

## Functional changes and verification

Implementation commit `5b085367790ac6c4189817a72bc8580b0f0c8f45`.

Stats still shows current week/month to date alongside the full previous period. It now gives that view absolute totals and offers a same-elapsed-time option for relative change. The matched interval starts at the previous local period boundary and runs for the same actual elapsed duration. If that duration exceeds the length of the previous period, the matched view is unavailable. Zero baselines never produce a relative percentage.

Activity detail separates insufficient GPS coverage from splits measured in multiple recorded sections. The existing no-elevation and insufficient-pace states remain explicit. The invalid-route recovery action now names the Home destination it opens.

| Check | Evidence |
| --- | --- |
| TypeScript and lint | Workspace TypeScript and affected-file ESLint passed. |
| Mobile | 125 tests in 19 suites passed. Covered six-tab navigation, onboarding gates, Run/Walk readiness and countdown, pause/resume and simulated Android background delivery, saved activities and editing, splits/elevation/pace, replay, goals/history, account isolation, territory and evidence contracts, community challenges, avatars, Story Studio, backup gates, signing and updates. |
| API | All six API tests passed in the workspace run. |
| Rendered guest walkthrough | Local Chrome with synthetic device rows and external requests blocked. Verified empty and populated history, account/guest visibility, calendar and date filters, saved detail, splits and elevation, replay inputs, notes after reload, Stats comparison controls and goal persistence. |
| Rendered signed-in walkthrough | Local Chrome with a synthetic session and mocked RPCs. Verified account-owned history, splits, both comparison ranges, Morning Diary photo export at 1080 × 1920 with the route off by default, Run Club, challenge joining, active defense, territory detail, rankings, Crew feed, friends and request acceptance. |
| Physical Android | No integrated APK or new physical results for this task. The prior 1.0.3-rc.1 private build predates Tasks 016 and 017. |

## Migration 014 readiness

Production is on 013 per the [controlled deployment record](TASK_015B_PRODUCTION_DEPLOYMENT_REPORT.md). The 014 SQL and its verification fixtures match their Task 016 source. The relevant executable evidence is the previously completed isolated run on PostgreSQL 17.12, PostGIS 3.3.7 and pg_cron 1.6.4. That run passed forward and rollback, the public v1.0.2 contracts, real scheduled defense reconciliation, overlapping/concurrent claims, idempotency, attack/defense, evidence rejections and community event checks. Task 018 reviewed that evidence and the tracked files. [Task 016 verification](TASK_016_GPS_ANTICHEAT_REPORT.md) · [Isolated harness](../database/test/verify-gameplay-release.ps1)

| Artifact | SHA-256 of the reviewed checkout |
| --- | --- |
| [Forward 014](../database/migrations/202612110014_competitive_gps_evidence.sql) | `45f2eb50bd0aaf8ec7c54c54b9db83d0aa9c61353dd80525c11ffac5140c4c1a` |
| [Rollback 014](../database/rollback/202612110014_competitive_gps_evidence.sql) | `b9f9eea4991a112f8d348b6494359bfecd09394cb2cbfb77ca76c3c95733316a` |

- **v1.0.2 public compatibility.** The isolated named-argument tests cover `funrun_game_home`, `funrun_territories`, `funrun_configure`, `funrun_begin_challenge`, `funrun_cancel_attack`, and `funrun_submit`. The older source sends the same recording-window tuples and reads receipt status/reason. Migration 014 preserves those statuses and adds optional `evidenceStatus` on rejections. Ordinary submissions, retries and voluntary local saving use the same contract. More routes can be rejected by the conservative server motion check. Cached historical receipts retain their outcomes. [v1.0.2 contract fixture](../database/test/gameplay-v102-contract.sql)
- **v1.0.3-rc.1 private compatibility.** Source at the candidate commit `93fd83d` uses the same arguments and status/reason handling. Its extra 013 territory detail RPC is outside the 014 diff, and 014 leaves the 013 exclusivity guard and defense processing in place. This is source/SQL compatibility evidence. The actual private APK has yet to exercise 014 on staging. [Private candidate report](TASK_015C_INTEGRATED_ANDROID_REPORT.md)
- **Legacy local challenge behavior.** Both older builds can still count a rejected but locally measured activity in their device-local distance/day community challenge counters. Their original eligibility selectors did not consult the receipt. That difference does not grant territory, ranking, attack/defense, or verified server challenge progress. The integrated candidate checks both GPS evidence and the receipt for opted-in competition. Preserve legitimate personal history for all clients and verify the known legacy discrepancy before agreeing on rollout sequencing.
- **Independence and rollback.** Migration 012 concerns profile grants and is separately gated. The 014 harness builds the 013 baseline without 012 and checks the profile grant and Cron remain intact. The rollback restores the 013 submission and measured-path definitions and removes the private motion helper. It keeps committed ownership and historical receipts.

**Ready for authorized staging calibration.** Before any production decision, verify the three client builds against 013/014 on isolated staging, collect consented outdoor calibration, measure long-route submission latency and lock time, and review false positives and legacy challenge behavior. Preserve the 013 recovery point and use the reviewed transactional forward/rollback files with `ON_ERROR_STOP` only after separate owner approval. Production remains on 013 and the 012 grant change remains independent.

## Final integrated Android checklist

Use a spare compatible ARM64 phone or independent emulator with disposable accounts. Keep the owner's existing installation and activities. Use a controlled straight section and loop for comparisons, record expected distance and conditions, and omit raw tracks or account details from shared QA notes.

| Check | Environment and pass condition |
| --- | --- |
| Package and startup | Spare device. Verify the private APK's expected dedicated certificate and checksum, bundled startup without Metro, and no data migration on the primary phone. Verify sign-in and permitted guest mode. |
| GPS walk/run and stationary drift | Outdoor device, local recording works offline. Compare a known loop for slow/brisk walks and running, good/weak fix status, corners, distance, elapsed/moving time and start/finish sample consistency. Stay stationary for two minutes in open and obstructed conditions; assess drift before continuing. |
| Pause and screen-off | Outdoor Android. Exercise stationary and moving pauses and separate screen-off sessions. Verify paused movement/time excluded, resumed evidence retained, no bridge across the pause, a saved activity reopens, and finish/restart safety holds. |
| Vehicle calibration | **Authorized staging with 014** for competitive outcomes. Compare genuine run and safe cycle/passenger-device cases with consent. Phone mounted or stowed during travel. Slow cycling can overlap running speed; short, obstructed and fast human movement need review. Screen results for false positives and confirm rejected personal saves. |
| Native replay and elevation | Android and Mapbox access. Replay with Outline and Map, scrub across disconnected windows, play/pause/change speed, and background the app. Compare outdoor elevation to a known reference route, including weak altitude accuracy and flat stationary readings. Verify unavailable is shown where evidence is absent. |
| Story Studio | Android. Inspect all five templates with a disposable photo, exact route off at first, separate lines when enabled, 1080 × 1920 PNG and native sharing. Transparent Clean Overlay remains web-only. |
| Ownership, ranking and deadlines | **Authorized staging.** Same measured route with two athletes, three competing claims on fresh ground, a legitimate attack and defense, expired defense via Cron and idempotent retry. Verify owner colors, personal area/ranking, compatible old-client receipts and separation from local history. |
| Account isolation and UI | Android guest plus two disposable accounts. Scope activity/history, notes and goals across sign-out and restart, test authorized social/avatar visibility on **staging**, and confirm light/dark/system, map layers and small-screen navigation. |

The new bundle and APK will need their own verification after the UI integration. The dedicated signing transition and user-data preservation remain gated. Production OTA, public APK, signing changes and deployment of migrations 012/014 require their existing independent approvals. Activity Backup remains hidden.

## Claude worktree setup

From PowerShell, create a separate branch/worktree at the final Task 018 revision. This leaves the current workspace checkout available for verification and provides a shared Git history.

```powershell
$funRunUiBase = git -C 'D:\FunRun' rev-parse codex/task-018-final-readiness
$funRunUiParent = Join-Path $env:USERPROFILE '.codex\worktrees\funrun-final-ui'
$funRunUiPath = Join-Path $funRunUiParent 'FunRun'
New-Item -ItemType Directory -Path $funRunUiParent -Force | Out-Null
git -C 'D:\FunRun' worktree add -b codex/claude-final-ui $funRunUiPath $funRunUiBase
git -C $funRunUiPath status --short --branch
git -C $funRunUiPath rev-parse HEAD
```

Open the new worktree in Claude Code and read the handoff before editing layouts. Use repository npm workspaces and an independently configured local or approved staging environment. Keep the UI branch separate until reviewed.
