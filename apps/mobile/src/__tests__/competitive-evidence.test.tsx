import fixtures from "../../../../database/test/gps-motion-fixtures.json";
import { competitiveMotion } from "../running/competitive-evidence";
import { eligibleActivities } from "../community/model";
import {
  addSamples,
  finish,
  save,
  started,
  statistics,
  type Sample,
} from "../running/model";

const begin = 1_800_000_000_000;
function recorded(fixture: (typeof fixtures)[number]) {
  let timestamp = begin,
    longitude = 73;
  const point = (): Sample => ({
    timestamp,
    latitude: 0,
    longitude,
    accuracy: fixture.accuracy,
    speed: null,
    altitude: null,
    altitudeAccuracy: null,
    mocked:
      fixture.mockedAt !== undefined &&
      timestamp === begin + fixture.mockedAt * 1000,
  });
  const points = [point()];
  for (const [seconds, speed] of fixture.legs) {
    for (let step = 0; step < seconds; step++) {
      timestamp += 1000;
      longitude += speed / 111320;
      points.push(point());
    }
  }
  return save(
    finish(
      addSamples({ ...started("Run", begin, true), owner: "athlete" }, points),
      timestamp,
    ),
    "Fixture",
  );
}

test.each(fixtures)(
  "$name has expected GPS evidence classification",
  (fixture) => {
    const activity = recorded(fixture);
    const motion = competitiveMotion(activity.segments);
    const usablePoints = activity.segments.reduce(
      (sum, s) => sum + s.points.length,
      0,
    );
    const measured = statistics(activity).distance;
    const result =
      motion === "valid" && (usablePoints < 3 || measured < 10)
        ? "insufficient"
        : motion;
    expect(result).toBe(fixture.expected);
    expect(activity.status).toBe("saved");
  },
);

test("suspicious activity is kept in personal history without local challenge progress", () => {
  const a = recorded(
    fixtures.find(({ name }) => name === "Sustained fast cycling")!,
  );
  const m = statistics(a);
  expect(a.status).toBe("saved");
  expect(m.distance).toBeGreaterThan(100);
  expect(eligibleActivities([{ a, m }], "athlete", a.ended!)).toEqual([]);
});

test("opted-in activities wait for a decision and an eligible no-area decision counts personally", () => {
  const a = { ...recorded(fixtures[1]), gameplay: { actor: "athlete" } };
  const row = { a, m: statistics(a) };
  expect(eligibleActivities([row], "athlete", a.ended!)).toEqual([]);
  expect(
    eligibleActivities([row], "athlete", a.ended!, () => ({
      status: "rejected",
      reason: "Weak evidence",
    })),
  ).toEqual([]);
  expect(
    eligibleActivities([row], "athlete", a.ended!, () => ({
      status: "no_area",
      reason: "Rival territory",
    })),
  ).toHaveLength(1);
});

test("non-monotonic fix times invalidate evidence even when the coordinates are plausible", () => {
  const a = recorded(fixtures[2]);
  const [s] = a.segments;
  const [first, second, ...rest] = s.rawSamples!;
  expect(
    competitiveMotion([{ ...s, rawSamples: [second, first, ...rest] }]),
  ).toBe("invalid");
});
