import { clock, statistics, type Activity } from "../running/model";

export type Period = "Week" | "Month" | "Year" | "All time";
export const periods: Period[] = ["Week", "Month", "Year", "All time"];
export type Units = "km" | "mi";

export function stablePace(distanceM: number, seconds: number) {
  const pace = (seconds * 1000) / distanceM;
  return distanceM >= 25 && seconds >= 5 && Number.isFinite(pace) && pace >= 120
    ? pace
    : null;
}

export function activityOwner(a: Activity) {
  return a.owner !== undefined ? a.owner : a.gameplay?.actor;
}

export function canReadActivity(
  a: Activity,
  owner: string | null,
  archive = false,
) {
  return archive
    ? owner === null && activityOwner(a) === undefined
    : activityOwner(a) === owner;
}

export function activityFacts(
  rows: Activity[],
  owner: string | null,
  archive = false,
) {
  return rows
    .filter((a) => a.status === "saved" && canReadActivity(a, owner, archive))
    .map((a) => ({ a, m: a.metrics ?? statistics(a) }))
    .sort((a, b) => b.a.started - a.a.started);
}

export type Fact = ReturnType<typeof activityFacts>[number];
const dayMs = 86_400_000;
const localDay = (time: number) => {
  const date = new Date(time);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs;
};
const localDate = (day: number) => {
  const utc = new Date(day * dayMs);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
};
const weekStart = (day: number) =>
  day - ((new Date(day * dayMs).getUTCDay() + 6) % 7);

