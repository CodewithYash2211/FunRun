import React from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { RouteReplay } from "../fitness/RouteReplay";
import {
  activityTrace,
  analyzeActivity,
  fastestEffort,
  replayFrame,
} from "../fitness/activity-analysis";
import {
  filterActivities,
  validHistoryRange,
} from "../fitness/activity-history";
import { loadGoals, saveGoal } from "../fitness/goal-storage";
import { goalProgress, type FitnessGoalKind } from "../fitness/goals";
import { activityFacts, periodComparison } from "../fitness/model";
import { personalBests } from "../fitness/personal-records";
import {
  finish,
  meters,
  save,
  started,
  type Activity,
  type Sample,
} from "../running/model";

jest.mock("../deletion", () => ({ wasDeletedOnDevice: () => false }));
jest.mock("../maps/RunningMap", () => () => null);
jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));

const local = (month: number, day: number, hour = 10) =>
  new Date(2026, month - 1, day, hour).getTime();
const epoch = local(12, 7);
const origin: Sample = {
  latitude: 0,
  longitude: 0,
  timestamp: epoch,
  accuracy: 4,
  altitude: null,
  altitudeAccuracy: null,
  speed: null,
};
const metersPerDegree = meters(origin, { ...origin, latitude: 1 });
const point = (
  distance: number,
  seconds: number,
  changes: Partial<Sample> = {},
): Sample => ({
  ...origin,
  latitude: distance / metersPerDegree,
  timestamp: epoch + seconds * 1000,
  ...changes,
});
const line = (distance: number, secondsPer100 = 30, offset = 0, delay = 0) =>
  Array.from({ length: Math.ceil(distance / 100) + 1 }, (_, i) => {
    const at = Math.min(distance, i * 100);
    return point(offset + at, delay + (at * secondsPer100) / 100);
  });

function recorded(lines: Sample[][], options: Partial<Activity> = {}) {
  const start = options.started ?? epoch;
  const segments = lines.map((points) => {
    const shifted = points.map((p) => ({
      ...p,
      timestamp: p.timestamp + start - epoch,
    }));
    return {
      start: shifted[0].timestamp,
      end: shifted.at(-1)!.timestamp,
      points: shifted,
      gaps: [],
    };
  });
  return save(
    finish(
      {
        ...started("Run", start, false),
        owner: "a",
        segments,
        ...options,
      },
      segments.at(-1)!.end,
    ),
    options.name ?? "Measured route",
  );
}

test("kilometer and mile splits time measured boundaries and include the final partial", () => {
  const a = recorded([line(1900)]);
  const metric = analyzeActivity(a, "km");
  expect(metric.splits).toHaveLength(2);
  expect(metric.splits[0]).toMatchObject({
    distanceM: 1000,
    complete: true,
    continuous: true,
  });
  expect(metric.splits[0].movingSeconds).toBeCloseTo(300);
  expect(metric.splits[0].pace).toBeCloseTo(300);
  expect(metric.splits[1]).toMatchObject({ complete: false });
  expect(metric.splits[1].distanceM).toBeCloseTo(900);
  expect(metric.fastestSplit).toEqual(metric.splits[0]);
  const miles = analyzeActivity(a, "mi");
  expect(miles.splits[0]).toMatchObject({
    distanceM: 1609.344,
    complete: true,
  });
  expect(miles.splits[0].movingSeconds).toBeCloseTo(482.8032);
  expect(miles.splits[1].distanceM).toBeCloseTo(290.656);
  expect(miles.splits[1].movingSeconds).toBeCloseTo(87.1968);
});

test("paused windows keep disconnected geometry and exclude paused distance and time", () => {
  const a = recorded([line(600), line(700, 30, 1700, 400)]);
  const data = analyzeActivity(a, "km");
  expect(data.trace.lines).toHaveLength(2);
  expect(data.summary.distanceM).toBeCloseTo(1300);
  expect(data.summary.movingSeconds).toBeCloseTo(390);
  expect(data.summary.elapsedSeconds).toBeCloseTo(610);
  expect(data.splits[0]).toMatchObject({ complete: true, continuous: false });
  expect(data.splits[0].movingSeconds).toBeCloseTo(300);
  expect(data.splits[1]).toMatchObject({ complete: false, continuous: true });
  expect(data.fastestSplit).toBeNull();
  expect(fastestEffort(data.trace, 1000)).toBeNull();
  const boundary = analyzeActivity(
    recorded([line(1000), line(1000, 25, 2000, 400)]),
    "km",
  );
  expect(boundary.fastestSplit?.number).toBe(2);
});

