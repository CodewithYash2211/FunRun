import { calendarKey, periodStart, type Fact } from "./model";

export const goalDefinitions = {
  weeklyDistance: {
    label: "Weekly distance",
    period: "Week",
    unit: "distance",
  },
  monthlyDistance: {
    label: "Monthly distance",
    period: "Month",
    unit: "distance",
  },
  weeklyActivities: {
    label: "Weekly activities",
    period: "Week",
    unit: "count",
  },
  weeklyDays: { label: "Weekly active days", period: "Week", unit: "count" },
  weeklyMoving: { label: "Weekly moving time", period: "Week", unit: "time" },
} as const;
export type FitnessGoalKind = keyof typeof goalDefinitions;
export type FitnessGoal = {
  kind: FitnessGoalKind;
  target: number;
  enabled: boolean;
};
export const goalKinds = Object.keys(goalDefinitions) as FitnessGoalKind[];

export function validGoal(goal: FitnessGoal) {
  if (
    !Object.hasOwn(goalDefinitions, goal.kind) ||
    typeof goal.enabled !== "boolean" ||
    !Number.isFinite(goal.target) ||
    goal.target <= 0
  )
    return false;
  if (
    goalDefinitions[goal.kind].unit === "count" &&
    !Number.isInteger(goal.target)
  )
    return false;
  return goal.kind !== "weeklyDays" || goal.target <= 7;
}

export function goalProgress(
  goal: FitnessGoal,
  facts: Fact[],
  now = Date.now(),
) {
  const start = periodStart(goalDefinitions[goal.kind].period, now);
  const eligible = facts.filter(
    ({ a, m }) =>
      a.status === "saved" &&
      a.started >= start &&
      a.started <= now &&
      m.distance > 0 &&
      m.moving > 0,
  );
  const value =
    goal.kind === "weeklyActivities"
      ? eligible.length
      : goal.kind === "weeklyDays"
        ? new Set(eligible.map(({ a }) => calendarKey(a.started))).size
        : eligible.reduce(
            (sum, { m }) =>
              sum + (goal.kind === "weeklyMoving" ? m.moving : m.distance),
            0,
          );
  return {
    periodStart: start,
    value,
    target: goal.target,
    fraction:
      goal.enabled && validGoal(goal) ? Math.min(1, value / goal.target) : 0,
  };
}
