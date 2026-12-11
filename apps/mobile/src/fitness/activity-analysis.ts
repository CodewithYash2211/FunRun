import { elevationTracker } from "../running/elevation";
import { measuredRoute, type Activity, type Sample } from "../running/model";
import { metersPerUnit, stablePace, type Units } from "./model";

export type Measurement = { distanceM: number; movingSeconds: number };
type RoutePoint = Measurement & {
  sample: Sample;
  elapsedSeconds: number;
  movingFromSeconds: number;
  connected: boolean;
};
export type ActivityTrace = {
  points: RoutePoint[];
  lines: Sample[][];
  eligible: Measurement[][];
  durationSeconds: number;
};
export type ActivitySplit = Measurement & {
  number: number;
  complete: boolean;
  continuous: boolean;
  coverageComplete: boolean;
  pace: number | null;
};
export type PacePoint = Measurement & { pace: number };
export type ReplayFrame = Measurement & {
  elapsedSeconds: number;
  position?: Pick<Sample, "latitude" | "longitude">;
};

function trackActivity(activity: Activity, includeElevation = false) {
  const points: RoutePoint[] = [];
  const lines: Sample[][] = [];
  const eligible: Measurement[][] = [];
  const elevation = elevationTracker(includeElevation);
  let leg: Measurement[] | undefined;
  let distanceM = 0,
    movingSeconds = 0;
  for (const step of measuredRoute(activity)) {
    const { previous, sample } = step;
    if (!previous) lines.push([]);
    lines.at(-1)!.push(sample);
    if (step.reliable && step.distanceM > 0 && step.movingSeconds > 0) {
      if (!leg) {
        leg = [{ distanceM, movingSeconds }];
        eligible.push(leg);
      }
    } else if (!previous || step.distanceM > 0) leg = undefined;
    distanceM += step.distanceM;
    movingSeconds += step.movingSeconds;
    if (leg && step.distanceM > 0) leg.push({ distanceM, movingSeconds });
    if (includeElevation) elevation.add(step, distanceM);
    points.push({
      sample,
      distanceM,
      movingSeconds,
      connected: !!previous,
      elapsedSeconds: (sample.timestamp - activity.started) / 1000,
      movingFromSeconds: (step.movingFrom - activity.started) / 1000,
    });
  }
  const trace: ActivityTrace = {
    points,
    lines,
    eligible,
    durationSeconds:
      Math.max(
        0,
        (activity.ended ??
          points.at(-1)?.sample.timestamp ??
          activity.started) - activity.started,
      ) / 1000,
  };
  return { trace, elevation: elevation.result() };
}

export const activityTrace = (activity: Activity) =>
  trackActivity(activity).trace;

function firstAt<T>(items: T[], test: (item: T) => boolean) {
  let low = 0,
    high = items.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (test(items[mid])) high = mid;
    else low = mid + 1;
  }
  return low;
}

function timeAt(points: Measurement[], distance: number) {
  const i = firstAt(points, (p) => p.distanceM >= distance);
  const after = points[i] ?? points.at(-1)!;
  const before = points[i - 1];
  if (
    !before ||
    after.distanceM <= before.distanceM ||
    after.distanceM === distance
  )
    return after.movingSeconds;
  const fraction =
    (distance - before.distanceM) / (after.distanceM - before.distanceM);
  return (
    before.movingSeconds +
    fraction * (after.movingSeconds - before.movingSeconds)
  );
}

function activitySplits(trace: ActivityTrace, units: Units) {
  const step = metersPerUnit(units);
  const total = trace.points.at(-1)?.distanceM ?? 0;
  const rows: ActivitySplit[] = [];
  let leg = 0;
  for (let start = 0; start < total - 1e-6; start += step) {
    const end = Math.min(total, start + step);
    const distanceM = end - start;
    const movingSeconds =
      timeAt(trace.points, end) - timeAt(trace.points, start);
    while (
      leg < trace.eligible.length &&
      trace.eligible[leg].at(-1)!.distanceM <= start + 1e-6
    )
      leg++;
    const line = trace.eligible[leg];
    const continuous =
      !!line &&
      line[0].distanceM <= start + 1e-6 &&
      line.at(-1)!.distanceM >= end - 1e-6;
    let covered = 0;
    for (let i = leg; i < trace.eligible.length; i++) {
      const part = trace.eligible[i];
      if (part[0].distanceM >= end) break;
      covered +=
        Math.min(end, part.at(-1)!.distanceM) -
        Math.max(start, part[0].distanceM);
    }
    const coverageComplete = covered >= distanceM - 1e-6;
    rows.push({
      number: rows.length + 1,
      distanceM,
      movingSeconds,
      complete: distanceM >= step - 1e-6,
      continuous,
      coverageComplete,
      pace: coverageComplete ? stablePace(distanceM, movingSeconds) : null,
    });
  }
  return rows;
}

