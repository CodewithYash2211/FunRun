import { mkdtempSync, rmdirSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { activityFacts } from "../fitness/model";
import { finish, save, started, type Activity } from "../running/model";
import { history, readActivityHistory } from "../running/storage.native";

jest.mock("expo-sqlite", () => ({ openDatabaseAsync: jest.fn() }));

test("reopens the released SQLite layout and preserves account, guest, and archive history", async () => {
  const directory = mkdtempSync(join(tmpdir(), "funrun-activity-upgrade-"));
  const path = join(directory, "funrun-private.db");
  const previous = new DatabaseSync(path);
  const saved = (time: number, owner?: string | null) =>
    save(
      finish({ ...started("Walk", time, false), owner }, time + 2000),
      "Walk",
    );
  const current = saved(4000, "athlete-a");
  const guest = saved(5000, null);
  const unattributed = saved(6000);
  const attributed: Activity = {
    ...saved(7000),
    gameplay: { actor: "athlete-a" },
  };
  const other = saved(8000, "athlete-b");
  const snapshot = [current, guest, unattributed, attributed, other].map(
    (activity) => [activity.id, JSON.stringify(activity)],
  );
  const unreadable = ["9000", '{"status":"saved","segments":'];
  let upgraded: DatabaseSync | undefined;
  try {
    // This is the activities table and draft index shipped in public v1.0.2.
    previous.exec(`
      CREATE TABLE activities (id TEXT PRIMARY KEY, status TEXT NOT NULL, data TEXT NOT NULL);
      CREATE UNIQUE INDEX one_activity_draft ON activities ((1)) WHERE status != 'saved';
    `);
    const insert = previous.prepare(
      "INSERT INTO activities VALUES (?, 'saved', ?)",
    );
    for (const [id, data] of [...snapshot, unreadable]) insert.run(id, data);
    previous.close();

    const { openDatabaseAsync } = jest.requireMock("expo-sqlite");
    openDatabaseAsync.mockImplementation(async (name: string) => {
      expect(name).toBe("funrun-private.db");
      const database = new DatabaseSync(path);
      upgraded = database;
      return {
        execAsync: async (sql: string) => database.exec(sql),
        getAllAsync: async (sql: string) => database.prepare(sql).all(),
      };
    });

    const result = await readActivityHistory();
    expect(result.incomplete).toBe(true);
    expect(
      activityFacts(result.activities, "athlete-a").map(({ a }) => a.id),
    ).toEqual([attributed.id, current.id]);
    expect(
      activityFacts(result.activities, "athlete-b").map(({ a }) => a.id),
    ).toEqual([other.id]);
    expect(activityFacts(result.activities, null).map(({ a }) => a.id)).toEqual(
      [guest.id],
    );
    expect(
      activityFacts(result.activities, null, true).map(({ a }) => a.id),
    ).toEqual([unattributed.id]);
    expect(activityFacts(result.activities, "athlete-a", true)).toEqual([]);
    // Transfer still fails explicitly rather than emitting an incomplete backup.
    await expect(history()).rejects.toThrow(SyntaxError);
    expect(
      upgraded?.prepare("SELECT id, data FROM activities ORDER BY id").all(),
    ).toEqual([...snapshot, unreadable].map(([id, data]) => ({ id, data })));
  } finally {
    if (previous.isOpen) previous.close();
    upgraded?.close();
    unlinkSync(path);
    rmdirSync(directory);
  }
});