export function calendarKey(time: number) {
  const d = new Date(time);
  return [
    String(d.getFullYear()).padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

export function calendarDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const d = new Date(value + "T00:00:00");
  return Number.isFinite(d.getTime()) && calendarKey(d.getTime()) === value
    ? d.getTime()
    : undefined;
}

export type ComparisonPeriod = "Week" | "Month";
export function periodStart(period: ComparisonPeriod, time: number) {
  const d = new Date(time);
  return period === "Week"
    ? localDate(weekStart(localDay(time))).getTime()
    : new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

function periodTotals(facts: Fact[]) {
  return {
    ...totals(facts),
    activeDays: new Set(facts.map(({ a }) => localDay(a.started))).size,
  };
}

export function periodComparison(
  facts: Fact[],
  period: ComparisonPeriod,
  now = Date.now(),
) {
  const start = periodStart(period, now);
  const previousStart = periodStart(period, start - 1);
  const summarize = (first: number, through: number) => {
    const rows = facts.filter(
      ({ a }) => a.started >= first && a.started <= through,
    );
    return {
      start: first,
      ...periodTotals(rows),
      run: periodTotals(rows.filter(({ a }) => a.mode === "Run")),
      walk: periodTotals(rows.filter(({ a }) => a.mode === "Walk")),
    };
  };
  const current = summarize(start, now),
    previous = summarize(previousStart, start - 1);
  const metrics = ["distance", "count", "moving", "activeDays"] as const;
  const differences = (baseline: typeof previous, equalElapsed: boolean) =>
    metrics.map((metric) => {
      const difference = current[metric] - baseline[metric];
      return {
        metric,
        difference,
        percent:
          equalElapsed && baseline[metric] > 0
            ? (100 * difference) / baseline[metric]
            : null,
      };
    });
  const matchedThrough = previousStart + (now - start);
  const matched =
    matchedThrough <= start
      ? summarize(previousStart, Math.min(start - 1, matchedThrough))
      : null;
  return {
    current,
    previous,
    changes: differences(previous, false),
    elapsed: matched && {
      previous: matched,
      through: matchedThrough,
      changes: differences(matched, true),
    },
  };
}

export function highestPeriodDistance(facts: Fact[], period: ComparisonPeriod) {
  const sums = new Map<number, number>();
  let highest = 0;
  for (const { a, m } of facts) {
    const start = periodStart(period, a.started);
    const distance = (sums.get(start) ?? 0) + m.distance;
    sums.set(start, distance);
    highest = Math.max(highest, distance);
  }
  return highest;
}

export function totals(facts: Fact[]) {
  const out = {
    count: facts.length,
    distance: 0,
    moving: 0,
    elapsed: 0,
    gain: null as number | null,
    runs: 0,
    walks: 0,
  };
  let paceMeters = 0,
    paceSeconds = 0;
  for (const { a, m } of facts) {
    out.distance += m.distance;
    out.moving += m.moving;
    out.elapsed += m.elapsed;
    if (m.gain !== null) out.gain = (out.gain ?? 0) + m.gain;
    if (a.mode === "Run") out.runs += 1;
    else out.walks += 1;
    if (m.distance > 0 && m.moving > 0) {
      paceMeters += m.distance;
      paceSeconds += m.moving;
    }
  }
  return {
    ...out,
    pace: stablePace(paceMeters, paceSeconds),
  };
}

export function fitness(facts: Fact[], period: Period, now = Date.now()) {
  const today = localDay(now),
    date = localDate(today);
  const monday = weekStart(today);
  const since =
    period === "Week"
      ? monday
      : period === "Month"
        ? localDay(new Date(date.getFullYear(), date.getMonth(), 1).getTime())
        : period === "Year"
          ? localDay(new Date(date.getFullYear(), 0, 1).getTime())
          : -Infinity;
  const selected = facts.filter(
    ({ a }) => localDay(a.started) >= since && a.started <= now,
  );
  const days = new Map<number, number>();
  const weeks = new Map<number, number>();
  for (const { a, m } of facts) {
    if (a.started > now) continue;
    const day = localDay(a.started);
    days.set(day, (days.get(day) ?? 0) + m.distance);
    const start = weekStart(day);
    weeks.set(start, (weeks.get(start) ?? 0) + m.distance);
  }
  let longestStreak = 0,
    streak = 0,
    prior = -Infinity;
  for (const day of [...days.keys()].sort((a, b) => a - b)) {
    streak = day === prior + 1 ? streak + 1 : 1;
    longestStreak = Math.max(longestStreak, streak);
    prior = day;
  }
  const currentStreak = prior >= today - 1 ? streak : 0;
  const series =
    period === "Year" || period === "All time"
      ? Array.from({ length: 12 }, (_, i) => {
          const month = new Date(
            date.getFullYear(),
            period === "Year" ? i : date.getMonth() - 11 + i,
            1,
          );
          const d = localDay(month.getTime()),
            end = localDay(
              new Date(month.getFullYear(), month.getMonth() + 1, 1).getTime(),
            );
          return {
            label: month.toLocaleDateString(undefined, { month: "short" }),
            value: [...days].reduce(
              (sum, [key, m]) => (key >= d && key < end ? sum + m : sum),
              0,
            ),
          };
        })
      : Array.from(
          {
            length:
              period === "Week"
                ? 7
                : new Date(
                    date.getFullYear(),
                    date.getMonth() + 1,
                    0,
                  ).getDate(),
          },
          (_, i) => ({
            label:
              period === "Week"
                ? localDate(since + i).toLocaleDateString(undefined, {
                    weekday: "short",
                  })
                : String(i + 1),
            value: days.get(since + i) ?? 0,
          }),
        );
  return {
    ...totals(selected),
    selected,
    series,
    dateLabel:
      period === "All time"
        ? "All activities · chart shows the last 12 months"
        : period === "Week"
          ? localDate(monday).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            }) +
            " – " +
            localDate(monday + 6).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })
          : date.toLocaleDateString(
              undefined,
              period === "Month"
                ? { month: "long", year: "numeric" }
                : { year: "numeric" },
            ),
    activeDays: new Set(selected.map(({ a }) => localDay(a.started))).size,
    currentStreak,
    longestStreak,
    mostActiveWeek: Math.max(0, ...weeks.values()),
    previousWeek: weeks.get(monday - 7),
    calendar: Array.from({ length: 35 }, (_, i) => {
      const day = today - 34 + i;
      return {
        key: calendarKey(localDate(day).getTime()),
        date: localDate(day).toLocaleDateString(),
        active: days.has(day),
      };
    }),
  };
}

