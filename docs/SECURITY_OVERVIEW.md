# FunRun security overview

**Release recommendation:** Hold the next production OTA. The Android release signing review found a critical issue that requires a new native build and a tested user migration. Task 013 preview remains separate from the public release. The existing public and local APK hashes matched the release record during this audit.

## Trust boundaries

The Android APK and Expo update deliver code to a device the user controls. The browser runs in the same trust category. Supabase Auth establishes identity, and PostgreSQL and Storage enforce access independently of the UI. Supabase Edge Functions use server credentials for narrow operations such as account deletion. Clients send optional territory evidence to the database, where PostGIS evaluates eligible movement and resolves writes transactionally. The social feed shares summaries, and community territory challenges use verified gameplay events.

The Embarko landing page serves release links. GitHub holds the source, workflows and public Android download. Expo controls OTA publishing and channel routing. Brevo delivers verification mail on behalf of Supabase. Mapbox supplies map styles and tiles, so map requests can disclose a viewed area to the map provider. Possession of public client configuration grants only the authorization permitted by the backend.

The audit considered modified clients, cross-account requests, replay and resource consumption, risky dependency updates, private routes shared by mistake, phishing around authentication and release or OTA credential compromise. The review follows [OWASP MASVS](https://mas.owasp.org/), [OWASP API Security Top 10](https://owasp.org/API-Security/), [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/), the [Supabase production security checklist](https://supabase.com/docs/guides/security/production-checklist) and [Expo Update signing guidance](https://docs.expo.dev/eas-update/code-signing/).

## Verified controls

- Hosted metadata showed RLS on 14 application relations and no direct client grants on private tables. The Data API refused all four private application schemas. The public profile uses owner-scoped policies. Hosted anonymous profile and account-deletion availability requests were denied, while the intentionally public community catalog was available. Supabase configuration confirmed email verification and eight-digit OTPs.
- The disposable PostGIS and Edge Function test suites exercised profile, territory, social, avatar, challenge and account-deletion controls. They verified synthetic cross-account restrictions, invalid or replayed evidence handling, and deletion retries with simulated failures. Hosted authenticated A/B tests, multi-connection stress and physical Android testing are separate release gates.
- The avatar bucket is private with a JPEG allowlist and a 2 MiB limit. Story Studio starts with exact-route sharing off. Precise records are local by default. Competitive submission sends measured windows by consent. Gameplay stores receipts and evidence hashes, with authorized territory boundaries visible on the map. A boundary can still reveal a familiar starting area.
- The existing release passed APK signature integrity verification. HTTPS served the landing page and its GitHub APK download returned HTTP 200. The repository is public, its default branch is `main`, and Actions default to read permissions. GitHub reported secret scanning and push protection enabled. The production and preview channels were checked independently.
- A pattern-based scan covered reachable Git objects, public web content, available local build logs and source maps, and released Android JavaScript. It identified the three expected client configuration values in the Android build. Credential response procedures and detailed evidence are recorded privately.

## Local hardening

- FunRun uses generic sign-in and sign-up errors. Existing-account and new-account registration enter the same confirmation screen when the provider explicitly identifies an existing account. Server-side enumeration protection and OTP limits still depend on the hosted Auth configuration.
- Relationship changes immediately invalidate the in-app avatar viewer and discard previously in-flight image URLs. Signed URLs already issued by Storage remain usable until expiry.
- CI now pins GitHub-maintained actions to reviewed commits and disables checkout credential persistence. A compatible update to the Windows process-spawning dependency removed the critical package advisory from the audited tree. Remaining package advisories include Expo tooling and a router dependency. Native and deep-link verification are required for the coordinated SDK and router update.

Workspace TypeScript, lint, the API build, 79 mobile and six API tests, and the Android JavaScript export passed. An isolated Chrome walkthrough passed avatar viewing, Crew, Arena, appearance persistence, simulated GPS recording with pause and resume, activity saving and Story Studio export. A physical Android release test remains pending.

## Owner actions before production

1. Approve and test a native signing migration with a dedicated protected key. Establish a safe way to preserve local activity history before any reinstall path. Test same-package upgrades on the supported Android versions with disposable data before choosing a migration strategy.
2. Protect `main`, enable private vulnerability reporting and review Actions fork approvals, branch rules and dependency alerts. Confirm the private reporting route before publicizing this policy. [GitHub branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [GitHub private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository)
3. Review Supabase Security Advisor, OTP expiry and resend limits, recovery settings and project rate limits. Confirm email provider settings, redirect allowlists and sign-in/session policy. Apply the proposed database hardening only after verifying it with staging profiles. Keep the existing SMTP configuration during verification.
4. Review Android secure session storage, trusted app links, and Expo OTA signing for the next native runtime. On Expo Free, rely on tight publisher access and release approval while evaluating code signing. Expo’s managed end-to-end signing currently requires Production or Enterprise and an embedded certificate in a new build. [Expo Update code signing](https://docs.expo.dev/eas-update/code-signing/)
5. Stage the complete release flow with a disposable account and physical phone. Exercise sign-up, eight-digit OTP, login and onboarding, outdoor recording with a screen-off pause and resume, saving and sharing, competition, avatars and deletion, themes and OTA rollback.

Monitor aggregate Auth and SMTP failure rates, the backlog of deletion retries, Storage errors, invalid gameplay volumes, missed defense resolution and unexpected OTA or release events. Use provider dashboards and minimal structured codes. Keep passwords, OTPs, tokens and private routes out of telemetry.