export function analyzeActivity(activity: Activity, units: Units) {
  const { trace, elevation } = trackActivity(activity, true);
  const total = trace.points.at(-1) ?? { distanceM: 0, movingSeconds: 0 };
  const covered = trace.eligible.reduce(
    (sum, leg) => sum + (leg.at(-1)!.distanceM - leg[0].distanceM),
    0,
  );
  const splits = activitySplits(trace, units);
  let fastestSplit: ActivitySplit | null = null;
  for (const s of splits) {
    if (
      s.complete &&
      s.continuous &&
      s.pace !== null &&
      (!fastestSplit || s.movingSeconds < fastestSplit.movingSeconds)
    )
      fastestSplit = s;
  }
  let fastest = Infinity,
    slowest = -Infinity;
  const paceSeries: PacePoint[][] = [];
  for (const leg of trace.eligible) {
    let points: PacePoint[] | undefined;
    const last = leg.at(-1)!.distanceM;
    for (let start = leg[0].distanceM; start < last - 49.999; start += 100) {
      const end = Math.min(start + 100, last);
      const movingSeconds = timeAt(leg, end);
      const pace = stablePace(end - start, movingSeconds - timeAt(leg, start));
      if (pace === null) {
        points = undefined;
        continue;
      }
      if (!points) {
        points = [];
        paceSeries.push(points);
      }
      points.push({ distanceM: end, movingSeconds, pace });
      fastest = Math.min(fastest, pace);
      slowest = Math.max(slowest, pace);
    }
  }
  return {
    trace,
    elevation,
    splits,
    fastestSplit,
    paceSeries,
    summary: {
      distanceM: total.distanceM,
      movingSeconds: total.movingSeconds,
      elapsedSeconds: trace.durationSeconds,
      averagePace:
        covered >= total.distanceM - 1e-6
          ? stablePace(total.distanceM, total.movingSeconds)
          : null,
    },
    paceVariation:
      paceSeries.reduce((n, p) => n + p.length, 0) >= 2
        ? slowest - fastest
        : null,
  };
}

export function fastestEffort(trace: ActivityTrace, distanceM: number) {
  if (!(distanceM > 0) || !Number.isFinite(distanceM)) return null;
  let best = Infinity;
  for (const leg of trace.eligible) {
    const first = leg[0].distanceM,
      last = leg.at(-1)!.distanceM;
    if (last - first < distanceM - 1e-6) continue;
    for (const { distanceM: at } of leg) {
      // The elapsed-time function is linear within each measured edge. A
      // minimum can occur when either end of the effort touches an endpoint.
      for (const start of [at, at - distanceM]) {
        const end = start + distanceM;
        if (start < first - 1e-6 || end > last + 1e-6) continue;
        const duration =
          timeAt(leg, Math.min(end, last)) -
          timeAt(leg, Math.max(first, start));
        if (stablePace(distanceM, duration) !== null)
          best = Math.min(best, duration);
      }
    }
  }
  return Number.isFinite(best) ? best : null;
}

export function replayFrame(
  trace: ActivityTrace,
  seconds: number,
): ReplayFrame {
  const elapsedSeconds = Math.min(
    trace.durationSeconds,
    Math.max(0, Number.isFinite(seconds) ? seconds : 0),
  );
  const i = firstAt(
    trace.points,
    (point) => point.elapsedSeconds > elapsedSeconds,
  );
  const before = trace.points[i - 1],
    after = trace.points[i];
  if (!before) return { elapsedSeconds, distanceM: 0, movingSeconds: 0 };
  const { distanceM, movingSeconds } = before;
  if (before.elapsedSeconds === elapsedSeconds || !after) {
    const { latitude, longitude } = before.sample;
    return {
      elapsedSeconds,
      distanceM,
      movingSeconds,
      position: { latitude, longitude },
    };
  }
  if (!after.connected) return { elapsedSeconds, distanceM, movingSeconds };
  const span = after.elapsedSeconds - after.movingFromSeconds;
  const fraction =
    span > 0
      ? Math.max(0, (elapsedSeconds - after.movingFromSeconds) / span)
      : 0;
  return {
    elapsedSeconds,
    distanceM: distanceM + (after.distanceM - distanceM) * fraction,
    movingSeconds:
      movingSeconds + (after.movingSeconds - movingSeconds) * fraction,
    position: {
      latitude:
        before.sample.latitude +
        (after.sample.latitude - before.sample.latitude) * fraction,
      longitude:
        before.sample.longitude +
        (after.sample.longitude - before.sample.longitude) * fraction,
    },
  };
}