test("pace uses measured movement, produces separate chart series across gaps and detects variation", () => {
  const a = recorded([line(200), line(200, 60, 1000, 180)]);
  const data = analyzeActivity(a, "km");
  expect(data.summary.averagePace).toBeCloseTo(450);
  expect(data.paceVariation).toBeCloseTo(300);
  expect(data.paceSeries).toHaveLength(2);
  expect(data.paceSeries[0][0].movingSeconds).toBeCloseTo(30);
  expect(data.paceSeries[1][0].movingSeconds).toBeCloseTo(120);
  expect(data.paceSeries[1][0].distanceM).toBeCloseTo(300);
  const weak = analyzeActivity(
    recorded([line(1200).map((p) => ({ ...p, accuracy: 40 }))]),
    "km",
  );
  expect(weak.fastestSplit).toBeNull();
  expect(weak.summary.averagePace).toBeNull();
  expect(weak.splits[0]).toMatchObject({ pace: null, coverageComplete: false });
  expect(weak.paceSeries).toEqual([]);
});

test("short or implausible movement and stationary drift do not produce a pace", () => {
  for (const points of [
    [point(0, 0), point(0, 30)],
    [point(0, 0), point(10, 30)],
    [point(0, 0), point(100, 6)],
  ]) {
    const data = analyzeActivity(recorded([points]), "km");
    expect(data.summary.averagePace).toBeNull();
    expect(data.paceSeries).toEqual([]);
    expect(data.paceVariation).toBeNull();
  }
});

test("elevation uses reliable movement and leaves holes where readings are unreliable", () => {
  const alt = (d: number, t: number, altitude: number, altitudeAccuracy = 2) =>
    point(d, t, { altitude, altitudeAccuracy });
  const a = recorded([
    [
      alt(0, 0, 100),
      alt(20, 10, 105),
      alt(40, 20, 102),
      alt(40, 30, 125),
      alt(60, 40, 500, 50),
      alt(80, 50, 200),
      alt(100, 60, 207),
    ],
  ]);
  expect(analyzeActivity(a, "km").elevation).toMatchObject({
    gainM: 12,
    lossM: 3,
    minM: 100,
    maxM: 207,
  });
  expect(
    analyzeActivity(a, "km").elevation?.profile.map((p) => p.length),
  ).toEqual([3, 2]);
  expect(a.metrics?.gain).toBe(12);
  expect(analyzeActivity(recorded([line(100)]), "km").elevation).toBeNull();
  expect(
    analyzeActivity(recorded([[alt(0, 0, 100), alt(0, 30, 115)]]), "km")
      .elevation,
  ).toBeNull();
});

test("replay uses elapsed time, holds confirmed stops and never crosses a recorded gap", () => {
  const a = recorded([line(100), line(100, 30, 300, 100)]);
  a.segments[0].movingFrom = { [epoch + 30000]: epoch + 10000 };
  const snapshot = JSON.stringify(a);
  const trace = activityTrace(a);
  expect(replayFrame(trace, 5)).toMatchObject({
    position: { latitude: 0, longitude: 0 },
    distanceM: 0,
    movingSeconds: 0,
  });
  expect(replayFrame(trace, 20).distanceM).toBeCloseTo(50);
  expect(replayFrame(trace, 50).position).toBeUndefined();
  expect(replayFrame(trace, 50).movingSeconds).toBeCloseTo(20);
  expect(replayFrame(trace, 100).position?.latitude).toBeCloseTo(
    300 / metersPerDegree,
  );
  expect(replayFrame(trace, 999)).toMatchObject({
    elapsedSeconds: 130,
    movingSeconds: 50,
  });
  expect(replayFrame(trace, 999).distanceM).toBeCloseTo(200);
  expect(JSON.stringify(a)).toBe(snapshot);
});

