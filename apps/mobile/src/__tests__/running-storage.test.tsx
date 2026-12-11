import { withActivityDetails } from "../fitness/activity-history";
import { change, draft, history, writeSaved } from "../running/storage.native";
import { finish, save, started } from "../running/model";

jest.mock("expo-sqlite", () => {
  const rows = new Map<string, { status: string; data: string }>();
  const db = {
    execAsync: async () => {},
    getFirstAsync: async (_sql: string, id?: string) =>
      id
        ? (rows.get(id) ?? null)
        : ([...rows.values()].find((row) => row.status !== "saved") ?? null),
    getAllAsync: async () =>
      [...rows.values()].filter((row) => row.status === "saved"),
    runAsync: async (
      sql: string,
      id: string,
      status?: string,
      data?: string,
    ) => {
      if (sql.startsWith("DELETE")) rows.delete(id);
      else if (sql.startsWith("UPDATE") && status)
        rows.set(status, { status: "saved", data: id });
      else if (status && data) rows.set(id, { status, data });
    },
    withExclusiveTransactionAsync: async (fn: (tx: unknown) => Promise<void>) =>
      fn(db),
  };
  return { openDatabaseAsync: async () => db, reset: () => rows.clear() };
});

beforeEach(() => jest.requireMock("expo-sqlite").reset());

test("saved title and private notes persist without changing evidence or allowing cross-account edits", async () => {
  const a = { ...started("Walk", 4000, true), owner: "a" };
  const original = save(finish(a, 7000), "Before");
  await change(() => original);
  const values = { name: "  Morning walk ", notes: " A private note. " };
  await expect(
    writeSaved(a.id, (row) => withActivityDetails(row, "b", false, values)),
  ).rejects.toThrow("unavailable");
  expect((await history()).find((row) => row.id === a.id)?.name).toBe("Before");
  await writeSaved(a.id, (row) => withActivityDetails(row, "a", false, values));
  expect((await history()).find((row) => row.id === a.id)).toEqual({
    ...original,
    name: "Morning walk",
    notes: "A private note.",
  });
});

test("draft recovery, short-run save and cancellation leave real history independent", async () => {
  const a = started("Run", 1000, false);
  await change(() => a);
  expect(await draft()).toEqual(a);
  await change((d) =>
    d ? { ...finish(d, 2000), status: "saved", name: "Short run" } : null,
  );
  expect(await draft()).toBeNull();
  expect(await history()).toEqual([
    expect.objectContaining({ id: a.id, name: "Short run", sync: "local" }),
  ]);
  await change(() => started("Walk", 3000, false));
  await change(() => null);
  expect(await draft()).toBeNull();
  expect(await history()).toHaveLength(1);
});
