import { activityOwner, type Fact } from "../fitness/model";
import { statistics } from "../running/model";
import { competitiveMotion } from "../running/competitive-evidence";
import type { GameplayReceipt } from "@funrun/shared";

export type Metric = "distance" | "days" | "claimed" | "defended";
export type Definition = {
  code: string;
  name: string;
  description: string;
  metric: Metric;
  target: number;
  startsAt: string;
  endsAt: string;
  joinable: boolean;
};
export type Participation = {
  code: string;
  startsAt: string;
  endsAt: string;
  joinedAt: string;
  progress: number;
  completedAt: string | null;
};
export type CommunityHome = {
  serverTime: string;
  catalog: Definition[];
  joined: Participation[];
};
export type CommunityRecord = Definition & {
  key: string;
  progress: number;
  joinedAt?: string;
  completed?: number;
};
export type Receipts = {
  awards: Record<string, number>;
  seen: Record<string, true>;
};
export const recordKey = (code: string, startsAt: string) =>
  `${code}:${Date.parse(startsAt)}`;
export const isPersonal = (metric: Metric) =>
  metric === "distance" || metric === "days";

export function eligibleActivities(
  facts: Fact[],
  owner: string,
  now: number,
  receipt: (activity: Fact["a"]) => GameplayReceipt | undefined = () =>
    undefined,
) {
  const eligible = new Map<string, { end: number; measured: number }>();
  for (const { a } of facts) {
    if (
      eligible.has(a.id) ||
      a.restored ||
      a.status !== "saved" ||
      activityOwner(a) !== owner ||
      (a.mode !== "Run" && a.mode !== "Walk") ||
      a.ended === undefined ||
      a.ended > now ||
      a.ended <= a.started ||
      !Number.isFinite(a.ended) ||
      competitiveMotion(a.segments) !== "valid"
    )
      continue;
    // An opted-in activity can count locally once the server decides it.
    // Short or already-owned results may still contain verified fitness.
    if (a.gameplay) {
      const decision = receipt(a);
      if (!decision || decision.status === "rejected") continue;
    }
    const { distance } = statistics(a);
    if (Number.isFinite(distance) && distance > 0)
      eligible.set(a.id, { end: a.ended, measured: distance });
  }
  return [...eligible.values()].sort((a, b) => a.end - b.end);
}

export function resolveChallenges(
  home: CommunityHome,
  activities: ReturnType<typeof eligibleActivities>,
  awards: Receipts["awards"],
) {
  const catalog = new Map(
    home.catalog.map((definition) => [definition.code, definition]),
  );
  const joined = new Map<string, CommunityRecord>();
  for (const row of home.joined) {
    const definition = catalog.get(row.code);
    if (!definition) continue;
    const key = recordKey(row.code, row.startsAt);
    let progress = row.progress;
    let completed = row.completedAt ? Date.parse(row.completedAt) : undefined;
    if (isPersonal(definition.metric)) {
      progress = 0;
      completed = awards[key];
      const days = new Set<string>();
      const from = Math.max(Date.parse(row.joinedAt), Date.parse(row.startsAt));
      const until = Date.parse(row.endsAt);
      for (const entry of activities) {
        if (entry.end < from || entry.end >= until) continue;
        if (definition.metric === "days") {
          days.add(new Date(entry.end).toISOString().slice(0, 10));
          progress = days.size;
        } else progress += entry.measured;
        if (progress >= definition.target) {
          completed ??= entry.end;
          break;
        }
      }
    }
    joined.set(key, {
      ...definition,
      key,
      joinedAt: row.joinedAt,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      joinable: false,
      progress:
        completed === undefined
          ? Math.min(progress, definition.target)
          : definition.target,
      completed,
    });
  }
  const current = home.catalog.map((definition) => {
    const key = recordKey(definition.code, definition.startsAt);
    return joined.get(key) ?? { ...definition, key, progress: 0 };
  });
  return { current, joined: [...joined.values()] };
}
