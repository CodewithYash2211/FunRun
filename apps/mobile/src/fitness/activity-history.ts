import { calendarDay, calendarKey, canReadActivity, type Fact } from "./model";
import type { Activity } from "../running/model";

export type HistorySort = "Newest" | "Oldest" | "Distance" | "Duration";
export type HistoryFilters = {
  mode: "All" | Activity["mode"];
  sort: HistorySort;
  query?: string;
  from?: string;
  through?: string;
};

export function validHistoryRange(from?: string, through?: string) {
  return (
    (!from || calendarDay(from) !== undefined) &&
    (!through || calendarDay(through) !== undefined) &&
    (!from || !through || from <= through)
  );
}

export function filterActivities(facts: Fact[], filters: HistoryFilters) {
  if (!validHistoryRange(filters.from, filters.through)) return [];
  const query = filters.query?.trim().toLowerCase() ?? "";
  return facts
    .filter(({ a }) => {
      const day = calendarKey(a.started);
      return (
        (filters.mode === "All" || filters.mode === a.mode) &&
        (!filters.from || day >= filters.from) &&
        (!filters.through || day <= filters.through) &&
        (a.name || "Outdoor " + a.mode.toLowerCase())
          .toLowerCase()
          .includes(query)
      );
    })
    .sort((a, b) => {
      const newest = b.a.started - a.a.started;
      if (filters.sort === "Oldest") return -newest;
      if (filters.sort === "Distance")
        return b.m.distance - a.m.distance || newest;
      if (filters.sort === "Duration")
        return b.m.elapsed - a.m.elapsed || newest;
      return newest;
    });
}

export function withActivityDetails(
  activity: Activity,
  owner: string | null,
  archive: boolean,
  values: { name: string; notes: string },
): Activity {
  if (activity.status !== "saved" || !canReadActivity(activity, owner, archive))
    throw Error("Activity is unavailable.");
  return {
    ...activity,
    name: values.name.trim().slice(0, 80) || undefined,
    notes: values.notes.trim().slice(0, 1000) || undefined,
  };
}
