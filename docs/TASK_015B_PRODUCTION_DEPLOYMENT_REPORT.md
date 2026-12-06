# Task 015B production gameplay deployment

6 December 2026. Approved source commit `1f8b943e9307a80cfd840c33a476883a8acfd5dc`. Production project `FunRun` (`owjmfivoxjsxhskjuuyy`). This deployment scope covers [gameplay migration 013](../database/migrations/202612060013_gameplay_integrity.sql). Migration 012 remains independently gated.

The approved Git file has SHA-256 `ee062888a86960b28c6e8035110585d0c6187d8efd5ae9421395570d3380f78a`. The Windows checkout has CRLF endings and SHA-256 `7cc4e2c8861c4bc888626bf232a903a373e1d38ef4bd3fdef3a73f30ab1a92e6`. The migration input is the exact approved Git file with its original LF line endings.

**Production status.** Migration 013 committed successfully at 19:00:40 IST. The deployment used the exact approved SQL through PostgreSQL 17.12 `psql`, with `ON_ERROR_STOP=1` and certificate and hostname verification. The session ran as the existing `postgres` owner. `psql` confirmed `COMMIT` and the database returned a post-commit timestamp of `2026-12-06 13:30:40.752382` UTC.

## Preflight

- Read-only queries identified the production project and confirmed PostgreSQL 17.12, PostGIS 3.3.7 and pg_cron 1.6.4. The 013 overlap guard and territory detail RPC were absent. The authenticated table-level profiles INSERT grant and INSERT on `avatar_path` were both present.
- The aggregate audit found four valid territories, zero material same-owner and cross-owner overlaps, and three negligible interior intersections totaling 0.0000128495 m². The numerical tolerance is 0.0001 m². The audit returned aggregate values only. [Territory audit](../database/audits/territory-integrity.sql)
- All six v1.0.2 gameplay RPC signatures, named arguments, return types and authenticated/anonymous restrictions were recorded. Defense Cron job 1 was active every minute and its latest completed run succeeded.
- Supabase listed zero physical backups and PITR was disabled. A logical snapshot was required as the pre-deployment recovery point. [Supabase backup documentation](https://supabase.com/docs/guides/platform/backups)

## Recovery point

A full logical PostgreSQL archive was captured in a read-only session beginning at 18:56:19 IST and verified at 18:59:29 IST. The offline archive index included profiles, Auth users, territory, challenge, submission and event rows, and Cron configuration. `pg_restore` read the full archive offline and the encrypted copy passed a byte-for-byte decrypted readback. Recovery uses the owner Windows account and its protected local `%LOCALAPPDATA%/FunRunRecovery` directory. The encrypted archive SHA-256 is `cac1c0b0d8cdd61f21ded0cac575d4743edf2859bbab73a5e9bb8ec38a0f2f0f`. This is a logical recovery point, with no production restore performed.

## Post-deployment verification

| Check | Verified result |
| --- | --- |
| Exclusive ownership guard | `territory_exclusive_ownership` is enabled on `funrun_game.territories` and points to the reviewed guard function. |
| Territory detail RPC | `public.funrun_territory_detail(uuid)` exists. Owned by `postgres`, it uses `SECURITY DEFINER` with `search_path` pinned to `pg_catalog`. |
| Permissions | `authenticated` has EXECUTE on the new RPC. `anon` and `PUBLIC` lack EXECUTE. Direct authenticated territory updates remain restricted. |
| v1.0.2 | All six named gameplay RPC signatures, argument names, return types and execution grants match the preflight catalog. The request and response contract was tested on isolated PostGIS 3.3.7 in Task 015A. |
| Profiles INSERT | Table-level INSERT and INSERT on `avatar_path` both matched preflight. |
| Territory integrity | Four valid territories and zero material overlaps before and after, including the same negligible area across three pairs. |
| Defense Cron | Job 1 remains active every minute. Run `10041` succeeded before deployment. Scheduled run `10042` started at 19:01:00 IST after commit and succeeded. |

All production checks used catalog or aggregate SQL and avoided gameplay RPC calls against real accounts. APK publication, OTA publication, signing and consumer navigation were outside the deployment.

## Rollback and native testing

If authorized rollback is required, run the paired file through `psql -X -v ON_ERROR_STOP=1` on the verified FunRun production connection. It restores the prior definitions, removes the guard and detail RPC, and preserves committed gameplay records. Repeat the read-only ownership, grants and Cron checks after rollback. [Reviewed rollback](../database/rollback/202612060013_gameplay_integrity.sql)

Private physical verification remains pending. Use staging accounts and spare Android devices to check the two-athlete repeat route, three-athlete group claims, perspective colors and territory totals, rival-route activity completion, pause and resume, screen-off recording, and native Story Studio photo selection and sharing. The dedicated signing and public release gates remain in place. [Task 015A private native test plan](TASK_015A_DEPLOYMENT_READINESS_REPORT.md#private-native-verification-plan)
