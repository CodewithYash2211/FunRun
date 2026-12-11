import { elevationTracker } from "./elevation";
import type { Participation } from "../conquest/submission";

export type Mode = "Run" | "Walk";
export type Goal = { unit: "km" | "min"; value: number };
export interface Sample {
  latitude: number;
  longitude: number;
  timestamp: number;
  accuracy: number | null;
  altitude: number | null;
  altitudeAccuracy: number | null;
  speed: number | null;
  mocked?: boolean;
}
export interface Segment {
  start: number;
  end?: number;
  points: Sample[];
  rawSamples?: Sample[];
  gaps?: number[];
  movingFrom?: Record<number, number>;
}
export interface Activity {
  id: string;
  mode: Mode;
  goal?: Goal;
  started: number;
  ended?: number;
  status: "recording" | "paused" | "finishing" | "saved";
  segments: Segment[];
  name?: string;
  notes?: string;
  background: boolean;
  sync: "local";
  owner?: string | null;
  restored?: true;
  gameplay?: Participation;
  metrics?: Omit<ReturnType<typeof statistics>, "lines">;
}
export const started = (
  mode: Mode,
  now: number,
  background: boolean,
  goal?: Goal,
): Activity => ({
  id: String(now),
  mode,
  started: now,
  segments: [{ start: now, points: [], rawSamples: [], gaps: [] }],
  status: "recording",
  background,
  goal,
  sync: "local",
});
export function pause(a: Activity, now: number): Activity {
  if (a.status !== "recording") return a;
  return {
    ...a,
    status: "paused",
    segments: a.segments.map((s, i) =>
      i === a.segments.length - 1
        ? s.rawSamples
          ? selectPoints(
              { ...s, end: now },
              s.rawSamples.filter((p) => p.timestamp <= now),
            )
          : {
              ...s,
              end: now,
              points: s.points.filter((p) => p.timestamp <= now),
            }
        : s,
    ),
  };
}
export const resume = (a: Activity, now: number): Activity =>
  a.status === "paused"
    ? {
        ...a,
        status: "recording",
        segments: [
          ...a.segments,
          {
            start: Math.max(now, (a.segments.at(-1)?.end ?? now - 1) + 1),
            points: [],
            rawSamples: [],
            gaps: [],
          },
        ],
      }
    : a;
export const finish = (a: Activity, now: number): Activity => ({
  ...pause(a, now),
  status: "finishing",
  ended: now,
});
export function meters(a: Sample, b: Sample) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export const readinessAccuracy = 20;
export const readinessAge = 5_000;
const gapInterval = 10_000;

function hasCoordinates(p: Sample) {
  return (
    [p.latitude, p.longitude, p.timestamp].every(Number.isFinite) &&
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180
  );
}

function usable(p: Sample, limit: number): p is Sample & { accuracy: number } {
  return (
    hasCoordinates(p) &&
    !p.mocked &&
    p.accuracy !== null &&
    Number.isFinite(p.accuracy) &&
    p.accuracy >= 0 &&
    p.accuracy <= limit
  );
}

export function readyFix(p: Sample | undefined, now = Date.now()): p is Sample {
  return (
    !!p &&
    usable(p, readinessAccuracy) &&
    p.timestamp <= now &&
    now - p.timestamp <= readinessAge
  );
}

export function recordingSignal(
  segment: Segment | undefined,
  now: number,
  available = true,
) {
  if (!available) return "unavailable";
  const last = (segment?.rawSamples ?? segment?.points)?.at(-1);
  if (!last) return "acquiring";
  if (now - last.timestamp > gapInterval) return "lost";
  return readyFix(last, now) ? "good" : "weak";
}

function selectPoints(segment: Segment, rawSamples: Sample[]): Segment {
  const points: Sample[] = [];
  const gaps: number[] = [];
  const movingFrom: Record<number, number> = {};
  let signal: Sample | undefined;
  let lastNearAnchor: number | undefined;
  for (const [i, p] of rawSamples.entries()) {
    if (!usable(p, 30)) continue;
    const previous = points.at(-1);
    if (
      previous &&
      signal &&
      p.timestamp - signal.timestamp <= gapInterval &&
      Math.abs(p.longitude - previous.longitude) <= 180
    ) {
      const d = meters(previous, p);
      const seconds = (p.timestamp - signal.timestamp) / 1000;
      if (d > Math.max(5, 12 * seconds)) continue;
      signal = p;
      // Keep slow turns while damping stationary jitter in noisier fixes.
      const deadband = Math.max(
        2,
        Math.min(5, Math.max(p.accuracy, previous.accuracy ?? 0) / 4),
      );
      const next = rawSamples[i + 1];
      if (
        d < deadband ||
        (d <= Math.min(12, p.accuracy / 2) &&
          next &&
          usable(next, 30) &&
          next.timestamp - p.timestamp <= 4000 &&
          meters(previous, next) < deadband)
      ) {
        if (d < deadband && d <= 1) lastNearAnchor = p.timestamp;
        continue;
      }
      if (
        lastNearAnchor !== undefined &&
        lastNearAnchor - previous.timestamp >= gapInterval
      )
        movingFrom[p.timestamp] = lastNearAnchor;
    } else if (previous) {
      gaps.push(p.timestamp);
    }
    signal = p;
    lastNearAnchor = undefined;
    points.push(p);
  }
  return { ...segment, points, rawSamples, gaps, movingFrom };
}