export function records(facts: Fact[]) {
  const max = (kind?: Activity["mode"]) =>
    Math.max(
      0,
      ...facts
        .filter(({ a }) => !kind || a.mode === kind)
        .map(({ m }) => m.distance),
    );
  const pace = facts
    .filter(
      ({ a, m }) =>
        a.mode === "Run" &&
        m.distance >= 1000 &&
        m.pace !== null &&
        m.pace >= 120 &&
        m.moving >= 120,
    )
    .map(({ m }) => m.pace!);
  const splits = facts
    .filter(({ a }) => a.mode === "Run")
    .flatMap(({ m }) => m.splits)
    .filter((s) => Number.isFinite(s) && s >= 120);
  return {
    longest: max(),
    run: max("Run"),
    walk: max("Walk"),
    fastest: pace.length ? Math.min(...pace) : null,
    split: splits.length ? Math.min(...splits) : null,
  };
}

export function activityMilestones(facts: Fact[]) {
  const ordered = [...facts].reverse();
  const validRun = ({ a, m }: Fact) =>
    a.mode === "Run" && m.distance > 0 && m.moving > 0;
  const firstRun = ordered.find(validRun);
  const runs = ordered.filter(validRun);
  const weeks = new Map<number, Set<number>>();
  let consistent: number | undefined,
    momentum: number | undefined,
    streak = 0,
    previous = -Infinity,
    best = 0;
  for (const { a } of ordered) {
    const day = localDay(a.started),
      week = weekStart(day);
    const weekDays = weeks.get(week) ?? new Set<number>();
    weekDays.add(day);
    weeks.set(week, weekDays);
    if (weekDays.size >= 3) consistent ??= a.started;
    if (day !== previous) {
      streak = day === previous + 1 ? streak + 1 : 1;
      previous = day;
      best = Math.max(best, streak);
      if (streak >= 7) momentum ??= a.started;
    }
  }
  const longest = Math.max(0, ...runs.map(({ m }) => m.distance));
  return [
    {
      id: "steps",
      name: "First Steps",
      detail: "Save your first activity",
      date: ordered[0]?.a.started,
      progress: Math.min(1, ordered.length),
    },
    {
      id: "run",
      name: "First Run",
      detail: "Save your first measured run",
      date: firstRun?.a.started,
      progress: firstRun ? 1 : 0,
    },
    {
      id: "5k",
      name: "First 5K",
      detail: "Run 5 km in one activity",
      date: runs.find(({ m }) => m.distance >= 5000)?.a.started,
      progress: Math.min(1, longest / 5000),
    },
    {
      id: "10k",
      name: "10K Club",
      detail: "Run 10 km in one activity",
      date: runs.find(({ m }) => m.distance >= 10000)?.a.started,
      progress: Math.min(1, longest / 10000),
    },
    {
      id: "consistent",
      name: "Consistent",
      detail: "Record on three days in one week",
      date: consistent,
      progress: Math.min(
        1,
        Math.max(0, ...Array.from(weeks.values(), (d) => d.size)) / 3,
      ),
    },
    {
      id: "momentum",
      name: "Momentum",
      detail: "Record on seven consecutive days",
      date: momentum,
      progress: Math.min(1, best / 7),
    },
  ];
}

export const metersPerUnit = (units: Units) =>
  units === "mi" ? 1609.344 : 1000;
export const distanceLabel = (meters: number, units: Units) =>
  (meters / metersPerUnit(units)).toFixed(2) + " " + units;
export const elevationLabel = (meters: number, units: Units) =>
  units === "mi"
    ? Math.round(meters / 0.3048) + " ft"
    : Math.round(meters) + " m";
export const paceLabel = (seconds: number | null, units: Units) =>
  seconds === null
    ? "—"
    : clock((seconds * metersPerUnit(units)) / 1000) + " /" + units;
