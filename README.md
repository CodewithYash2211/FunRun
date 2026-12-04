# FunRun

**Run Anywhere. Claim Your Ground. Defend What's Yours.**

FunRun records outdoor runs and walks, builds personal fitness analytics from saved activity, and offers optional real-world territory competition. Free recording and local history are available to guests and work without a connection.

[Download the latest FunRun for Android](https://github.com/CodewithYash2211/FunRun/releases/latest/download/FunRun.apk) · [Release notes](https://github.com/CodewithYash2211/FunRun/releases/latest)

## Screenshots

<img src="docs/screenshots/home.png" alt="Home showing the weekly dashboard for a new athlete" width="250"> <img src="docs/screenshots/arena.png" alt="Arena showing Weekly 10K and an active defense alert" width="250"> <img src="docs/screenshots/inbox.png" alt="Notifications with the compact refresh control" width="250">

Screenshots from the running app. The Arena and inbox examples use isolated QA data.

## The app

| Destination | What you can do |
| --- | --- |
| Home | See weekly distance, moving time, activity count and streak, seven days of activity, owned ground and the latest saved activities. New athletes can start through GO. |
| Explore | Browse real Mapbox maps, switch layers, and select nearby territory |
| Arena | Join recurring community challenges, manage territories and battles, and view the verified territory leaderboard |
| GO | Start a run or walk with a fresh GPS fix, pause or resume, and save a local activity |
| Crew | Find discoverable athletes, manage friend requests, and view shared summaries |
| You | Review activity history, trends, personal records, badges and territory |

Activities are private by default. Friend sharing publishes an optional statistics-only summary. An exact route can be included separately in the native story image. Opting into territory capture sends measured GPS evidence for server validation and makes the captured territory boundary visible to other players.

The Android app supports a start countdown, GPS route recording with pause and resume, screen-off recording, local history and native story-image sharing. The notification inbox covers friend requests, territory events, deadline reminders and achievements.

Saved activities can be exported as **GPX 1.1** files from Activity history and saved activity details — on Android/iOS through the native share sheet, and on web as a file download. Export is local-first: the file is generated on the device and only leaves it when you share it.

v1.0.1 keeps GPS readiness current through setup and countdown. Pause and Resume use separate measured recording windows, so movement during a pause contributes zero distance, moving time or territory progress. The live **Avg. pace** display waits until enough movement has been measured.

v1.0.2 opens Home once you grant foreground location permission during onboarding, including approximate location. Run and Walk still require a fresh GPS fix within 20 metres.

The Appearance setting offers Dark, Light and System. Dark remains the default. The Home avatar opens You. Tap an authorized photo on a profile to open the full-size viewer. Eligible email/password accounts can permanently delete their account in You → Settings → Account & Security.

## App updates

Install the v1.0.2 APK once to enable over-the-air app updates. FunRun checks at startup and periodically when returning to the foreground. Open **You → Settings → App Updates** to check manually and choose **Install and restart**. Finish and save or discard an activity before applying an update. FunRun blocks update-triggered restarts during active or paused recording.

## Install on Android

The standalone APK supports ARM64 Android devices. It includes its JavaScript bundle and runs without Metro or a computer.

1. On your phone, download [FunRun.apk](https://github.com/CodewithYash2211/FunRun/releases/latest/download/FunRun.apk).
2. Open the APK. If Android asks, allow APK installation for the browser or file manager you used, then tap **Install** or **Update**. Install over the existing app to retain your local activities.
3. Open FunRun. Sign in for hosted challenges, friends and territory play, or continue as a guest to record an activity. Grant location access when starting a run or walk. Screen-off recording uses the app's Android background location controls.

With an authorized phone connected over USB, you can install the downloaded file from its folder with `adb install -r FunRun.apk`. This also updates a compatible existing FunRun installation in place.

v1.0.2 APK SHA-256 `3c3dbc59d4beec25bde3c7ec6612061c8ec189e7f87e5a50398d9ea5bf730407`

## Run locally

Use Node 24 and npm workspaces.

```powershell
npm ci
npm run web -w @funrun/mobile -- --localhost
npm run typecheck
npm test -w @funrun/mobile
```

Use [the example environment file](apps/mobile/.env.example) to configure the existing Supabase project base URL, publishable key and public Mapbox token. Keep app environment files out of Git. A native development or standalone build is required for native Mapbox, screen-off recording and image export.

The disposable database checks use an optional local test runtime. Installation and verification commands are in the [Task 008 report](docs/TASK_008_CONSUMER_UPGRADE_REPORT.md).

## Hosted setup

Apply the database migrations in order to a new Supabase project. The hosted FunRun project is on [migration 011](database/migrations/202611300011_community_challenges.sql), which adds the challenge catalog and private participation. Territory challenge progress comes from verified gameplay events. Fitness challenge progress is calculated from accepted GPS data on the device. Keep the existing `funrun-resolve-defense` Cron job active. The [Task 011 report](docs/TASK_011_FINAL_EXPERIENCE_REPORT.md) records verification and release commands.

## Verification

[Task 011 verification](docs/TASK_011_FINAL_EXPERIENCE_REPORT.md) records the physical Android cold launch, hosted challenge and account checks, 47 mobile tests, TypeScript, lint and PostGIS checks.

For v1.0.1, the owner confirmed outdoor recording startup and pause/resume on Android. The hotfix also passed 42 focused mobile tests, TypeScript, lint, PostGIS and browser checks. Separate outdoor checks for screen-off pause/resume and native story-image export are pending.

For v1.0.2, the owner installed two preview OTA updates on Android, verified active and paused restart protection, and confirmed that the saved test walk still opened after rollback. See the [location onboarding report](docs/TASK_012A_LOCATION_ONBOARDING_REPORT.md) and the [OTA verification and publishing guide](docs/TASK_012B_OTA_REPORT.md).

[Product direction and territory rules](docs/PRODUCT_DIRECTION_V3.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md)
