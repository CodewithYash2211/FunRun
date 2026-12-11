import {
  addSamples,
  clock,
  finish,
  meters,
  pause,
  readyFix,
  recordingSignal,
  resume,
  started,
  statistics,
  type Sample,
} from "../running/model";
const point = (
  latitude: number,
  timestamp: number,
  options: Partial<Sample> = {},
): Sample => ({
  latitude,
  longitude: 73,
  timestamp,
  accuracy: 4,
  altitude: null,
  altitudeAccuracy: null,
  speed: null,
  ...options,
});
test("starts a free run with no territory or goal", () => {
  const a = started("Run", 1000, false);
  expect(a.status).toBe("recording");
  expect(a.goal).toBeUndefined();
  expect(a.sync).toBe("local");
});

test("keeps measured points while splitting at the antimeridian", () => {
  const fixes = [
    point(0, 1000, { longitude: 179.9999 }),
    point(0, 5000, { longitude: -179.99999 }),
    point(0, 9000, { longitude: -179.9999 }),
  ];
  const activity = addSamples(started("Walk", 1000, false), fixes);
  expect(activity.segments[0].rawSamples).toEqual(fixes);
  const result = statistics(activity, 9000);
  expect(result.lines).toEqual([[fixes[0]], fixes.slice(1)]);
  expect(result.distance).toBeCloseTo(meters(fixes[1], fixes[2]));
});
test("optional goal remains separate from distance and save status", () => {
  const a = started("Walk", 1000, true, { unit: "min", value: 10 });
  expect(finish(a, 3000)).toMatchObject({
    status: "finishing",
    goal: { unit: "min", value: 10 },
  });
});
test("measures distance, moving seconds and pace from real geometry", () => {
  const p = point(19, 1000),
    q = point(19.0001, 5000);
  const r = statistics(addSamples(started("Run", 1000, false), [p, q]), 6000);
  expect(meters(p, q)).toBeCloseTo(11.119, 2);
  expect(r.distance).toBeCloseTo(11.119, 2);
  expect(r.moving).toBe(4);
  expect(r.elapsed).toBe(5);
  expect(r.pace).toBeCloseTo(359.73, 1);
});
test("pause ignores samples and resume starts a disconnected segment", () => {
  const s = addSamples(started("Run", 1000, false), [
    point(19, 1000),
    point(19.0001, 5000),
  ]);
  const p = pause(s, 6000);
  expect(addSamples(p, [point(19.2, 7000)])).toBe(p);
  const r = statistics(
    addSamples(resume(p, 9000), [
      point(19.3, 8000),
      point(19.4, 9000),
      point(19.4001, 13000),
    ]),
  );
  expect(r.lines.map((l) => l.length)).toEqual([2, 2]);
  expect(r.distance).toBeCloseTo(22.239, 2);
  expect(r.moving).toBe(8);
});
test("preserves valid raw fixes while excluding jitter, jumps and weak or mocked samples from the route", () => {
  const p = point(19, 5000);
  const s = addSamples(started("Walk", 1000, false), [p]);
  const r = addSamples(s, [
    point(19.000005, 7000),
    point(19.0001, 5000),
    point(19.0001, 4000),
    point(21, 9000),
    point(92, 11000),
    point(19.0001, 13000, { accuracy: 90 }),
    point(19.0001, 15000, { mocked: true }),
  ]);
  expect(r.segments[0].points).toEqual([point(19.0001, 4000), p]);
  expect(r.segments[0].rawSamples?.map((fix) => fix.timestamp)).toEqual([
    4000, 5000, 7000, 9000, 13000, 15000,
  ]);
});
test("readiness requires a fresh, non-mocked and accurate fix", () => {
  expect(readyFix(point(19, 4_000, { accuracy: 20 }), 9_000)).toBe(true);
  expect(readyFix(point(19, 4_000), 9_001)).toBe(false);
  expect(readyFix(point(19, 9_001), 9_000)).toBe(false);
  expect(readyFix(point(19, 4_000, { accuracy: 21 }), 9_000)).toBe(false);
  expect(readyFix(point(19, 4_000, { mocked: true }), 9_000)).toBe(false);
});
test("retains slow corners and the measured open finish across reordered batches", () => {
  const fixes = [
    point(19, 1000),
    point(19.00004, 4000),
    point(19.00004, 7000, { longitude: 73.00004 }),
    point(19, 10000, { longitude: 73.00004 }),
    point(19, 13000, { longitude: 73.00001 }),
  ].map((p) => ({ ...p, accuracy: 12 }));
  const initial = started("Walk", 1000, true);
  const foreground = fixes.reduce((a, fix) => addSamples(a, [fix]), initial);
  const background = addSamples(
    addSamples(initial, fixes.slice(2)),
    fixes.slice(0, 2),
  );
  expect(statistics(background).lines).toEqual([fixes]);
  expect(statistics(background).distance).toBe(statistics(foreground).distance);
  expect(statistics(background).distance).toBeLessThan(18);
});
test("late fixes are assigned by their measured timestamp and paused movement is excluded", () => {
  const first = point(19, 1000);
  const beforePause = point(19.0001, 4000);
  const duringPause = point(19.01, 6500);
  const afterResume = point(19.02, 9000);
  const a = resume(
    pause(addSamples(started("Walk", 1000, true), [first]), 5000),
    8000,
  );
  const result = addSamples(a, [afterResume, duringPause, beforePause]);
  expect(statistics(result).lines).toEqual([
    [first, beforePause],
    [afterResume],
  ]);
  expect(result.segments.flatMap((s) => s.rawSamples)).not.toContain(
    duringPause,
  );
  expect(statistics(result).distance).toBeCloseTo(meters(first, beforePause));
});
test("finishing retains the measured endpoint and excludes in-flight fixes after the cutoff", () => {
  const initial = point(19, 1000);
  const final = point(19.0001, 4000);
  const after = point(19.0002, 5000);
  const done = finish(
    addSamples(started("Walk", 1000, true), [initial, final, after]),
    4500,
  );
  expect(done.segments[0].rawSamples).toEqual([initial, final]);
  expect(statistics(done).lines).toEqual([[initial, final]]);
  expect(statistics(done).distance).toBeCloseTo(meters(initial, final));
});
test("steady stationary fixes keep signal continuity without drawing jitter", () => {
  const initial = point(19, 1000);
  const idle = Array.from({ length: 12 }, (_, i) =>
    point(19.000002, 4000 + i * 3000),
  );
  const moved = point(19.00004, 40000);
  const result = statistics(
    addSamples(started("Walk", 1000, false), [initial, ...idle, moved]),
  );
  expect(result.lines).toEqual([[initial, moved]]);
  expect(result.moving).toBe(3);
});