test("replay controls select speed, pause, scrub and restart", () => {
  jest.useFakeTimers();
  try {
    const trace = activityTrace(recorded([line(200), line(100, 30, 500, 100)]));
    const view = render(<RouteReplay trace={trace} units="km" />);
    const elapsed = () =>
      view.getByLabelText("Replay timeline").props.accessibilityValue.now;
    fireEvent.press(view.getByText("5×"));
    fireEvent.press(view.getByText("Play replay"));
    act(() => jest.advanceTimersByTime(1000));
    expect(elapsed()).toBe(5);
    fireEvent.press(view.getByText("Pause replay"));
    act(() => jest.advanceTimersByTime(1000));
    expect(elapsed()).toBe(5);
    fireEvent.press(view.getByText("+5 s"));
    expect(elapsed()).toBe(10);
    const timeline = view.getByLabelText("Replay timeline");
    fireEvent(timeline, "layout", { nativeEvent: { layout: { width: 130 } } });
    fireEvent(timeline, "responderGrant", { nativeEvent: { locationX: 80 } });
    expect(elapsed()).toBe(80);
    expect(
      view.getByText("Waiting for the next recorded position"),
    ).toBeTruthy();
    fireEvent.press(view.getByText("Restart"));
    expect(elapsed()).toBe(0);
  } finally {
    jest.useRealTimers();
  }
});

test("explicit signal gaps and old gaps are separate lines in replay", () => {
  const a = recorded([
    [point(0, 0), point(100, 20), point(900, 80), point(1000, 100)],
  ]);
  a.segments[0].gaps = [epoch + 80_000];
  for (const saved of [
    a,
    { ...a, segments: [{ ...a.segments[0], gaps: undefined }] },
  ]) {
    const trace = activityTrace(saved);
    expect(trace.lines.map((part) => part.length)).toEqual([2, 2]);
    expect(replayFrame(trace, 50).position).toBeUndefined();
    expect(replayFrame(trace, 100).distanceM).toBeCloseTo(200);
  }
});

test("rolling personal bests distinguish run and walk, keep restored evidence and require full distance", () => {
  const run = recorded([line(10_000, 30)], { restored: true });
  const walk = recorded([line(3000, 60)], {
    mode: "Walk",
    started: local(12, 8),
  });
  const facts = activityFacts(
    [run, walk, recorded([line(12_000)], { owner: "b" })],
    "a",
  );
  const best = personalBests(facts);
  expect(best.longestRunM).toBeCloseTo(10_000);
  expect(best.longestWalkM).toBeCloseTo(3000);
  expect(best.longestElapsedSeconds).toBe(3000);
  expect(best.bestWeekM).toBeCloseTo(13_000);
  expect(best.bestMonthM).toBeCloseTo(13_000);
  expect(best.times["1 km"].Walk).toBeCloseTo(600);
  expect(best.times["1 mile"].Walk).toBeCloseTo(965.6064);
  expect(best.times["5 km"].Run).toBeCloseTo(1500);
  expect(best.times["10 km"].Run).toBeCloseTo(3000);
  expect(best.times["5 km"].Walk).toBeNull();
  const uneven = recorded([[point(0, 0), point(900, 270), point(1500, 390)]]);
  expect(fastestEffort(activityTrace(uneven), 1000)).toBeCloseTo(240);
});

test("local calendar comparisons use a complete previous period, isolate accounts and handle a zero baseline", () => {
  const a = (start: number, mode: Activity["mode"] = "Run") =>
    recorded([line(500)], { started: start, mode });
  const facts = activityFacts(
    [
      a(local(11, 30)),
      a(local(12, 1)),
      a(local(12, 7)),
      a(local(12, 7, 19), "Walk"),
      a(local(12, 9), "Walk"),
      a(local(12, 9, 23)),
      { ...a(local(12, 7)), owner: "b" },
    ],
    "a",
  );
  const now = local(12, 9, 12);
  const week = periodComparison(facts, "Week", now);
  expect(week.current).toMatchObject({
    start: local(12, 7, 0),
    count: 3,
    activeDays: 2,
    moving: 450,
    run: { count: 1 },
    walk: { count: 2 },
  });
  expect(week.current.distance).toBeCloseTo(1500);
  expect(week.previous).toMatchObject({ count: 2, activeDays: 2, moving: 300 });
  expect(week.changes.every(({ percent }) => percent === null)).toBe(true);
  expect(week.elapsed).toMatchObject({
    through: local(12, 2, 12),
    previous: { count: 2 },
  });
  expect(
    week.elapsed?.changes.find(({ metric }) => metric === "distance")?.percent,
  ).toBeCloseTo(50);
  const month = periodComparison(facts, "Month", now);
  expect(month.current).toMatchObject({
    start: local(12, 1, 0),
    count: 4,
    activeDays: 3,
  });
  expect(month.previous).toMatchObject({
    start: local(11, 1, 0),
    count: 1,
    activeDays: 1,
  });
  const empty = periodComparison([], "Month", now);
  expect(
    empty.elapsed?.changes.every(
      ({ difference, percent }) => difference === 0 && percent === null,
    ),
  ).toBe(true);
});