export function addSamples(a: Activity, batch: Sample[]): Activity {
  if (a.status !== "recording" && a.status !== "paused") return a;
  const fixes = batch.filter(hasCoordinates);
  let changed = false;
  const segments = a.segments.map((segment) => {
    const samples = fixes.filter(
      (p) =>
        p.timestamp >= segment.start &&
        (segment.end === undefined || p.timestamp <= segment.end),
    );
    if (!samples.length) return segment;
    const raw = new Map(
      (segment.rawSamples ?? segment.points).map((p) => [p.timestamp, p]),
    );
    let updated = false;
    for (const p of samples) {
      const old = raw.get(p.timestamp);
      if (
        !old ||
        (!old.mocked && (p.mocked || (!usable(old, 30) && usable(p, 30))))
      ) {
        raw.set(p.timestamp, p);
        updated = true;
      }
    }
    if (!updated) return segment;
    changed = true;
    return selectPoints(
      segment,
      [...raw.values()].sort((x, y) => x.timestamp - y.timestamp),
    );
  });
  return changed ? { ...a, segments } : a;
}
export type RouteStep = {
  sample: Sample;
  previous?: Sample;
  reliable: boolean;
  movingFrom: number;
  movingSeconds: number;
  distanceM: number;
};

// The saved route and every analytics consumer use these same measured edges.
export function* measuredRoute(a: Activity): IterableIterator<RouteStep> {
  for (const segment of a.segments) {
    const gaps = segment.gaps && new Set(segment.gaps);
    let last: Sample | undefined;
    for (const p of segment.points) {
      const seconds = last ? (p.timestamp - last.timestamp) / 1000 : 0;
      if (
        !last ||
        seconds <= 0 ||
        Math.abs(p.longitude - last.longitude) > 180 ||
        (gaps ? gaps.has(p.timestamp) : seconds > 30)
      ) {
        yield {
          sample: p,
          reliable: false,
          distanceM: 0,
          movingSeconds: 0,
          movingFrom: p.timestamp,
        };
      } else {
        const distanceM = meters(last, p);
        const measuredFrom = segment.movingFrom?.[p.timestamp];
        const movingFrom =
          measuredFrom !== undefined &&
          measuredFrom >= last.timestamp &&
          measuredFrom <= p.timestamp
            ? measuredFrom
            : last.timestamp;
        yield {
          sample: p,
          previous: last,
          reliable: usable(last, 30) && usable(p, 30),
          distanceM,
          movingFrom,
          movingSeconds: distanceM > 0 ? (p.timestamp - movingFrom) / 1000 : 0,
        };
      }
      last = p;
    }
  }
}

export function statistics(a: Activity, now = Date.now()) {
  let distance = 0,
    moving = 0,
    splitTime = 0,
    paceDistance = 0,
    paceSeconds = 0;
  let currentPace: number | null = null;
  const splits: number[] = [],
    lines: Sample[][] = [];
  const elevation = elevationTracker();
  for (const step of measuredRoute(a)) {
    const { sample, previous, distanceM: d, movingSeconds } = step;
    if (!previous) {
      lines.push([]);
      currentPace = null;
      paceDistance = paceSeconds = 0;
    }
    while (d > 0 && (splits.length + 1) * 1000 <= distance + d) {
      const at =
        moving + (movingSeconds * ((splits.length + 1) * 1000 - distance)) / d;
      splits.push(at - splitTime);
      splitTime = at;
    }
    distance += d;
    moving += movingSeconds;
    paceDistance += d;
    paceSeconds += movingSeconds;
    if (paceDistance >= 10) {
      currentPace =
        paceSeconds > 0 ? (paceSeconds * 1000) / paceDistance : null;
      paceDistance = paceSeconds = 0;
    }
    elevation.add(step, distance);
    lines.at(-1)!.push(sample);
  }
  return {
    distance,
    moving,
    elapsed: Math.max(0, ((a.ended ?? now) - a.started) / 1000),
    pace: distance > 0 && moving > 0 ? (moving * 1000) / distance : null,
    currentPace,
    splits,
    lines,
    gain: elevation.result()?.gainM ?? null,
  };
}
export function drawableRouteLines(lines: Sample[][]) {
  return lines.filter((line) => line.length > 1);
}
export const clock = (time: number | null) =>
  time === null || !Number.isFinite(time) || time < 0
    ? "--"
    : Math.floor(time / 60) +
      ":" +
      String(Math.floor(time % 60)).padStart(2, "0");
export function save(activity: Activity, name: string): Activity {
  if (activity.status !== "finishing") return activity;
  const { lines: _lines, ...metrics } = statistics(activity);
  return {
    ...activity,
    status: "saved",
    name: name.trim() || undefined,
    metrics,
  };
}
