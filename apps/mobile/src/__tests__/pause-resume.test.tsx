import React from "react";
import { render } from "@testing-library/react-native";
import { Polyline } from "react-native-svg";
import * as Location from "expo-location";
import * as Tasks from "expo-task-manager";
import {
  addSamples,
  finish,
  meters,
  pause,
  resume,
  started,
  statistics,
  type Activity,
  type Sample,
} from "../running/model";
import { StoryCanvas } from "../running/StoryCanvas";
import { newStoryOptions } from "../running/story-layout";
import { activityRouteGeometry } from "../maps/running-map-types";
import { collect, running, stop } from "../running/gps.native";
import { change } from "../running/storage";
import { insidePreview } from "../conquest/geometry";
import { submission } from "../conquest/submission";

jest.mock("expo-location", () => ({
  Accuracy: { BestForNavigation: 6 },
  ActivityType: { Fitness: 3 },
  hasStartedLocationUpdatesAsync: jest.fn(),
  startLocationUpdatesAsync: jest.fn(),
  stopLocationUpdatesAsync: jest.fn(),
}));
jest.mock("expo-task-manager", () => ({ defineTask: jest.fn() }));
jest.mock("../running/storage", () => ({ change: jest.fn() }));

const fix = (
  offset: number,
  seconds: number,
  quality: Partial<Sample> = {},
): Sample => ({
  latitude: 19 + offset * 0.00001,
  longitude: 73,
  timestamp: seconds * 1000,
  accuracy: 6,
  speed: null,
  altitude: null,
  altitudeAccuracy: null,
  ...quality,
});

test("a stationary pause retains both measured lines at the same location, without counting paused time", () => {
  const before = [fix(0, 1), fix(5, 5), fix(10, 9)];
  const after = [fix(10, 30), fix(15, 34), fix(20, 38)];
  const recording = addSamples(
    started("Walk", 1000, false),
    before.slice(0, 2),
  );
  const paused = addSamples(pause(recording, 10_000), [fix(10, 20), before[2]]);
  const completed = finish(addSamples(resume(paused, 29_000), after), 39_000);
  expect(completed.segments.map((s) => s.rawSamples)).toEqual([before, after]);
  const result = statistics(completed);
  expect(result.lines).toEqual([before, after]);
  expect(result.distance).toBeCloseTo(meters(before[0], after[2]));
  expect(result.moving).toBe(16);
});

test("reordered fixes across several pauses retain only their recorded windows and never bridge territory", () => {
  const first = [fix(0, 1), fix(4, 4)];
  const second = [fix(100, 11), fix(106, 15)];
  const third = [fix(200, 31), fix(205, 35)];
  const pausedOnly = [fix(50, 8), fix(130, 22)];
  const weak = fix(90, 10, { accuracy: 60 });
  const mocked = fix(140, 13, { mocked: true });
  let a = started("Walk", 1000, true);
  a = resume(pause(a, 5000), 10_000);
  a = resume(pause(a, 17_000), 30_000);
  a = addSamples(a, [
    third[1],
    ...pausedOnly,
    second[1],
    mocked,
    weak,
    ...first,
    second[0],
    third[0],
  ]);
  a = finish(a, 36_000);
  const result = statistics(a);
  expect(result.lines).toEqual([first, second, third]);
  expect(result.moving).toBe(11);
  expect(result.distance).toBeCloseTo(
    [first, second, third].reduce((total, [p, q]) => total + meters(p, q), 0),
  );
  expect(a.segments[1].rawSamples).toEqual([
    weak,
    second[0],
    mocked,
    second[1],
  ]);
  const evidence = submission(a).p_evidence;
  expect(evidence.map(({ start, end }) => [start, end])).toEqual([
    [1000, 5000],
    [10000, 17000],
    [30000, 36000],
  ]);
  const timestamps = evidence.flatMap((s) => s.fixes.map(([time]) => time));
  for (const point of pausedOnly)
    expect(timestamps).not.toContain(point.timestamp);
  expect(
    insidePreview(result.lines, {
      type: "Polygon",
      coordinates: [
        [
          [72.99, 19.0003],
          [73.01, 19.0003],
          [73.01, 19.0007],
          [72.99, 19.0007],
          [72.99, 19.0003],
        ],
      ],
    }),
  ).toBe(0);
});

test("the detail map and exported StoryCard preserve each measured line and keep the route private by default", () => {
  const p = [fix(0, 1), fix(5, 5)];
  const q = [fix(80, 25), fix(85, 29)];
  const a = finish(
    addSamples(
      resume(pause(addSamples(started("Run", 1000, false), p), 6000), 24_000),
      q,
    ),
    30_000,
  );
  const result = statistics(a);
  expect(activityRouteGeometry(result.lines)).toEqual({
    type: "MultiLineString",
    coordinates: [p, q].map((line) =>
      line.map((sample) => [sample.longitude, sample.latitude]),
    ),
  });
  const options = newStoryOptions();
  const props = {
    template: "Clean Overlay" as const,
    mode: "Run" as const,
    result,
    started: a.started,
    units: "km" as const,
  };
  const view = render(<StoryCanvas {...props} options={options} />);
  expect(view.UNSAFE_queryAllByType(Polyline)).toHaveLength(0);
  view.rerender(
    <StoryCanvas
      {...props}
      options={{ ...options, show: { ...options.show, route: true } }}
    />,
  );
  const strokes = view
    .UNSAFE_getAllByType(Polyline)
    .map((line) => String(line.props.points).split(" "));
  expect(strokes.map((points) => points.length)).toEqual([2, 2]);
  expect(strokes[0][1]).not.toBe(strokes[1][0]);
  view.rerender(<StoryCanvas {...props} options={newStoryOptions()} />);
  expect(view.UNSAFE_queryAllByType(Polyline)).toHaveLength(0);
});

test("the Android screen-off collector assigns delayed batches by measured window across pause and resume", async () => {
  let stored: Activity | null = started("Walk", 1000, true);
  jest
    .mocked(change)
    .mockImplementation(async (update) => (stored = update(stored)));
  jest.mocked(Location.hasStartedLocationUpdatesAsync).mockResolvedValue(true);
  const execute = jest.mocked(Tasks.defineTask).mock.calls[0][1] as (body: {
    data: { locations: Location.LocationObject[] };
    error: null;
  }) => Promise<void>;
  const batch = (...samples: Sample[]) =>
    execute({
      error: null,
      data: {
        locations: samples.map((p) => ({
          timestamp: p.timestamp,
          mocked: p.mocked,
          coords: { ...p, heading: null },
        })),
      },
    });
  const before = [fix(0, 1), fix(6, 5)];
  const after = [fix(90, 16), fix(95, 20)];
  await collect(stored.id, true, jest.fn());
  await batch(before[0]);
  await change((a) => a && pause(a, 6000));
  await batch(fix(45, 10));
  expect(await running(true)).toBe(true);
  await change((a) => a && resume(a, 15_000));
  await batch(after[0], fix(80, 14), before[1]);
  await batch(after[1]);
  expect(
    statistics(stored!).lines.map((line) => line.map((p) => p.timestamp)),
  ).toEqual([before, after].map((line) => line.map((p) => p.timestamp)));
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledTimes(1);
  expect(Location.stopLocationUpdatesAsync).not.toHaveBeenCalled();
  await stop();
  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledTimes(1);
});