test("matched comparisons ignore later previous-period activity and handle a shorter month", () => {
  const a = (date: number) => recorded([line(500)], { started: date });
  const facts = activityFacts(
    [a(local(2, 1)), a(local(2, 6, 12)), a(local(2, 6, 13)), a(local(3, 6))],
    "a",
  );
  const matched = periodComparison(facts, "Month", local(3, 6, 12));
  expect(matched.previous.count).toBe(3);
  expect(matched.elapsed?.through).toBe(local(2, 6, 12));
  expect(matched.elapsed?.previous.count).toBe(2);
  expect(
    matched.elapsed?.changes.find(({ metric }) => metric === "count")?.percent,
  ).toBe(-50);
  const longer = periodComparison(facts, "Month", local(3, 30, 12));
  expect(longer.previous.count).toBe(3);
  expect(longer.elapsed).toBeNull();
});

test("goal progress has five local targets and only includes measured saved activity", () => {
  const facts = activityFacts(
    [
      recorded([line(500)], { started: local(12, 1) }),
      recorded([line(500)], { started: local(12, 7) }),
      recorded([line(500)], { started: local(12, 7, 19), mode: "Walk" }),
      recorded([line(0)], { started: local(12, 8) }),
      recorded([line(3000)], { started: local(12, 8), owner: "b" }),
    ],
    "a",
  );
  const expected: Record<FitnessGoalKind, number> = {
    weeklyDistance: 1000,
    monthlyDistance: 1500,
    weeklyActivities: 2,
    weeklyDays: 1,
    weeklyMoving: 300,
  };
  for (const kind of Object.keys(expected) as FitnessGoalKind[]) {
    const goal = { kind, target: expected[kind] * 2, enabled: true };
    const value = goalProgress(goal, facts, local(12, 9));
    expect(value.value).toBeCloseTo(expected[kind]);
    expect(value.fraction).toBeCloseTo(0.5);
    expect(
      goalProgress({ ...goal, enabled: false }, facts, local(12, 9)).fraction,
    ).toBe(0);
  }
});

test("local goal settings persist independently for guest and signed-in accounts", async () => {
  const guest = {
    kind: "weeklyDistance",
    target: 3000,
    enabled: true,
  } as const;
  const a = { ...guest, target: 5000, enabled: false };
  await saveGoal(null, guest);
  await saveGoal("a", a);
  expect(await loadGoals(null)).toEqual([guest]);
  expect(await loadGoals("a")).toEqual([a]);
  expect(await loadGoals("b")).toEqual([]);
  await expect(
    saveGoal("a", { kind: "weeklyDays", target: 8, enabled: true }),
  ).rejects.toThrow("valid");
});

test("history filters use inclusive local dates, Run and Walk, name and all four orders", () => {
  const run = recorded([line(500)], {
    started: local(12, 5),
    name: "River Run",
  });
  const walk = recorded([line(400, 90)], {
    started: local(12, 6),
    mode: "Walk",
  });
  const newest = recorded([line(600)], { started: local(12, 7) });
  const facts = activityFacts(
    [run, walk, newest, { ...newest, owner: "b" }, { ...run, owner: null }],
    "a",
  );
  expect(
    filterActivities(facts, { mode: "Run", sort: "Newest" }).map(
      ({ a }) => a.id,
    ),
  ).toEqual([newest.id, run.id]);
  expect(filterActivities(facts, { mode: "All", sort: "Oldest" })[0].a.id).toBe(
    run.id,
  );
  expect(
    filterActivities(facts, { mode: "All", sort: "Distance" })[0].a.id,
  ).toBe(newest.id);
  expect(
    filterActivities(facts, {
      mode: "Walk",
      sort: "Duration",
      from: "2026-12-06",
      through: "2026-12-06",
    })[0].a.id,
  ).toBe(walk.id);
  expect(
    filterActivities(facts, { mode: "All", sort: "Duration" })[0].a.id,
  ).toBe(walk.id);
  expect(
    filterActivities(facts, { mode: "All", query: "RiVeR", sort: "Newest" })[0]
      .a.id,
  ).toBe(run.id);
  expect(validHistoryRange("2026-02-29")).toBe(false);
  expect(validHistoryRange("2026-12-10", "2026-12-07")).toBe(false);
  expect(activityFacts([{ ...run, owner: null }], null)).toHaveLength(1);
});
