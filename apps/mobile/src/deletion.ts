import Storage from "@react-native-async-storage/async-storage";
import { removeAccountActivities } from "./running/storage";

const markerKey = "funrun.account-deletion.v1";
const deletedAccounts = new Set<string>();
export const wasDeletedOnDevice = (actor: string) => deletedAccounts.has(actor);
export type DeletionMarker = {
  actor: string;
  receipt: string;
  confirmed?: true;
};
export async function pendingDeletion(): Promise<DeletionMarker | undefined> {
  const saved = await Storage.getItem(markerKey);
  if (!saved) return;
  const value = JSON.parse(saved) as DeletionMarker;
  if (typeof value.actor === "string" && /^[0-9a-f]{64}$/.test(value.receipt))
    return value;
}
export const saveDeletion = (value: DeletionMarker) =>
  Storage.setItem(markerKey, JSON.stringify(value));
export const clearDeletion = () => Storage.removeItem(markerKey);

export async function requestDeletion(
  operation: "availability" | "prepare" | "start" | "resume" | "cancel",
  options: {
    token?: string;
    receipt?: string;
    password?: string;
    confirmation?: string;
    signal?: AbortSignal;
  } = {},
): Promise<{ state: string; receipt?: string }> {
  const { token, signal, ...fields } = options;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { state: "disabled" };
  const request = new AbortController();
  const cancel = () => request.abort();
  const timer = setTimeout(cancel, 20000);
  if (signal?.aborted) cancel();
  signal?.addEventListener("abort", cancel);
  try {
    const response = await fetch(
      `${url.replace(/\/$/, "")}/functions/v1/delete-account`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: key,
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify({ operation, ...fields }),
        signal: request.signal,
      },
    );
    const value = await response.json();
    if (typeof value.state === "string") return value;
    return { state: "unavailable" };
  } catch {
    return { state: "unavailable" };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

export async function removeAccountCaches(actor: string) {
  deletedAccounts.add(actor);
  await removeAccountActivities(actor);
  const keys = await Storage.getAllKeys();
  const scoped = new Set(
    [
      "funrun.inbox.v1.",
      "funrun.achievements.v1.",
      "funrun.community.v1.",
      "funrun.community-cache.v1.",
      "funrun.capture.v1.",
      "funrun.profile-name.",
      "funrun.permission-onboarding.v1.",
      "funrun.notification-preference.",
    ].map((prefix) => prefix + actor),
  );
  await Storage.multiRemove(
    keys.filter(
      (key) =>
        scoped.has(key) ||
        key.startsWith(`funrun.claim.v1.${actor}.`) ||
        key.startsWith(`funrun.fitness-goals.v1.user.${actor}.`),
    ),
  );
}
