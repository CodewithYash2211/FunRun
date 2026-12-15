import type { Activity } from "./model";
export async function draft(): Promise<Activity | null> {
  return null;
}
export async function history(): Promise<Activity[]> {
  return [];
}
export async function readActivityHistory() {
  return { activities: await history(), incomplete: false };
}
export async function insertRestored(_activities: Activity[]): Promise<number> {
  throw Error("Activity storage is unavailable.");
}
export async function removeAccountActivities(_owner: string): Promise<void> {
  throw Error("Activity storage is unavailable.");
}
export async function writeSaved(
  _id: string,
  _update: (activity: Activity) => Activity | null,
): Promise<void> {
  throw Error("Activity storage is unavailable.");
}
export async function change(
  _update: (a: Activity | null) => Activity | null,
): Promise<Activity | null> {
  throw Error("Use a native build to record activities");
}
