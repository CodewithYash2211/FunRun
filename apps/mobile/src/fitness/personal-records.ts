import { activityTrace, fastestEffort } from "./activity-analysis";
import {
  highestPeriodDistance,
  metersPerUnit,
  records,
  type Fact,
} from "./model";

export const recordDistances = [
  { label: "1 km", meters: metersPerUnit("km") },
  { label: "1 mile", meters: metersPerUnit("mi") },
  { label: "5 km", meters: 5000 },
  { label: "10 km", meters: 10000 },
] as const;

export function personalBests(facts: Fact[]) {
  const measured = facts.filter(({ m }) => m.distance > 0 && m.moving > 0);
  const times = Object.fromEntries(
    recordDistances.map(({ label }) => [
      label,
      { Run: null as number | null, Walk: null as number | null },
    ]),
  ) as Record<
    (typeof recordDistances)[number]["label"],
    { Run: number | null; Walk: number | null }
  >;
  for (const { a, m } of measured) {
    if (m.distance < 1000 - 1e-6) continue;
    const trace = activityTrace(a);
    for (const { label, meters } of recordDistances) {
      const seconds = fastestEffort(trace, meters);
      const existing = times[label][a.mode];
      if (seconds !== null && (existing === null || seconds < existing))
        times[label][a.mode] = seconds;
    }
  }
  const { longest, run, walk, fastest } = records(measured);
  return {
    longestM: longest,
    longestRunM: run,
    longestWalkM: walk,
    averageRunPace: fastest,
    longestElapsedSeconds: measured.reduce(
      (longest, { m }) => Math.max(longest, m.elapsed),
      0,
    ),
    bestWeekM: highestPeriodDistance(measured, "Week"),
    bestMonthM: highestPeriodDistance(measured, "Month"),
    times,
  };
}
