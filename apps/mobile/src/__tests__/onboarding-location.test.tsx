import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import Storage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { router } from "expo-router";
import { Linking, Platform } from "react-native";
import Account from "../../app/account";
import { permissionKey, supabase, useAuth } from "../auth";
import { requestOnboardingLocation } from "../onboarding-location";

jest.mock("expo-location", () => ({
  hasServicesEnabledAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  watchPositionAsync: jest.fn(() => {
    throw new Error("No GPS fix available");
  }),
}));
jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: jest.requireActual("react-native").View,
}));
jest.mock("../BrandLogo", () => ({ BrandLogo: () => null }));
jest.mock("../session", () => ({
  useSession: () => ({ complete: () => {} }),
  useReduceMotion: () => false,
}));
jest.mock("../notification-permission", () => ({
  requestNotificationPermission: jest.fn(),
}));
jest.mock("../auth", () => ({
  permissionKey: (id: string) => `funrun.permission-onboarding.v1.${id}`,
  useAuth: jest.fn(),
  supabase: {
    auth: {
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { display_name: "New Runner" } }),
        }),
      }),
    }),
  },
}));

const owner = "fixture-runner";
const foreground = jest.mocked(Location.requestForegroundPermissionsAsync);
const services = jest.mocked(Location.hasServicesEnabledAsync);
const finish = jest.fn(async (id: string, status: string) => {
  await Storage.multiSet([
    [permissionKey(id), "done"],
    [`funrun.notification-preference.${id}`, status],
  ]);
});
const permission = (
  granted: boolean,
  canAskAgain = true,
  accuracy: "fine" | "coarse" = "fine",
) =>
  ({
    granted,
    canAskAgain,
    status: granted ? "granted" : "denied",
    expires: "never",
    android: { accuracy },
  }) as Location.LocationPermissionResponse;

beforeEach(async () => {
  jest.clearAllMocks();
  foreground.mockReset();
  await Storage.clear();
  services.mockResolvedValue(true);
  foreground.mockResolvedValue(permission(true));
  jest.mocked(useAuth).mockReturnValue({
    session: {
      access_token: "fixture-access",
      refresh_token: "fixture-refresh",
      token_type: "bearer",
      expires_in: 3600,
      user: {
        id: owner,
        aud: "authenticated",
        app_metadata: {},
        user_metadata: {},
        created_at: "2026-12-02T00:00:00Z",
      },
    },
    loading: false,
    gate: "account",
    enterGuest: jest.fn(),
    finishOnboarding: finish,
    forgetDeletedAccount: jest.fn(),
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test.each(["fine", "coarse"] as const)(
  "%s permission completes onboarding without waiting for or starting GPS",
  async (accuracy) => {
    foreground.mockResolvedValue(permission(true, true, accuracy));
    const screen = render(<Account />);
    const allow = await screen.findByRole("button", { name: "Allow location" });
    expect(foreground).not.toHaveBeenCalled();
    act(() => {
      fireEvent.press(allow);
      fireEvent.press(allow);
    });

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(tabs)"));
    expect(foreground).toHaveBeenCalledTimes(1);
    expect(Location.watchPositionAsync).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledWith(owner, "later");
    expect(screen.queryByText("Notification preferences")).toBeNull();

    screen.unmount();
    const restarted = render(<Account />);
    await restarted.findByRole("button", { name: "Save profile" });
    expect(
      restarted.queryByRole("button", { name: "Allow location" }),
    ).toBeNull();
    expect(foreground).toHaveBeenCalledTimes(1);
  },
);

test("a declined permission can be retried or skipped", async () => {
  foreground.mockResolvedValue(permission(false));
  const screen = render(<Account />);
  fireEvent.press(
    await screen.findByRole("button", { name: "Allow location" }),
  );
  await screen.findByText(
    "Location permission was declined. Try again or skip for now.",
  );
  expect(screen.queryByRole("button", { name: "Open Settings" })).toBeNull();
  expect(router.replace).not.toHaveBeenCalled();

  fireEvent.press(screen.getByRole("button", { name: "Skip location" }));
  fireEvent.press(screen.getByRole("button", { name: "Skip notifications" }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(tabs)"));
  expect(await Storage.getItem(permissionKey(owner))).toBe("done");
  expect(foreground).toHaveBeenCalledTimes(1);
});

test("permanently denied permission offers app settings and can be granted on retry", async () => {
  const settings = jest.spyOn(Linking, "openSettings").mockResolvedValue();
  foreground.mockResolvedValueOnce(permission(false, false));
  const screen = render(<Account />);
  fireEvent.press(
    await screen.findByRole("button", { name: "Allow location" }),
  );
  await screen.findByText(
    "Allow location for FunRun in system settings, or skip for now.",
  );
  fireEvent.press(screen.getByRole("button", { name: "Open Settings" }));
  await waitFor(() => expect(settings).toHaveBeenCalledTimes(1));
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Allow location" }),
    ).toBeEnabled(),
  );
  fireEvent.press(screen.getByRole("button", { name: "Allow location" }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(tabs)"));
});

test("disabled Android location services offer the device location settings", async () => {
  jest.replaceProperty(Platform, "OS", "android");
  const settings = jest.spyOn(Linking, "sendIntent").mockResolvedValue();
  services.mockResolvedValue(false);
  const screen = render(<Account />);
  fireEvent.press(
    await screen.findByRole("button", { name: "Allow location" }),
  );
  await screen.findByText(
    "Location services are off. Turn them on in Settings, then try again.",
  );
  fireEvent.press(screen.getByRole("button", { name: "Open Settings" }));
  await waitFor(() =>
    expect(settings).toHaveBeenCalledWith(
      "android.settings.LOCATION_SOURCE_SETTINGS",
    ),
  );
  expect(foreground).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});

test("a stalled native request times out and a retry reuses the same OS prompt", async () => {
  jest.useFakeTimers();
  let respond!: (value: Location.LocationPermissionResponse) => void;
  foreground.mockImplementationOnce(
    () => new Promise((resolve) => (respond = resolve)),
  );
  const first = requestOnboardingLocation();
  await jest.advanceTimersByTimeAsync(30_000);
  await expect(first).resolves.toBe("unavailable");

  const retry = requestOnboardingLocation();
  respond(permission(true));
  await expect(retry).resolves.toBe("granted");
  expect(foreground).toHaveBeenCalledTimes(1);
});

test("registration uses the same confirmation UI for a new or existing address", async () => {
  const original = jest.mocked(useAuth).getMockImplementation()!();
  jest.mocked(useAuth).mockReturnValue({ ...original, session: null });
  const signup = jest.mocked(supabase!.auth.signUp);
  const responses = [
    { data: { user: null, session: null }, error: null },
    {
      data: { user: null, session: null },
      error: { code: "user_already_exists", message: "Private backend detail" },
    },
  ] as Awaited<ReturnType<typeof signup>>[];
  for (const response of responses) {
    signup.mockResolvedValueOnce(response);
    const screen = render(<Account />);
    fireEvent.press(screen.getByRole("button", { name: "Create an account" }));
    fireEvent.changeText(screen.getByLabelText("Email"), "runner@example.test");
    fireEvent.changeText(screen.getByLabelText("Password"), "fixture-password");
    fireEvent.press(screen.getByRole("button", { name: "Register" }));
    await screen.findByRole("button", { name: "Confirm email" });
    expect(screen.queryByText("Private backend detail")).toBeNull();
    screen.unmount();
  }
});
