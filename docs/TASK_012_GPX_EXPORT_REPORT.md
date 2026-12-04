# Task 012 — GPX export report

## Scope

Add GPX 1.1 export for saved running and walking activities: from Activity history rows and from saved activity details. Native platforms share a temporary `.gpx` file via the share sheet; web downloads the file. Export is local-first, guest/signed-in agnostic, and privacy-conscious (explicit user action; file contains recorded coordinates/timestamps; no upload; no internal identifiers).

## Implemented

- `apps/mobile/src/running/gpx.ts` — pure GPX 1.1 serializer:
  - Correct namespaces, `version="1.1"`, creator, metadata time; one `<trkseg>` per recording segment; GPS-loss gaps split into separate `<trkseg>` elements so no straight line is drawn across lost coverage.
  - Full-precision latitude/longitude; finite-range validation; elevation emitted only when present (zero and negative valid); UTC ISO-8601 timestamps; XML escaping; control-character stripping; activity names preserved (Unicode); explicit errors for unsaved, empty, or malformed activities; no ids/owner metadata emitted.
- `apps/mobile/src/running/gpx-export.ts` — platform-split base (mirrors `storage.ts`/`gps.ts` conventions).
- `apps/mobile/src/running/gpx-export.native.ts` — writes a `FunRun_<Mode>_<UTC>.gpx` temporary file via the modern `expo-file-system` API (`File`/`Paths.cache`) and opens the share sheet (`expo-sharing`, MIME `application/gpx+xml`, UTI `public.xml`). Requests are serialized; stale export files older than 7 days are swept best-effort without ever blocking an export or removing freshly shared files.
- `apps/mobile/src/running/gpx-export.web.ts` — Blob → object URL → temporary anchor download with safe revoke.
- `apps/mobile/src/running/export-button.tsx` — reusable export control with busy guard, accessibility, and status callback.
- `apps/mobile/src/fitness/ui.tsx` — `ActivityRow` gains an optional `action` slot (default unchanged for Home/You).
- `apps/mobile/app/local-history.tsx` — per-row “Export GPX” action with success/error notice.
- `apps/mobile/app/record.tsx` — saved-state “Export GPX” button plus concise privacy note; record-screen entry point intentionally deferred.
- `apps/mobile/package.json` — `expo-file-system@~55.0.26` declared as a direct dependency (already present transitively; lockfile change is exactly one line).
- Docs: README feature note, `docs/TESTING.md` verification section, this report.

## Testing

- New automated suites: serializer (25 cases incl. pause/resume segments, gaps, XML escaping, Unicode, control chars, elevation edge cases, malformed data, large activity, metadata privacy), native platform (share invocation/metadata, filename, availability failure, write failure, serialization, stale cleanup, cleanup resilience, draft rejection), web platform (Blob type/content, filename, object-URL lifecycle, draft rejection), UI (export control behavior, row action, navigation preserved).
- Baseline: typecheck, lint, 59 mobile tests, 6 API tests, build, expo checks, audit profile. After: typecheck/lint pass, **100/100 mobile tests**, 6/6 API tests, API build pass, `expo install --check` pass, `expo-doctor` 20/20, `npm audit` unchanged (10 total; no new advisories).
- GPX schema: four synthetic exports validate against the official GPX 1.1 XSD (`xmllint --schema`).

## Verification limits

- Physical Android/iOS share-sheet flow not yet exercised on a device (no device available); native path is unit-verified.
- Web behavior verified through unit tests in the RN test environment, not a live browser session in this environment.
- Exported files use recorded points; they are not sanitized or anonymized (by design, and documented in the UI).

## Files changed

| File | Change |
| --- | --- |
| `apps/mobile/src/running/gpx.ts` | added |
| `apps/mobile/src/running/gpx-shared.ts` | added |
| `apps/mobile/src/running/gpx-export.ts` | added |
| `apps/mobile/src/running/gpx-export.native.ts` | added |
| `apps/mobile/src/running/gpx-export.web.ts` | added |
| `apps/mobile/src/running/export-button.tsx` | added |
| `apps/mobile/src/__tests__/gpx.test.tsx` | added |
| `apps/mobile/src/__tests__/gpx-export.test.tsx` | added |
| `apps/mobile/src/__tests__/gpx-web-export.test.tsx` | added |
| `apps/mobile/src/__tests__/gpx-ui.test.tsx` | added |
| `apps/mobile/src/fitness/ui.tsx` | modified (optional action slot) |
| `apps/mobile/app/local-history.tsx` | modified (export action) |
| `apps/mobile/app/record.tsx` | modified (export button + privacy note) |
| `apps/mobile/package.json` | modified (direct dependency) |
| `package-lock.json` | modified (one line) |
| `README.md` | modified (feature note) |
| `docs/TESTING.md` | modified (verification section) |
| `docs/TASK_012_GPX_EXPORT_REPORT.md` | added |
