import { useEffect, useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";
import * as Updates from "expo-updates";
import { holdUpdateRestart } from "./running/restart-guard";
import { draft } from "./running/storage";

type Status =
  | "idle"
  | "checking"
  | "current"
  | "available"
  | "check-failed"
  | "installing"
  | "recording"
  | "install-failed"
  | "downloaded";

let state: { status: Status; candidate: "none" | "remote" | "cached" } = {
  status: "idle",
  candidate: "none",
};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const snapshot = () => state;
const setStatus = (status: Status, candidate = state.candidate) => {
  state = { status, candidate };
  listeners.forEach((listener) => listener());
};

const automaticIntervalMs = 6 * 60 * 60 * 1000;
let lastCheck = -Infinity;
export const appUpdatesEnabled = () =>
  Platform.OS !== "web" && Updates.isEnabled;
const busy = () => state.status === "checking" || state.status === "installing";

export async function checkAppUpdate() {
  if (!appUpdatesEnabled() || busy() || state.candidate === "cached") return;
  lastCheck = Date.now();
  setStatus("checking", "none");
  try {
    const result = await Updates.checkForUpdateAsync();
    if (result.isAvailable || result.isRollBackToEmbedded)
      setStatus("available", "remote");
    else setStatus("current");
  } catch {
    setStatus("check-failed");
  }
}

export async function installAppUpdate() {
  if (!appUpdatesEnabled() || busy() || state.candidate === "none") return;
  if (AppState.currentState !== "active") return;
  const release = holdUpdateRestart();
  if (!release) {
    setStatus("recording");
    return;
  }
  let restarting = false;
  setStatus("installing");
  try {
    // This is the device-wide draft, including paused or screen-off recordings.
    if (await draft()) {
      setStatus("recording");
      return;
    }
    if (state.candidate === "remote") {
      const result = await Updates.fetchUpdateAsync();
      if (!result.isNew && !result.isRollBackToEmbedded) {
        setStatus("current", "none");
        return;
      }
      setStatus("installing", "cached");
    }
    if (AppState.currentState !== "active") {
      setStatus("downloaded");
      return;
    }
    await Updates.reloadAsync();
    restarting = true;
  } catch {
    setStatus("install-failed");
  } finally {
    // Expo resolves reloadAsync just before dispatching the native reload.
    if (!restarting) release();
  }
}

export function useAppUpdateChecks() {
  useEffect(() => {
    if (!appUpdatesEnabled()) return;
    const checkIfDue = () => {
      if (Date.now() - lastCheck >= automaticIntervalMs) void checkAppUpdate();
    };
    if (AppState.currentState === "active") checkIfDue();
    const listener = AppState.addEventListener("change", (appState) => {
      if (appState === "active") checkIfDue();
    });
    return () => listener.remove();
  }, []);
}

export function useAppUpdates() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
