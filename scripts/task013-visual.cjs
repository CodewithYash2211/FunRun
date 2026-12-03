const { chromium } = require("playwright");
const { readFileSync, mkdirSync } = require("node:fs");
const { parseEnv } = require("node:util");
const assert = require("node:assert/strict");
const root = "artifacts/task-013";
mkdirSync(root + "/story-studio", { recursive: true });
const supabase = new URL(
  parseEnv(readFileSync("apps/mobile/.env", "utf8")).EXPO_PUBLIC_SUPABASE_URL,
);
const authKey = "sb-" + supabase.hostname.split(".")[0] + "-auth-token";
const user = {
  id: "d1300000-0000-4000-8000-000000000001",
  email: "fixture@example.test",
  role: "authenticated",
  aud: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-11-25T00:00:00Z",
};
const encode = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const expiry = Math.floor(Date.now() / 1000) + 3600;
const session = {
  access_token:
    encode({ alg: "HS256" }) +
    "." +
    encode({ sub: user.id, exp: expiry }) +
    ".fixture",
  refresh_token: "fixture",
  expires_at: expiry,
  expires_in: 3600,
  token_type: "bearer",
  user,
};
const base = process.env.FUNRUN_QA_ORIGIN || "http://localhost:8090";
let stage = "initialization";
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 852 },
      acceptDownloads: true,
      geolocation: { latitude: 51.511, longitude: -0.147, accuracy: 6 },
      permissions: ["geolocation"],
    });
    await context.route("https://" + supabase.hostname + "/**", (r) =>
      r.abort(),
    );
    await context.route(/\/qa-avatar\.jpg(?:\?|$)/, (r) =>
      r.fulfill({
        path: "assets/branding/logo.png.jpeg",
        contentType: "image/jpeg",
      }),
    );
    await context.addInitScript(
      ({ user, authKey, session, hostname }) => {
        const listeners = new Map();
        let watcherId = 0;
        let coordinates = { latitude: 51.511, longitude: -0.147, accuracy: 6 };
        const position = () => ({
          coords: {
            altitude: null,
            altitudeAccuracy: null,
            speed: 2.4,
            ...coordinates,
          },
          timestamp: Date.now(),
        });
        const geolocation = {
          getCurrentPosition: (success) =>
            queueMicrotask(() => success(position())),
          watchPosition: (success) => {
            const id = ++watcherId;
            listeners.set(id, success);
            queueMicrotask(() => listeners.get(id)?.(position()));
            return id;
          },
          clearWatch: (id) => listeners.delete(id),
        };
        Object.defineProperty(navigator, "geolocation", { value: geolocation });
        window.qaPosition = (next) => {
          coordinates = { ...coordinates, ...next };
          for (const success of listeners.values()) success(position());
        };
        localStorage.setItem(authKey, JSON.stringify(session));
        localStorage.setItem(
          "funrun.permission-onboarding.v1." + user.id,
          "done",
        );
        const now = Date.now();
        const from = new Date(now - 3 * 864e5).toISOString(),
          until = new Date(now + 4 * 864e5).toISOString();
        const robin = "d1300000-0000-4000-8000-000000000002",
          jordan = "d1300000-0000-4000-8000-000000000003";
        const territory = {
          id: "d1300000-0000-4000-8000-000000000004",
          name: "Park Loop",
          ownerName: "Avery",
          mine: true,
          state: "contested",
          areaM2: 25700,
          basisM: 800,
          targetM: 900,
          defenseM: 900,
          deadline: new Date(now + 7200e3).toISOString(),
          captureKind: "area",
          myAttempt: false,
          lastEligibleM: 700,
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [-0.15, 51.51],
                [-0.144, 51.5105],
                [-0.143, 51.507],
                [-0.151, 51.506],
                [-0.15, 51.51],
              ],
            ],
          },
        };
        const definitions = [
          ["weekly-10k", "Weekly 10K", "distance", 10000],
          ["weekend", "Weekend Warrior", "distance", 5000],
          ["monthly-50k", "Monthly 50K", "distance", 50000],
          ["century", "Century Club", "distance", 100000],
          ["consistency", "Consistency Club", "days", 5],
          ["ground-hunter", "Ground Hunter", "claimed", 1],
          ["guardian", "Guardian", "defended", 1],
        ];
        const catalog = definitions.map(([code, name, metric, target]) => ({
          code,
          name,
          metric,
          target,
          description:
            name +
            " " +
            {
              distance: "measured activity distance",
              days: "active days",
              claimed: "verified captures",
              defended: "verified defenses",
            }[metric] +
            ".",
          startsAt: code === "weekend" ? until : from,
          endsAt:
            code === "weekend"
              ? new Date(now + 6 * 864e5).toISOString()
              : until,
          joinable: code !== "weekend",
        }));
        const friend = (id, name, state) => ({
          id,
          name,
          username: name.toLowerCase(),
          state,
          bio: "Outdoor runner",
          requestedAt: from,
          requestedByMe: false,
          acceptedAt: state === "accepted" ? from : null,
        });
        const relations = [
          friend(robin, "Robin", "accepted"),
          friend(jordan, "Jordan", "incoming"),
          friend("d1300000-0000-4000-8000-000000000005", "Indigo", "outgoing"),
        ];
        const json = (value, status = 200) =>
          new Response(JSON.stringify(value), {
            status,
            headers: { "Content-Type": "application/json" },
          });
        const old = window.fetch.bind(window);
        window.fetch = async (input, init) => {
          const u = new URL(
            input instanceof Request ? input.url : String(input),
            location.href,
          );
          if (u.hostname !== hostname) return old(input, init);
          const p = u.pathname,
            name = p.split("/").at(-1);
          if (p === "/auth/v1/user") return json(user);
          if (p === "/rest/v1/profiles")
            return json([
              {
                id: user.id,
                display_name: "Avery",
                created_at: user.created_at,
              },
            ]);
          if (p === "/functions/v1/delete-account")
            return json({ state: "available" });
          if (p.startsWith("/storage/v1/object/sign/"))
            return json({
              signedURL:
                "/object/sign/funrun-avatars/" +
                user.id +
                "/qa-avatar.jpg?token=fixture",
            });
          if (name === "funrun_avatar_path")
            return json(user.id + "/qa-avatar.jpg");
          const changes = JSON.parse(
            localStorage.getItem("qa-friends") || "{}",
          );
          if (name === "funrun_social_home")
            return json({
              profile: {
                id: user.id,
                name: "Avery",
                username: "avery",
                bio: "Early miles with the crew",
                discoverable: true,
                requests: true,
              },
              friends: relations
                .filter((f) => changes[f.id] !== "removed")
                .map((f) =>
                  changes[f.id] === "accepted"
                    ? { ...f, state: "accepted" }
                    : f,
                ),
              blocked: [],
              sharedIds: [],
              feed: [
                {
                  id: "qa-feed",
                  actor: robin,
                  name: "Robin",
                  title: "Sunday tempo",
                  mode: "Run",
                  distance: 7000,
                  moving: 2400,
                  at: from,
                },
              ],
              competitive: {
                claims: 2,
                first: from,
                fifth: null,
                guardian: from,
                conqueror: null,
                largest: 25700,
              },
            });
          if (name === "funrun_game_home")
            return json({
              territories: [territory],
              challenges: [territory],
              events: [
                {
                  id: 1,
                  kind: "claimed",
                  name: "Park Loop",
                  at: from,
                  incoming: false,
                },
              ],
              stats: { count: 1, areaM2: 25700, attacks: 0, defenses: 1 },
              leaderboard: [
                {
                  rank: 1,
                  count: 3,
                  name: "Robin",
                  areaM2: 129000,
                  mine: false,
                  avatarAthlete: robin,
                },
                ...(localStorage.getItem("qa-leaders") === "one"
                  ? []
                  : [
                      {
                        rank: 2,
                        count: 2,
                        name: "Taylor",
                        areaM2: 79000,
                        mine: false,
                      },
                      {
                        rank: 3,
                        count: 1,
                        name: "Avery",
                        areaM2: 25700,
                        mine: true,
                      },
                    ]),
              ],
            });
          if (name === "funrun_territories") return json([territory]);
          if (name === "funrun_community_home")
            return json({
              serverTime: new Date().toISOString(),
              catalog,
              joined: [
                {
                  code: "consistency",
                  startsAt: from,
                  endsAt: until,
                  joinedAt: from,
                  progress: 0,
                  completedAt: null,
                },
                ...(localStorage.getItem("qa-join")
                  ? [
                      {
                        code: "weekly-10k",
                        startsAt: from,
                        endsAt: until,
                        joinedAt: from,
                        progress: 0,
                        completedAt: null,
                      },
                    ]
                  : []),
              ],
            });
          if (name === "funrun_join_community") {
            localStorage.setItem("qa-join", "true");
            return json(null);
          }
          if (name === "funrun_find_athlete")
            return json({
              profile: {
                id: robin,
                name: "Robin",
                username: "robin",
                bio: "Outdoor runner",
                discoverable: true,
                requests: true,
              },
            });
          if (name === "funrun_friend") {
            const payload = JSON.parse(init.body);
            if (payload.p_action === "accept")
              changes[payload.p_target] = "accepted";
            if (
              ["remove", "block", "decline", "cancel"].includes(
                payload.p_action,
              )
            )
              changes[payload.p_target] = "removed";
            localStorage.setItem("qa-friends", JSON.stringify(changes));
            return json({});
          }
          return json(null);
        };
      },
      { user, authKey, session, hostname: supabase.hostname },
    );
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    page.on("pageerror", (e) => console.error("App error: " + e.message));
    const heading = (text) =>
      page.getByRole("heading", { name: text, exact: true });
    const by = (name) => page.getByRole("button", { name, exact: true });
    const exact = (text) => page.getByText(text, { exact: true });
    const go = async (path) =>
      page.goto(base + path, {
        waitUntil: "domcontentloaded",
        timeout: 130000,
      });
    const shot = async (name) => {
      await page.waitForTimeout(180);
      await page.screenshot({
        path: root + "/" + name + ".png",
        animations: "disabled",
      });
      const width = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        viewport: innerWidth,
      }));
      assert.ok(width.content <= width.viewport, name + " horizontal overflow");
    };
    const waitForMap = async () => {
      await page.getByTestId("mapbox-ready").waitFor({ timeout: 10000 });
      await page.waitForTimeout(1000);
    };
    await go("/");
    await heading("This week").waitFor();
    stage = "isolated activity";
    const fixture = await page.evaluate(async (owner) => {
      const now = Date.now(),
        started = now - 150000;
      const coordinates = [
        [-0.149, 51.51],
        [-0.1482, 51.51],
        [-0.1474, 51.51],
        [-0.1474, 51.5106],
        [-0.1474, 51.5112],
        [-0.148, 51.5112],
        [-0.1487, 51.5112],
        [-0.1491, 51.5112],
        [-0.1491, 51.5106],
        [-0.149, 51.5101],
      ];
      const points = coordinates.map(([longitude, latitude], i) => ({
        latitude,
        longitude,
        timestamp: started + i * 12000,
        accuracy: 5,
        speed: 3,
        altitude: 15 + i,
        altitudeAccuracy: 3,
      }));
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open("funrun-private-activities", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("activities");
        req.onsuccess = () => resolve(req.result);
        req.onerror = reject;
      });
      const activity = {
        id: String(started),
        owner,
        mode: "Run",
        status: "saved",
        started,
        ended: started + 112000,
        name: "Park interval",
        segments: [
          {
            start: started,
            end: started + 55000,
            points: points.slice(0, 5),
            rawSamples: points.slice(0, 5),
            gaps: [],
          },
          {
            start: started + 60000,
            end: started + 112000,
            points: points.slice(5),
            rawSamples: points.slice(5),
            gaps: [],
          },
        ],
        sync: "local",
        background: false,
        gameplay: { actor: owner },
      };
      const geometry = {
        type: "Polygon",
        coordinates: [[...coordinates, coordinates[0]]],
      };
      localStorage.setItem(
        "funrun.claim.v1." + owner + "." + activity.id,
        JSON.stringify({
          status: "claimed",
          territory: {
            id: "d1300000-0000-4000-8000-000000000004",
            name: "Park Loop",
            mine: true,
            areaM2: 25700,
            geometry,
          },
        }),
      );
      await new Promise((resolve, reject) => {
        const tx = db.transaction("activities", "readwrite");
        tx.objectStore("activities").put(activity, "saved:" + activity.id);
        tx.oncomplete = resolve;
        tx.onerror = reject;
      });
      db.close();
      return activity.id;
    }, user.id);
    stage = "Story Studio";
    await go("/story-studio?id=" + fixture);
    await heading("Story Studio").waitFor();
    const studioCanvas = (name) =>
      page.getByLabel(name + " story canvas", { exact: true });
    await studioCanvas("Street Running").waitFor();
    assert.equal(
      await studioCanvas("Street Running").locator("polyline").count(),
      0,
      "route is private by default",
    );
    await shot("30-story-studio");
    for (const [i, name] of [
      "Street Running",
      "Morning Miles",
      "Editorial",
      "The Route",
      "Ground Claimed",
      "Milestone",
    ].entries()) {
      stage = "Story " + name;
      if (i > 0) await by(name).click();
      const canvas = studioCanvas(name);
      await canvas.waitFor();
      if (name === "The Route") {
        await by("Stickers").click();
        await page
          .getByRole("switch", { name: "Include exact GPS route" })
          .click();
        assert.equal(
          await canvas.locator("polyline").count(),
          2,
          "unrecorded gap stays disconnected",
        );
        await by("Templates").click();
      }
      const filename = name.toLowerCase().replaceAll(" ", "-");
      await canvas.screenshot({
        path: root + "/story-studio/" + filename + "-preview.png",
        animations: "disabled",
      });
      const ready = page.waitForEvent("download", { timeout: 15000 });
      await by("Save story PNG").click();
      const download = await ready;
      const target = root + "/story-studio/" + filename + ".png";
      await download.saveAs(target);
      const bytes = readFileSync(target);
      assert.equal(bytes.readUInt32BE(16), 1080);
      assert.equal(bytes.readUInt32BE(20), 1920);
    }
    await go("/story-studio?id=" + fixture);
    await studioCanvas("Street Running").waitFor();
    assert.equal(
      await studioCanvas("Street Running").locator("polyline").count(),
      0,
      "route consent resets on reopening",
    );
    await by("Photo").click();
    const picker = page.waitForEvent("filechooser");
    await by("Choose photo").click();
    await (await picker).setFiles("assets/branding/logo.png.jpeg");
    await studioCanvas("Street Running").locator("image").waitFor();
    await by("Filters").click();
    await by("Warm").click();
    await by("Stats").click();
    await page.getByRole("switch", { name: "Distance", exact: true }).click();
    assert.equal(
      await studioCanvas("Street Running")
        .locator("text")
        .filter({ hasText: /^0\.\d+$/ })
        .count(),
      0,
    );
    const photoDownload = page.waitForEvent("download", { timeout: 15000 });
    await by("Save story PNG").click();
    await (await photoDownload).saveAs(root + "/story-studio/with-photo.png");
    if (process.env.FUNRUN_QA_STORY_ONLY === "1") {
      console.log(
        "PASS six rendered story previews and six 1080 × 1920 browser exports, photo export, metric visibility and route consent",
      );
      return;
    }
    stage = "Home";
    await go("/");
    await heading("This week").waitFor();
    await shot("01-home");
    await by("Your profile").click();
    await heading("You").waitFor();
    await shot("14-you");
    await by("View Avery's profile photo").click();
    await page.getByLabel("Full-size profile photo").waitFor();
    await by("Close profile photo").click();
    await by("Stats").click();
    await exact("Personal records").waitFor();
    await shot("15-personal-stats");
    await by("Territories").click();
    await exact("My territories").waitFor();
    await shot("16-personal-territories");
    await go("/arena");
    await heading("Arena").waitFor();
    await exact("Weekly 10K").waitFor();
    await shot("02-arena-challenges");
    await shot("04-active-challenge");
    await by("Open Weekly 10K challenge").click();
    await by("Join challenge").waitFor();
    await shot("03-challenge-detail");
    await by("Join challenge").click();
    await page.getByLabel("Challenge progress").waitFor();
    await by("Close challenge details").click();
    await by("Open active defenses").click();
    await exact("Active challenges").waitFor();
    await shot("05-arena-territories");
    await by("Open Park Loop territory details").first().click();
    await heading("Park Loop").waitFor();
    await waitForMap();
    await shot("06-territory-detail");
    await go("/arena");
    await by("Rankings").click();
    await exact("Territory leaderboard").waitFor();
    await shot("08-rankings-podium");
    await page.evaluate(() => localStorage.setItem("qa-leaders", "one"));
    await go("/arena");
    await by("Rankings").click();
    await exact("Territory leaderboard").waitFor();
    await shot("07-single-leader");
    stage = "Crew";
    await go("/crew");
    await exact("Sunday tempo").waitFor();
    await shot("09-crew-feed");
    await by("Friends").click();
    await by("Friend options for Robin").waitFor();
    await shot("10-crew-friends");
    await by("Friend options for Robin").click();
    await by("Remove friend").click();
    await by("Confirm remove").waitFor();
    await by("Cancel").click();
    await by("Robin, @robin").or(by("Robin")).first().click();
    await heading("Robin").waitFor();
    await shot("13-athlete-profile");
    await go("/crew");
    await by("Requests").click();
    await by("Accept request").waitFor();
    await shot("11-crew-requests");
    await by("Accept request").click();
    await exact("No incoming requests").waitFor();
    stage = "Athlete search";
    await by("Add friend").first().click();
    await page.getByLabel("Exact username").fill("robin");
    await by("Search").click();
    await exact("Robin").last().waitFor();
    await shot("12-athlete-search");
    await by("Close athlete search").click();
    stage = "Achievements and Settings";
    await go("/achievements");
    await heading("Achievements").waitFor();
    await shot("17-achievements");
    await page.getByRole("button", { name: /First Steps/ }).click();
    await heading("First Steps").waitFor();
    await shot("18-achievement-details");
    await by("Close achievement").click();
    await go("/settings");
    await heading("Settings").waitFor();
    await shot("19-settings");
    await page.getByRole("button", { name: /^Appearance/ }).click();
    await heading("Appearance").waitFor();
    await shot("20-settings-appearance");
    await by("Light").click();
    const selectAppearance = (mode) =>
      by(mode).and(page.locator('[aria-selected="true"]')).waitFor();
    await selectAppearance("Light");
    await go("/settings?category=updates");
    await heading("App Updates").waitFor();
    await shot("21-app-updates-web");
    await go("/settings?category=appearance");
    await selectAppearance("Light");
    await by("System").click();
    await selectAppearance("System");
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await by("Light").click();
    await selectAppearance("Light");
    stage = "width and theme";
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 852 });
      await go("/arena");
      await heading("Arena").waitFor();
      await exact("Weekly 10K").waitFor();
      await shot("arena-light-" + width);
      await go("/settings?category=appearance");
      await by("Dark").click();
      await selectAppearance("Dark");
      await go("/settings");
      await heading("Settings").waitFor();
      await shot("settings-dark-" + width);
      await go("/settings?category=appearance");
      await by("Light").click();
      await selectAppearance("Light");
    }
    stage = "workout";
    await go("/go");
    await heading("GO").waitFor();
    await shot("22-go-run");
    await by("Walk").click();
    await shot("23-go-walk");
    await page.evaluate(() => window.qaPosition({ accuracy: 90 }));
    await by("Set up a run or walk").click();
    await by("Start Walk").waitFor();
    await page
      .getByText(/Getting GPS|stronger GPS/i)
      .first()
      .waitFor();
    await shot("24a-gps-setup");
    await page.evaluate(() => window.qaPosition({ accuracy: 6 }));
    await page
      .getByText(/GPS ready/)
      .first()
      .waitFor();
    let longitude = -0.147;
    const pulse = setInterval(() => {
      longitude += 0.000035;
      void page.evaluate(
        (longitude) => window.qaPosition({ longitude }),
        longitude,
      );
    }, 1100);
    try {
      await by("Start Walk").click();
      await by("Cancel countdown").waitFor();
      await shot("25-countdown");
      await exact("Pause").waitFor();
      const readRecording = () =>
        page.evaluate(async () => {
          const db = await new Promise((resolve, reject) => {
            const req = indexedDB.open("funrun-private-activities", 1);
            req.onsuccess = () => resolve(req.result);
            req.onerror = reject;
          });
          try {
            const active = await new Promise((resolve, reject) => {
              const req = db
                .transaction("activities")
                .objectStore("activities")
                .get("draft");
              req.onsuccess = () => resolve(req.result);
              req.onerror = reject;
            });
            return active;
          } finally {
            db.close();
          }
        });
      const assertMeasured = async (segmentCount) => {
        const deadline = Date.now() + 15000;
        while (Date.now() < deadline) {
          const draft = await readRecording();
          if (
            draft?.segments.length === segmentCount &&
            draft.segments.at(-1)?.points.length >= 4
          )
            return draft;
          await page.waitForTimeout(250);
        }
        assert.fail(
          "The recorder did not accept four measured fixes in segment " +
            segmentCount,
        );
      };
      await assertMeasured(1);
      await shot("26-active-recording");
      await by("Map").click();
      await waitForMap();
      await shot("27-recording-map");
      await by("Stats").click();
      await exact("Pause").click();
      await exact("Resume").waitFor();
      await shot("28-paused-recording");
      const paused = await readRecording();
      longitude += 0.001;
      await page.waitForTimeout(1500);
      await exact("Resume").click();
      await exact("Pause").waitFor();
      const resumed = await assertMeasured(2);
      assert.deepEqual(resumed.segments[0].points, paused.segments[0].points);
      assert.ok(
        resumed.segments[1].points[0].timestamp >= resumed.segments[1].start,
      );
      assert.equal(
        await page.getByText(/GPS or local storage interrupted/).count(),
        0,
      );
      await exact("Finish").click();
      await by("Save activity").waitFor();
      await waitForMap();
      await shot("29-completion");
      await by("Save activity").click();
      await by("Create story").waitFor();
    } finally {
      clearInterval(pulse);
    }
    console.log(
      "PASS isolated browser OTA presentation, Story Studio exports, Arena, Crew, You, Settings persistence and workout flow",
    );
  } catch (error) {
    const page = browser.contexts()[0]?.pages()[0];
    if (page)
      await page
        .screenshot({ path: root + "/walkthrough-failure.png" })
        .catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(stage + ": " + e.message);
  process.exitCode = 1;
});