test("a low-confidence out-and-back spike adds neither distance nor route points", () => {
  const fixes = [point(19, 1000), point(19.00005, 2000), point(19, 3000)].map(
    (fix) => ({ ...fix, accuracy: 14 }),
  );
  const a = addSamples(started("Walk", 1000, false), fixes);
  expect(a.segments[0].rawSamples).toEqual(fixes);
  expect(statistics(a).distance).toBe(0);
});

test("a usable duplicate replaces a weak fix at the same measured time", () => {
  const first = point(19, 1000);
  const accurate = point(19.0001, 5000);
  const weak = { ...accurate, accuracy: 90 };
  const a = addSamples(started("Walk", 1000, true), [first, weak]);
  const withDuplicate = addSamples(a, [accurate, accurate]);
  expect(withDuplicate.segments[0].rawSamples).toEqual([first, accurate]);
  expect(statistics(withDuplicate).distance).toBeCloseTo(
    meters(first, accurate),
  );
});

test("signal quality distinguishes acquisition, weak fixes, loss and recovery", () => {
  const active = started("Walk", 1000, true);
  expect(recordingSignal(active.segments[0], 1000)).toBe("acquiring");
  const weak = addSamples(active, [point(19, 2000, { accuracy: 45 })]);
  expect(recordingSignal(weak.segments[0], 2001)).toBe("weak");
  expect(recordingSignal(weak.segments[0], 12_001)).toBe("lost");
  const resumed = addSamples(weak, [point(19.01, 13_000)]);
  expect(recordingSignal(resumed.segments[0], 13_001)).toBe("good");
  expect(recordingSignal(resumed.segments[0], 13_001, false)).toBe(
    "unavailable",
  );
});
test("long gaps do not create a straight-line bridge or fabricate pace", () => {
  const a = addSamples(started("Run", 1000, false), [
    point(19, 1000),
    point(19.00005, 6000, { accuracy: 90 }),
    point(19.0001, 12000),
  ]);
  const s = statistics(a);
  expect(s.lines).toHaveLength(2);
  expect(s.distance).toBe(0);
  expect(s.pace).toBeNull();
  expect(s.gain).toBeNull();
});
test("finishing a short run closes the recording without an eligibility check", () => {
  const a = addSamples(started("Run", 1000, false), [
    point(19, 1000),
    point(19.0001, 5000),
  ]);
  const done = finish(a, 8000);
  expect(done.segments[0].end).toBe(8000);
  expect(statistics(done).distance).toBeLessThan(500);
  expect(addSamples(done, [point(19.0002, 9000)])).toBe(done);
});
test("interpolates kilometer splits without fabricating altitude", () => {
  const points = Array.from({ length: 101 }, (_, i) =>
    point(19 + i * 0.0001, 1000 + i * 4000),
  );
  const s = statistics(addSamples(started("Run", 1000, false), points));
  expect(s.distance).toBeGreaterThan(1000);
  expect(s.splits).toHaveLength(1);
  expect(s.splits[0]).toBeCloseTo(359.73, 1);
  expect(s.gain).toBeNull();
});

test("unavailable activity time is safe ASCII", () => {
  for (const value of [null, NaN, Infinity, -1])
    expect(clock(value)).toBe("--");
  expect(clock(63)).toBe("1:03");
});
