import type { Activity } from "./model";
import { activityOwner } from "../fitness/model";

let connection: Promise<IDBDatabase> | undefined;
function database() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(Error("Browser storage is unavailable."));
      return;
    }
    const request = indexedDB.open("funrun-private-activities", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("activities");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(Error("Could not open browser activity storage."));
  }).catch((error) => {
    connection = undefined;
    throw error;
  }));
}
async function read<T>(
  query: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const req = query(
      db.transaction("activities", "readonly").objectStore("activities"),
    );
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(Error("Could not read browser activities."));
  });
}
export async function draft(): Promise<Activity | null> {
  return (await read((store) => store.get("draft"))) ?? null;
}
export async function history(): Promise<Activity[]> {
  const rows: Activity[] = await read((store) => store.getAll());
  return rows
    .filter((row) => row.status === "saved")
    .sort((a, b) => b.started - a.started);
}

export async function readActivityHistory() {
  return { activities: await history(), incomplete: false };
}

export async function insertRestored(activities: Activity[]) {
  const db = await database();
  return new Promise<number>((resolve, reject) => {
    const tx = db.transaction("activities", "readwrite");
    const store = tx.objectStore("activities");
    let inserted = 0;
    tx.oncomplete = () => resolve(inserted);
    tx.onabort = () => reject(Error("Could not restore local activities."));
    for (const a of activities) {
      const key = "saved:" + a.id;
      const existing = store.getKey(key);
      existing.onsuccess = () => {
        if (existing.result !== undefined) return;
        const added = store.add(a, key);
        added.onsuccess = () => inserted++;
      };
    }
  });
}
export async function removeAccountActivities(owner: string) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("activities", "readwrite");
    const cursor = tx.objectStore("activities").openCursor();
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(Error("Could not remove local activities."));
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      if (row.value && activityOwner(row.value as Activity) === owner)
        row.delete();
      row.continue();
    };
  });
}
export async function writeSaved(
  id: string,
  update: (activity: Activity) => Activity | null,
) {
  const db = await database(),
    key = "saved:" + id;
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("activities", "readwrite"),
      store = tx.objectStore("activities");
    const query = store.get(key);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(Error("Could not update activity."));
    query.onsuccess = () => {
      try {
        const activity: Activity | undefined = query.result;
        if (!activity || activity.status !== "saved")
          throw Error("Activity is unavailable.");
        const next = update(activity);
        if (next) store.put(next, key);
        else store.delete(key);
      } catch {
        tx.abort();
      }
    };
  });
}
export async function change(
  update: (a: Activity | null) => Activity | null,
): Promise<Activity | null> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("activities", "readwrite");
    const store = tx.objectStore("activities");
    const request = store.get("draft");
    let result: Activity | null = null;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () =>
      reject(Error("Could not update browser activity storage."));
    request.onsuccess = () => {
      try {
        const existing: Activity | null = request.result ?? null;
        result = update(existing);
        if (result === existing) return;
        if (result?.status === "saved") {
          store.put(result, "saved:" + result.id);
          store.delete("draft");
        } else if (result) store.put(result, "draft");
        else store.delete("draft");
      } catch {
        tx.abort();
      }
    };
  });
}
