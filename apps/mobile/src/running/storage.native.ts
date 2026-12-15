import * as SQLite from "expo-sqlite";
import type { Activity } from "./model";
let connection: Promise<SQLite.SQLiteDatabase> | undefined;
function db() {
  return (connection ??= (async () => {
    const d = await SQLite.openDatabaseAsync("funrun-private.db");
    await d.execAsync(
      "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS activities (id TEXT PRIMARY KEY, status TEXT NOT NULL, data TEXT NOT NULL); CREATE UNIQUE INDEX IF NOT EXISTS one_activity_draft ON activities ((1)) WHERE status != 'saved';",
    );
    return d;
  })().catch((e) => {
    connection = undefined;
    throw e;
  }));
}
export async function draft() {
  const row = await (
    await db()
  ).getFirstAsync<{ data: string }>(
    "SELECT data FROM activities WHERE status != 'saved' LIMIT 1",
  );
  return row ? (JSON.parse(row.data) as Activity) : null;
}
async function savedRows() {
  return (await db()).getAllAsync<{ data: string }>(
    "SELECT data FROM activities WHERE status = 'saved' ORDER BY id DESC",
  );
}

export async function history() {
  return (await savedRows()).map((row) => JSON.parse(row.data) as Activity);
}

export async function readActivityHistory() {
  const activities: Activity[] = [];
  let incomplete = false;
  for (const row of await savedRows()) {
    try {
      const activity = JSON.parse(row.data) as Activity | null;
      if (
        !activity ||
        activity.status !== "saved" ||
        typeof activity.id !== "string" ||
        !Number.isFinite(activity.started) ||
        (activity.mode !== "Run" && activity.mode !== "Walk") ||
        !Array.isArray(activity.segments) ||
        !activity.segments.every(
          (segment) =>
            Array.isArray(segment?.points) &&
            segment.points.every((point) => point && typeof point === "object"),
        )
      ) {
        incomplete = true;
        continue;
      }
      activities.push(activity);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      incomplete = true;
    }
  }
  return { activities, incomplete };
}
let queue: Promise<unknown> = Promise.resolve();

export function insertRestored(activities: Activity[]) {
  const job = queue.then(async () => {
    const database = await db();
    let inserted = 0;
    await database.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync("PRAGMA busy_timeout=5000");
      for (const a of activities) {
        const result = await tx.runAsync(
          "INSERT INTO activities (id,status,data) VALUES (?,'saved',?) ON CONFLICT(id) DO NOTHING",
          a.id,
          JSON.stringify(a),
        );
        inserted += result.changes;
      }
    });
    return inserted;
  });
  queue = job.catch(() => undefined);
  return job;
}

export function removeAccountActivities(owner: string) {
  const job = queue.then(async () => {
    await (
      await db()
    ).runAsync(
      `DELETE FROM activities WHERE CASE WHEN json_valid(data) THEN
        CASE WHEN json_type(data, '$.owner') IS NOT NULL THEN json_extract(data, '$.owner')
        ELSE json_extract(data, '$.gameplay.actor') END = ? ELSE 0 END`,
      owner,
    );
  });
  queue = job.catch(() => undefined);
  return job;
}
export function writeSaved(
  id: string,
  update: (activity: Activity) => Activity | null,
) {
  const job = queue.then(async () => {
    const d = await db();
    await d.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync("PRAGMA busy_timeout=5000");
      const row = await tx.getFirstAsync<{ data: string }>(
        "SELECT data FROM activities WHERE id=? AND status='saved'",
        id,
      );
      if (!row) throw Error("Activity is unavailable.");
      const a = JSON.parse(row.data) as Activity;
      const next = update(a);
      if (next)
        await tx.runAsync(
          "UPDATE activities SET data=? WHERE id=? AND status='saved'",
          JSON.stringify(next),
          id,
        );
      else
        await tx.runAsync(
          "DELETE FROM activities WHERE id=? AND status='saved'",
          id,
        );
    });
  });
  queue = job.catch(() => undefined);
  return job;
}
export function change(update: (a: Activity | null) => Activity | null) {
  const write = queue.then(() => writeDraft(update));
  queue = write.catch(() => undefined);
  return write;
}
async function writeDraft(update: (a: Activity | null) => Activity | null) {
  const d = await db();
  let result: Activity | null = null;
  await d.withExclusiveTransactionAsync(async (tx) => {
    await tx.execAsync("PRAGMA busy_timeout=5000");
    const row = await tx.getFirstAsync<{ data: string }>(
      "SELECT data FROM activities WHERE status != 'saved' LIMIT 1",
    );
    const existing = row ? (JSON.parse(row.data) as Activity) : null;
    result = update(existing);
    if (result === existing) return;
    if (result)
      await tx.runAsync(
        "INSERT INTO activities VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status, data=excluded.data",
        result.id,
        result.status,
        JSON.stringify(result),
      );
    if (existing && (!result || result.id !== existing.id))
      await tx.runAsync("DELETE FROM activities WHERE id=?", existing.id);
  });
  return result as Activity | null;
}
