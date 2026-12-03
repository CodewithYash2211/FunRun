import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";
import * as Updates from "expo-updates";
import {
  checkAppUpdate,
  installAppUpdate,
  useAppUpdateChecks,
} from "../app-updates";
import { pause, started } from "../running/model";
import { holdActivityAction } from "../running/restart-guard";
import { draft } from "../running/storage";

jest.mock("expo-updates", () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
}));
jest.mock("../running/storage", () => ({ draft: jest.fn() }));

const check = jest.mocked(Updates.checkForUpdateAsync);
const fetchUpdate = jest.mocked(Updates.fetchUpdateAsync);
const reload = jest.mocked(Updates.reloadAsync);
const getDraft = jest.mocked(draft);
const manifest = { id: "preview-update" } as Updates.Manifest;
const initialAppState = AppState.currentState;

beforeEach(() => {
  jest.resetAllMocks();
  AppState.currentState = "active";
  getDraft.mockResolvedValue(null);
  check.mockResolvedValue({
    isAvailable: true,
    isRollBackToEmbedded: false,
    manifest,
    reason: undefined,
  });
});

afterEach(() => {
  AppState.currentState = initialAppState;
  jest.restoreAllMocks();
});

test("automatically checks once across close foreground events without downloading or restarting", async () => {
  const listener = jest
    .spyOn(AppState, "addEventListener")
    .mockReturnValue({ remove: jest.fn() });
  const hook = renderHook(() => useAppUpdateChecks());
  const appStateChange = listener.mock.calls[0][1];
  await act(async () => {
    appStateChange("background");
    appStateChange("active");
  });
  expect(check).toHaveBeenCalledTimes(1);
  expect(fetchUpdate).not.toHaveBeenCalled();
  expect(reload).not.toHaveBeenCalled();
  hook.unmount();
});

test.each(["recording", "paused"] as const)(
  "a persisted %s draft blocks the update, including screen-off sessions",
  async (status) => {
    const activity = started("Run", 1_000, true);
    getDraft.mockResolvedValue(
      status === "paused" ? pause(activity, 1_001) : activity,
    );
    await checkAppUpdate();
    await installAppUpdate();
    expect(fetchUpdate).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  },
);

test("countdown and other recording actions block restart before a draft exists", async () => {
  const release = holdActivityAction();
  expect(release).not.toBeNull();
  try {
    await checkAppUpdate();
    await installAppUpdate();
    expect(getDraft).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  } finally {
    release?.();
  }
});

test("a failed draft read or download leaves the app running and allows activity actions", async () => {
  await checkAppUpdate();
  getDraft.mockRejectedValueOnce(new Error("Storage unavailable"));
  await installAppUpdate();
  expect(fetchUpdate).not.toHaveBeenCalled();
  fetchUpdate.mockRejectedValueOnce(new Error("Network unavailable"));
  await installAppUpdate();
  expect(fetchUpdate).toHaveBeenCalledTimes(1);
  expect(reload).not.toHaveBeenCalled();
  const release = holdActivityAction();
  expect(release).not.toBeNull();
  release?.();
});

test("a superseded update requires no restart", async () => {
  await checkAppUpdate();
  fetchUpdate.mockResolvedValue({
    isNew: false,
    isRollBackToEmbedded: false,
    manifest: undefined,
  });
  await installAppUpdate();
  expect(reload).not.toHaveBeenCalled();
});

test("a rollback is staged once, deferred in the background, and applied only with no draft", async () => {
  check.mockResolvedValue({
    isAvailable: false,
    isRollBackToEmbedded: true,
    manifest: undefined,
    reason: undefined,
  });
  fetchUpdate.mockImplementation(async () => {
    expect(holdActivityAction()).toBeNull();
    AppState.currentState = "background";
    return { isNew: false, isRollBackToEmbedded: true, manifest: undefined };
  });
  await checkAppUpdate();
  await installAppUpdate();
  expect(fetchUpdate).toHaveBeenCalledTimes(1);
  expect(reload).not.toHaveBeenCalled();

  AppState.currentState = "active";
  getDraft.mockResolvedValueOnce(started("Walk", 1_000, false));
  await installAppUpdate();
  expect(reload).not.toHaveBeenCalled();

  reload.mockResolvedValue();
  await installAppUpdate();
  expect(fetchUpdate).toHaveBeenCalledTimes(1);
  expect(reload).toHaveBeenCalledTimes(1);
  expect(holdActivityAction()).toBeNull();
});
