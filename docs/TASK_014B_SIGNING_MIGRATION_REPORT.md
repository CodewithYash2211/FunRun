# FunRun signing and activity migration

## Release decision

Use a clean installation signed by the dedicated release key, with an encrypted, verified activity transfer. Keep package ID `com.funrun.mobile`. The existing v1.0.2 APK supports Android API 24 and later, targets API 36, and verifies with APK Signing Scheme v2. Its SHA-256 remains `3c3dbc59d4beec25bde3c7ec6612061c8ec189e7f87e5a50398d9ea5bf730407`.

Android v3 lineage can support rotation starting at API 28. The default v3.1 rotated signer starts at API 33, and older OS versions use the original signer. A lineage rooted in the compromised signing identity would leave users dependent on that identity before cutover, and API 24–27 do not support that rotation path. A clean installation with a new signer is the safer trust boundary. Android may require removing the old package before the new APK can install under the same package ID. Keep the original installation and its data until the transfer is verified. [Android apksigner documentation](https://developer.android.com/tools/apksigner)

## Dedicated signing identity

| Item | Value |
| --- | --- |
| Public certificate | `CN=FunRun Release`, RSA 3072, SHA256withRSA |
| Public certificate SHA-256 | `4125eab7605f473eb7b89c2b56b2e9d9313e5d98375c5ce22f584b8e8dc52827` |
| Local custody | Owner's protected Windows profile under `%LOCALAPPDATA%\FunRunSigning`. PKCS#12 encryption and a CurrentUser-DPAPI-protected passphrase. |
| Release build guard | Expo prebuild writes a dedicated Gradle signing target and checks the certificate before release packaging. The local generated Gradle file also has the guard. Debug builds retain development signing. |
| Offline custody | Owner still needs to create and verify the encrypted offline copy and store its separate recovery passphrase. |

From the repository root, the owner can confirm the certificate and create an offline copy. Use detached media and enter a unique high-entropy passphrase when asked. The command verifies that the offline copy contains the matching certificate. Store the passphrase in the owner's password manager or another protected location separate from the media. Disconnect the media after verification. The local DPAPI secret is tied to this Windows user. The offline PKCS#12 and its separate passphrase are the disaster-recovery materials.

```powershell
./infrastructure/FunRun-ReleaseSigning.ps1 -Action Fingerprint
./infrastructure/FunRun-ReleaseSigning.ps1 -Action Backup -OfflineDirectory 'X:\Protected'
```

Once an APK build is separately approved, `./infrastructure/FunRun-ReleaseSigning.ps1 -Action Gradle -Channel preview` prebuilds and assembles a private ARM64 candidate. It uses ephemeral environment variables and a nonpersistent Gradle worker. Confirm the candidate using `apksigner verify --verbose --print-certs <candidate.apk>` and compare to the certificate above. Only publish the public certificate fingerprint and signed APK hashes. Keep the keystore, passphrases and any recovery copy outside Git and the application.

## Activity transfer

**You → Settings → Activity data → Encrypted activity backup** prepares a portable history file after online verification of the current Supabase account. Android uses the system folder picker and verifies the written encrypted file by reading it back. The browser saves a download and offers the same explicit file verification. Save the file in one local folder and keep the separate recovery code protected. The next installation must verify the same Supabase account and use that code. Use **Verify backup file** before removing an old installation.

Each backup has a randomly generated recovery code with 244 random bits from the platform UUID v4 generator. XChaCha20-Poly1305 authenticates the file and binds it to the account and backup format. The app validates the version, size, identifiers and recording windows. Restore inserts saved records transactionally and skips existing IDs. The payload uses a fixed field list. It carries accepted measurements, gaps, times, titles, and allowlisted local badge dates and inbox preferences. Distance, moving time and personal analytics are recalculated from the preserved measurements. Existing notification settings take precedence on restore. Hosted profiles, gameplay, social data and verified competitive badges stay with the Supabase account.

The transfer excludes sessions, passwords, credential material, guest and ownerless histories, rejected GPS fixes, recording drafts, device-level permissions and competitive receipts. Restored history carries a local restore marker that excludes it from gameplay submission and personal community challenge calculation. The transfer file limit is 24 MiB. iOS file transfer has not been implemented for this Android migration.

### Before migrating an existing installation

1. Verify both source and destination with a disposable account on separate Android installations. Android will not co-install two APKs with the same package ID and different signers on the same device, even across device profiles. Use a second device or a disposable emulator for the signed destination trial.
2. The public v1.0.2 APK shipped before this backup screen. Delivering a backup bridge to existing installations requires a separate, approved release decision. The bridge code still supports the old JavaScript runtime. There is no approved public delivery for it at present. Do not ask users to remove v1.0.2 while their backup is unavailable.
3. Record and save a disposable run on the old-runtime bridge, including a pause and resume. Prepare the backup and use **Verify backup file** with its recovery code. Store the file and code separately. On the newly signed candidate, sign in to the same account and restore. Compare activity count, timestamps, totals, badges and the route gap. Repeat restore and confirm it skips the existing IDs. Sign into disposable account B and confirm the same file is rejected.
4. Confirm the hosted territory and profile still exist under the same account. Record another walk, pause and resume, and inspect saved analytics. Validate the system folder picker and the complete on-device backup and restore before any user-facing reinstall instructions. A second-device restore is the strongest assurance before removing a primary device's copy.

## OTA decision

The old-runtime bridge retains `1.0.2-native.1`. The new signed candidate uses `1.0.2-native.2` and version code 3. Signed preview uses its existing preview channel. OTA is disabled in the new signed production candidate, so subsequent fixes can be delivered as verified APK updates until a trusted OTA mechanism is approved. Managed Expo Update code signing is available on Production and Enterprise. Production is listed at USD 199 per month plus usage. Expo Free and Starter do not include end-to-end code signing. Separate OTA signing credentials and a native embedded verification certificate require a distinct approval and build. [Expo pricing](https://expo.dev/pricing) · [Expo Update code signing](https://docs.expo.dev/eas-update/code-signing/)

## Supabase grant proposal and Advisor review

The only proposed SQL change is to `public.profiles`. A table-level INSERT grant allows a signed-in caller to supply server-managed fields during initial creation of their own row. The RLS owner policy already rejects inserting another account's row. Limit INSERT to `id, display_name`. No RPC, storage policy, Cron job, relationship, data row or SECURITY DEFINER setting changes. The v1.0.2 setup sends only the two approved columns and its display-name update retains the existing column grant.

[Exact forward SQL](../database/migrations/202612030012_profile_insert_scope.sql) · [Exact rollback SQL](../database/rollback/202612030012_profile_insert_scope.sql)

```sql
begin;
revoke insert on table public.profiles from authenticated;
grant insert (id, display_name) on table public.profiles to authenticated;
notify pgrst,'reload schema';
commit;
```

```sql
begin;
revoke insert (id, display_name) on table public.profiles from authenticated;
grant insert on table public.profiles to authenticated;
notify pgrst,'reload schema';
commit;
```

Every flagged authenticated RPC was reviewed against its effective migration. Each is granted directly to `authenticated`, with the public role stripped. The explicit paths are `pg_catalog` for ordinary functions and `pg_catalog, extensions` for spatial functions. The definer context is used to enforce narrow access while the underlying game, social, community and storage tables remain private. Ordinary client roles cannot replace trusted functions in the extension schema. Guest Arena requests the public challenge catalog without a session, and `funrun_community_home()` returns only the public catalog and an empty joined list for that role. Its separate `anon` grant is intentional.

| Flagged RPC | Identity and authorization | Validation, abuse limits and error behavior |
| --- | --- | --- |
| `funrun_avatar_path` | Requires a signed-in viewer profile. Self, discoverable athletes and accepted friends are eligible, subject to reciprocal blocks. Reads selected private profile/storage metadata. | UUID target. Unavailable, blocked or ineligible results are empty. Signed Storage URLs remain bounded by their expiry. No per-RPC quota. |
| `funrun_set_avatar` | Derives the owner from Auth. Sets only the caller's profile and checks the current path before replacement. | Requires a path in the owner's folder, an existing JPEG Storage object and a matching prior value. Explicit unsupported and stale-update errors. Storage enforces MIME and size limits. |
| `funrun_begin_challenge` | Authenticated attacker may reserve an eligible rival territory. Only the active owner/defender can get a defense ticket. | UUID and server-enforced challenge kind/state. Advisory lock, one reservation per attacker and expiry. Unauthorized and unavailable errors expose no private route evidence. |
| `funrun_cancel_attack` | Updates only an active attempt owned by the caller. | UUID and active-state predicate under the write lock. No matching row has no side effect. No separate request quota. |
| `funrun_community_home` | Guest gets the public catalog and server time. Authenticated read includes only participation rows matching `auth.uid()`. | No payload. Small catalog. Access is intentional for guest Arena. No per-call quota. |
| `funrun_configure` | Only the territory owner can change its name and challenge target. | Server bounds the name and target based on verified activity; active challenges lock edits. Generic ownership and validation errors. |
| `funrun_find_athlete` | Signed-in caller searches discoverable profiles, excluding self and reciprocal blocks. | Exact normalized username. Per-account search quota with a rate limit result. Missing or ineligible profiles have an empty result. |
| `funrun_friend` | Derives the caller and actor pair. Each request transition checks sender, target and current relationship state. | UUID and supported action match. Pair lock and daily send quota. Invalid transitions are denied. Different actions may still share the general API budget. |
| `funrun_game_home` | Returns caller-owned territories, participation and relevant events. Global ranking is intentional; avatar fields follow visibility rules. | No payload, limited lists, and deadline reconciliation. Aggregate ranking and reconciliation are residual workload risks; no specific quota. |
| `funrun_join_community` | Requires a current profile and writes participation for the caller only. | Server rechecks the challenge window and inserts idempotently. Closure and validation errors remain explicit. |
| `funrun_share_activity` | Writes and removes only summaries under the caller's actor key. The feed is visible to accepted friends. | ID and input shape checks, then schema bounds for summary fields. These values are client-reported social data and carry no competitive authority. No per-RPC write quota. |
| `funrun_social_home` | Returns the caller's profile, relationships, blocked list and accepted-friend feed. Personal competitive figures use authenticated server-side outcomes. | No payload; capped feed. Relationship lists and repeated refreshes remain resource considerations. |
| `funrun_submit` | Auth supplies actor. Server checks challenge role and deadline, and validates measured evidence before any scoring. | Bounded payload and evidence windows, implausible and mocked sample checks, idempotency, replay detection and write locking. Invalid evidence gets a rejection. Spoof resistance and per-account rate budgets are follow-up work. |
| `funrun_territories` | Authenticated viewport sees intentionally visible territory boundaries. The private evidence and other actors' submission details stay private. | Bounded coordinates and viewport size, capped geometry. Invalid bounds produce an empty response. Repeated expensive requests remain a quota concern. |
| `funrun_update_athlete` | Derives caller through Auth and edits only that profile. | Validates display name, username, bio and discovery flags, enforces username uniqueness. Client should handle a uniqueness failure as a generic username error. |

The owner's December 3, 2026 Advisor export lists zero errors and **17 warnings**, which are expected to remain. Retain the one guest permission and the 15 authenticated definer grants. The profile INSERT fix addresses a separate privilege issue. Leaked-password protection requires Supabase Pro or above and stays deferred on Free. Free-tier options include a longer minimum password, email confirmation, hosted Auth rate limits and secure password changes where supported, or CAPTCHA after testing the existing sign-up flow. Review those settings separately. Keep Brevo SMTP and the verified eight-digit OTP behavior. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)

### Hosted verification after approval

1. With two disposable staging accounts A and B, leave the real accounts and data outside the test. Record existing ACLs and confirm the expected migration history through 011. An authenticated v1.0.2 signup should still be able to create its own profile and edit its display name. A staged request to supply a protected creation column must be refused.
2. Apply only the forward SQL in the staging SQL editor. Verify `has_table_privilege('authenticated','public.profiles','INSERT')` is false and `has_column_privilege('authenticated','public.profiles','id','INSERT')` and the corresponding `display_name` check are true. Check `created_at` and `avatar_path` both return false.
3. Use A and B only. Verify each sees only its private profile. Check that B cannot fetch A's private avatar unless permitted by visibility/friendship. Test friend requests with the correct sender/recipient and denial from the wrong actor. Verify an owner can configure a test territory and the other actor cannot. Confirm that B cannot authorize deletion of A. Use the non-destructive availability operation for production observation.
4. Verify anonymous profile, avatar, game and deletion operations are denied while guest challenge catalog is still public with no joined rows. Confirm existing authenticated community progress and backup-added histories do not affect competitive results. Check the defense Cron status without updating it. Use the rollback file if the v1.0.2 onboarding fixture cannot create its own profile.
5. Seek separate owner approval before applying the identical file on production. Re-run the same regression checks with authorized disposable accounts and review Advisor afterwards. Verification writes and any deletion must stay in disposable staging until separately authorized.

## Verification and remaining release gates

The isolated PostGIS run passed the grant, A/B/anonymous role checks, rollback assertion and existing territory, social, avatar, account deletion and community suites. The authorization test also checked all 15 function grants, definer flags and configured search paths. A read-only hosted baseline confirmed the table INSERT grant is still in place, the guest catalog is still callable, the defense Cron is active and neither client role can create objects in the extensions schema. Hosted authenticated disposable-account testing remains pending.

The disposable Chrome walkthrough used v1.0.2-format local records, including a second account's record on the source device. It verified backup integrity, account A's own record selection, rejection under account B, a fresh-profile restore, exact gaps and timestamps, restored inbox preferences and an identical row after a second restore. Automated tests verified unchanged personal distance and moving time and exclusion from scoring and challenge progress.

Workspace TypeScript, lint, the API build and 87 tests passed across the mobile and API workspaces. The test suite includes GPS readiness, pause and resume, account deletion and OTA restart protection. These are automated regressions, with physical outdoor and restart behavior still awaiting verification on the signed candidate.

The dedicated certificate and protected directory were verified, the release Gradle transform was tested without assembling an APK, and Expo config validation confirmed the package and runtime combinations. The Android JavaScript export uses the existing runtime. The released APK includes the files and UUID native modules that the bridge code uses. Read-only Expo requests showed the old preview update available, no old production update, and no matching update on either channel for the new runtime. Physical Android backup, upgrade, GPS and OTA rollback remain gates. There is no approved APK or OTA publication for this task. The Story Studio correction remains on its separate branch.
