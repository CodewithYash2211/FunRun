# Verification record

## Task 012 — GPX export

Mobile tests now total 100 across 15 suites (previously 59 across 11). New suites: `gpx.test.tsx` (serializer), `gpx-export.test.tsx` (native platform), `gpx-web-export.test.tsx` (web platform), `gpx-ui.test.tsx` (export control and activity-row action).

| Check | Actual result |
| --- | --- |
| TypeScript (all workspaces) | PASS |
| ESLint | PASS |
| Mobile Jest | PASS: 100 tests, 15 suites |
| API tests | PASS: 6/6 |
| API build | PASS |
| `expo install --check` | PASS: dependencies up to date |
| `expo-doctor` | PASS: 20/20 |
| `npm audit` | 10 vulnerabilities (3 moderate, 6 high, 1 critical) — unchanged from baseline; no new advisories introduced |
| GPX 1.1 schema validation | PASS: 4 synthetic GPX files (single run, multi-segment walk with Unicode name, GPS-gap split, elevation variants) validate against the official topografix gpx.xsd via xmllint |
| Web export | Verified by unit tests (Blob MIME type, download filename, object-URL lifecycle) |
| Native export | Unit-verified (temp file write, share-sheet call with GPX MIME type/UTI, stale-file cleanup). **Physical Android/iOS sharing not yet verified on a device** |

GPX export is local-first and generates the file on-device from saved activity points. It does not upload data or alter recording, territory, backend, or database behavior.

## Task 003 running-first update

Task 003 separates synthetic metric tests, mocked persistence tests, web layout checks, native config generation, SDK diagnostics, and physical outdoor verification. See TASK_003_REPORT.md for exact device steps and remaining verification.


Executed on Windows with Node 24.14.0, npm 11.11.1, 27 November 2026 (Asia/Calcutta).

| Check | Actual result |
| --- | --- |
| Six DOCX extraction | PASS: every body paragraph and table-cell paragraph preserved; table counts/hash inventory recorded |
| npm ci | PASS: 1062 packages installed from lockfile; stop Metro before reinstall on Windows |
| npm run typecheck | PASS: mobile, API, worker and shared |
| npm run lint | PASS |
| npm test | PASS: 6 mobile component/navigation tests + 6 API integration tests |
| npm run build | PASS: API TypeScript compilation |
| npm run bundle:mobile | PASS: Android/iOS Hermes bundles and web export |
| npx expo install --check (apps/mobile) | PASS: dependencies up to date |
| npx expo-doctor (apps/mobile) | PASS: 20/20 checks |
| npm run api + live GET /health | PASS: HTTP 200, expected JSON contract |
| Browser interaction script | PASS: five destinations, filters, selected territory sheet/Go handoff, run/walk, disabled recording, Arena states/details, ranking scope, preferences and linked pages |
| 320px browser layout | PASS: dock target dimensions >=44px and no dock horizontal overflow; screenshots reviewed |
| 390px browser screenshots | PASS: representative actual screenshots opened and reviewed |
| Production export browser smoke | PASS: renders without runtime errors; demo controls absent; reduced-motion startup |
| npm audit | NOT CLEAN: 15 advisories, 9 moderate + 6 high, in Expo 55 transitive dependency tree |
| GitHub Actions | Configured; not executed remotely |
| Native/physical device tests | NOT RUN |

Mobile tests cover enabled/disabled/loading buttons, retry messaging, opt-in demo guard, all five dock routes, canceled navigation events and planned result-route contract. Jest mocks Worklets; it does not measure native animations.

API tests cover health schema and headers, unimplemented gameplay endpoints, CORS origins, malformed/oversized JSON, environment rejection and schema stripping. No production auth/DB/GPS/race tests exist because those features are not implemented.

Browser screenshots are local ignored artifacts: explore-unavailable.png, explore-demo.png, territory-sheet.png, go.png, crew.png, you.png and small-explore/arena/go/crew/you.png. Representative screenshots reviewed: Explore, detail sheet, Go, Arena, Crew and You at phone sizes. Browser screenshots do not prove iOS safe-area behavior or native typography/gestures. Reduced-motion browser preference was exercised, not native system settings. No claimed 60 FPS.

## Reproduce

Run npm ci, npm run typecheck, npm run lint, npm test, npm run build and npm run bundle:mobile from the repository root. Use Node 24. Run Expo checks from apps/mobile. CI contains equivalent build/check commands on Linux; no remote CI result is claimed.

For browser checks install Chrome, set EXPO_PUBLIC_DEMO_ENABLED=true in apps/mobile/.env and run npm run web -w @funrun/mobile. In another terminal run npm run test:visual. The script uses localhost:8081 and generates artifacts/. It needs the server running and no conflicting listener on that port.

## Remaining release gates

Resolve npm advisories through a coordinated compatible Expo/Router upgrade and native regression, not audit --force. Test physical Android and iPhone: small screens, iOS safe areas, dynamic text, screen reader labels, hardware back, sheet drag/scroll/dismiss, repeated/interrupted navigation, reduced motion, haptics disabled, offline/permission flows. GPS and native map behavior cannot be verified before those integrations exist. No APK/IPA or store submission was produced.

## Task 002 verification

17 mobile tests and six API tests passed. The reducer tests cover interrupted countdown, pause/resume, insufficient distance, review, coverage rejection, upload error, duplicate submission, claim, attack, defense, expiry and reset. The browser walkthrough captures 18 screens and three phone viewports. Expo Doctor passed 20/20. TypeScript, ESLint, API compilation and Android/iOS/web exports passed. See TASK_002_REPORT.md for audit and device limits.

## Task 004.2 verification

TypeScript, ESLint, API compilation, 32 mobile tests and six API tests passed. Expo Doctor passed 20/20. Chrome loaded the live Mapbox style and tiles while browser geolocation used injected coordinates. Keeping a draft preserved recording. Confirming discard removed active, paused, finished-but-unsaved and recovered drafts while preserving saved history. Subsequent GPS callbacks did not recreate deleted drafts. Account browser tests used fixtures to cover onboarding and permission grant and skip paths. Hosted probes covered reachability and anonymous RLS denial. See TASK_004_2_REPORT.md for evidence and remaining acceptance steps.

## Task 005 Phase B

The actual PostGIS migrations and database assertions ran in a disposable embedded PostgreSQL instance. This checks real spatial operations, functions, transactions and authorization constraints in a single connection. The parallel-session harness and hosted Cron and Android surface still need a staging run. The focused mobile test paths and exact verification commands are in TASK_005_B_REPORT.md.
