import * as Location from "expo-location";
import { Linking, Platform } from "react-native";

export type LocationSettings = "settings-required" | "services-disabled";
type LocationConsent =
  "granted" | "denied" | "browser-denied" | "unavailable" | LocationSettings;

const permissionTimeoutMs = 30_000;
let pendingNativePermission: Promise<LocationConsent> | undefined;

async function requestNativePermission(): Promise<LocationConsent> {
  if (!(await Location.hasServicesEnabledAsync())) return "services-disabled";
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.granted) return "granted";
  return permission.canAskAgain ? "denied" : "settings-required";
}

export async function requestOnboardingLocation(): Promise<LocationConsent> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const controller = new AbortController();
  try {
    const deadline = new Promise<LocationConsent>((resolve) => {
      timeout = setTimeout(() => resolve("unavailable"), permissionTimeoutMs);
    });
    if (Platform.OS === "web")
      return await Promise.race([
        requestBrowserPermission(controller.signal),
        deadline,
      ]);

    // A retry after a timeout should still share any open OS permission prompt.
    pendingNativePermission ??= requestNativePermission().finally(() => {
      pendingNativePermission = undefined;
    });
    return await Promise.race([pendingNativePermission, deadline]);
  } catch {
    return "unavailable";
  } finally {
    clearTimeout(timeout);
    controller.abort();
  }
}

async function requestBrowserPermission(
  signal: AbortSignal,
): Promise<LocationConsent> {
  if (typeof navigator === "undefined" || !navigator.geolocation)
    return "unavailable";
  const geolocation = navigator.geolocation;
  const permission = await navigator.permissions
    ?.query({ name: "geolocation" })
    .catch(() => undefined);
  if (signal.aborted) return "unavailable";
  if (permission?.state === "granted") return "granted";
  if (permission?.state === "denied") return "browser-denied";

  // A browser requires a geolocation call to show its prompt. Observe the
  // permission change so onboarding can finish before a position is available.
  let watch: number | undefined;
  let cleanup: (() => void) | undefined;
  try {
    return await new Promise<LocationConsent>((resolve) => {
      const changed = () => {
        if (permission?.state === "granted") resolve("granted");
        if (permission?.state === "denied") resolve("browser-denied");
      };
      const abort = () => resolve("unavailable");
      cleanup = () => {
        permission?.removeEventListener("change", changed);
        signal.removeEventListener("abort", abort);
      };
      permission?.addEventListener("change", changed);
      signal.addEventListener("abort", abort, { once: true });
      watch = geolocation.watchPosition(
        () => resolve("granted"),
        (error) => resolve(error.code === 1 ? "browser-denied" : "granted"),
        { timeout: 5_000 },
      );
    });
  } finally {
    cleanup?.();
    if (watch !== undefined) geolocation.clearWatch(watch);
  }
}

export async function openOnboardingLocationSettings(reason: LocationSettings) {
  if (reason === "services-disabled" && Platform.OS === "android") {
    try {
      await Linking.sendIntent("android.settings.LOCATION_SOURCE_SETTINGS");
      return;
    } catch {
      // Some Android devices do not expose this intent. Open app settings.
    }
  }
  await Linking.openSettings();
}
