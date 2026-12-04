import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { ExportButton } from "../running/export-button";
import { ActivityRow } from "../fitness/ui";
import { type Activity, type Sample, type Segment } from "../running/model";

jest.mock("../running/gpx-export", () => ({
  exportGpx: jest.fn(async () => {}),
}));
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    navigate: jest.fn(),
    back: jest.fn(),
    canGoBack: () => false,
    replace: jest.fn(),
  },
}));

import { exportGpx } from "../running/gpx-export";
import { router } from "expo-router";

const gpxExport = exportGpx as jest.Mock;

function point(
  latitude: number,
  longitude: number,
  timestamp: number,
): Sample {
  return {
    latitude,
    longitude,
    timestamp,
    accuracy: 4,
    altitude: null,
    altitudeAccuracy: null,
    speed: null,
  };
}

function savedActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: "7000000000001",
    mode: "Run",
    started: 1000000000000,
    ended: 1000000060000,
    status: "saved",
    segments: [{ start: 1000000000000, end: 1000000060000, points: [point(19.1, 72.1, 1000000000000)] } as Segment],
    background: false,
    sync: "local",
    ...overrides,
  };
}

const units = "km" as const;

const fact = (a: Activity) => ({
  a,
  m: {
    distance: 1000,
    moving: 300,
    elapsed: 320,
    pace: 300,
    currentPace: null,
    gain: null,
    splits: [],
  },
});

beforeEach(() => {
  gpxExport.mockClear();
  (router.push as jest.Mock).mockClear();
});

describe("ExportButton", () => {
  test("renders an accessible export control", () => {
    const view = render(<ExportButton activity={savedActivity()} />);
    expect(view.getByRole("button", { name: "Export activity as GPX" })).toBeTruthy();
  });

  test("exports the activity it was given", async () => {
    const activity = savedActivity();
    const onStatus = jest.fn();
    const view = render(<ExportButton activity={activity} onStatus={onStatus} />);
    fireEvent.press(view.getByRole("button", { name: "Export activity as GPX" }));
    await waitFor(() => expect(gpxExport).toHaveBeenCalledWith(activity));
    expect(onStatus).toHaveBeenCalledWith("GPX exported");
  });

  test("does not run duplicate exports while one is in flight", async () => {
    let release: () => void = () => {};
    gpxExport.mockImplementationOnce(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    const view = render(<ExportButton activity={savedActivity()} />);
    const button = view.getByRole("button", { name: "Export activity as GPX" });
    fireEvent.press(button);
    fireEvent.press(button);
    fireEvent.press(button);
    expect(gpxExport).toHaveBeenCalledTimes(1);
    release();
    await waitFor(() => expect(gpxExport).toHaveBeenCalledTimes(1));
  });

  test("reports failures through onStatus", async () => {
    gpxExport.mockRejectedValueOnce(new Error("sharing unavailable"));
    const onStatus = jest.fn();
    const view = render(<ExportButton activity={savedActivity()} onStatus={onStatus} />);
    fireEvent.press(view.getByRole("button", { name: "Export activity as GPX" }));
    await waitFor(() =>
      expect(onStatus).toHaveBeenCalledWith("sharing unavailable"),
    );
  });
});

describe("ActivityRow export action", () => {
  test("renders the action slot and keeps row navigation intact", () => {
    const activity = savedActivity();
    const view = render(
      <ActivityRow
        item={fact(activity)}
        units={units}
        action={<ExportButton activity={activity} compact />}
      />,
    );
    expect(view.getAllByText("Export GPX")).toHaveLength(1);
    fireEvent.press(view.getByRole("button", { name: "Outdoor run activity details" }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/record",
      params: { saved: activity.id },
    });
  });

  test("renders without an action when none is provided", () => {
    const activity = savedActivity();
    const view = render(<ActivityRow item={fact(activity)} units={units} />);
    expect(view.queryAllByText("Export GPX")).toHaveLength(0);
  });
});
