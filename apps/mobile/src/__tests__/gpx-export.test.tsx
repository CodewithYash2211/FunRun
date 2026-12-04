import { exportGpx } from "../running/gpx-export.native";
import { buildGpx } from "../running/gpx";
import { type Activity, type Sample, type Segment } from "../running/model";

const mockWrites: { uri: string; content: string }[] = [];
const mockDeletes: string[] = [];
const mockShares: { uri: string; options: unknown }[] = [];
const mockList = jest.fn(() => [] as unknown[]);
const mockWriteImpl: { fn: ((uri: string, content: string) => void) | null } = {
  fn: null,
};
const mockFileBehaviors: Record<
  string,
  { modificationTime?: number; exists?: boolean }
> = {};

jest.mock("expo-file-system", () => {
  class MockFile {
    uri = "";
    name = "";
    constructor(...parts: (string | { uri: string })[]) {
      const last = parts[parts.length - 1];
      const raw = typeof last === "string" ? last : last.uri;
      this.name = raw.includes("/") ? raw.slice(raw.lastIndexOf("/") + 1) : raw;
      this.uri = "file:///mock/cache/" + this.name;
    }
    write(content: string) {
      mockWrites.push({ uri: this.uri, content });
      mockWriteImpl.fn?.(this.uri, content);
    }
    info() {
      const behavior = mockFileBehaviors[this.name] ?? {};
      return { modificationTime: behavior.modificationTime ?? Date.now() };
    }
    get exists() {
      return (mockFileBehaviors[this.name]?.exists ?? true) as boolean;
    }
    delete() {
      mockDeletes.push(this.uri);
    }
  }
  class MockDirectory {
    list() {
      return mockList();
    }
  }
  return {
    File: MockFile,
    Directory: MockDirectory,
    Paths: { cache: new MockDirectory() },
  };
});

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async (uri: string, options: unknown) => {
    mockShares.push({ uri, options });
  }),
}));

import { File } from "expo-file-system";
import * as Sharing from "expo-sharing";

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

function seg(points: Sample[]): Segment {
  return {
    start: points[0]?.timestamp ?? 0,
    end: points.at(-1)?.timestamp,
    points,
  };
}

function savedActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: "7000000000001",
    mode: "Run",
    started: 1000000000000,
    ended: 1000000060000,
    status: "saved",
    segments: [seg([point(19.1, 72.1, 1000000000000)])],
    background: false,
    sync: "local",
    ...overrides,
  };
}

const availability = Sharing.isAvailableAsync as jest.Mock;
const share = Sharing.shareAsync as jest.Mock;

beforeEach(() => {
  mockWrites.length = 0;
  mockDeletes.length = 0;
  mockShares.length = 0;
  mockList.mockReturnValue([]);
  mockWriteImpl.fn = null;
  Object.keys(mockFileBehaviors).forEach(
    (key) => delete mockFileBehaviors[key],
  );
  availability.mockImplementation(async () => true);
  share.mockImplementation(async (uri: string, options: unknown) => {
    mockShares.push({ uri, options });
  });
});

describe("exportGpx (native)", () => {
  test("writes a GPX file and opens the share sheet with GPX metadata", async () => {
    const activity = savedActivity();
    await exportGpx(activity);

    expect(mockWrites).toHaveLength(1);
    const written = mockWrites[0];
    expect(written.uri).toBe(
      "file:///mock/cache/FunRun_Run_20010909T014640Z.gpx",
    );
    expect(written.content).toContain('<gpx version="1.1"');
    expect(written.content).toBe(buildGpx(activity));

    expect(mockShares).toHaveLength(1);
    expect(mockShares[0].uri).toBe(written.uri);
    expect(mockShares[0].options).toEqual({
      mimeType: "application/gpx+xml",
      UTI: "public.xml",
      dialogTitle: "Export FunRun activity",
    });
  });

  test("uses Walk in the filename for walking activities", async () => {
    await exportGpx(savedActivity({ mode: "Walk" }));
    expect(mockWrites[0].uri).toContain("FunRun_Walk_20010909T014640Z.gpx");
  });

  test("throws when sharing is unavailable", async () => {
    availability.mockResolvedValue(false);
    await expect(exportGpx(savedActivity())).rejects.toThrow(
      "File sharing is unavailable",
    );
    expect(mockWrites).toHaveLength(0);
    expect(mockShares).toHaveLength(0);
  });

  test("propagates file write failures without sharing", async () => {
    mockWriteImpl.fn = () => {
      throw new Error("disk full");
    };
    await expect(exportGpx(savedActivity())).rejects.toThrow("disk full");
    expect(mockShares).toHaveLength(0);
  });

  test("serializes concurrent export requests and never shares the wrong activity", async () => {
    const first = savedActivity({ id: "1", started: 1000000000000 });
    const second = savedActivity({ id: "2", started: 1000000600000 });

    await Promise.all([exportGpx(first), exportGpx(second)]);

    expect(mockShares).toHaveLength(2);
    expect(mockShares[0].uri).toBe(
      "file:///mock/cache/FunRun_Run_20010909T014640Z.gpx",
    );
    expect(mockShares[1].uri).toBe(
      "file:///mock/cache/FunRun_Run_20010909T015640Z.gpx",
    );
  });

  test("cleans up stale export files but keeps fresh ones", async () => {
    const now = Date.now();
    const staleName = "FunRun_Run_20200101T000000Z.gpx";
    const freshName = "FunRun_Run_20261130T120000Z.gpx";
    mockFileBehaviors[staleName] = {
      modificationTime: now - 10 * 24 * 3600 * 1000,
    };
    mockFileBehaviors[freshName] = { modificationTime: now - 1000 };
    mockList.mockReturnValue([
      new File("file:///mock/cache/" + staleName),
      new File("file:///mock/cache/" + freshName),
    ]);

    await exportGpx(savedActivity());

    expect(mockDeletes).toHaveLength(1);
    expect(mockDeletes[0]).toContain(staleName);
    expect(mockDeletes).not.toContain(freshName);
  });

  test("cleanup failures do not block the export", async () => {
    mockList.mockImplementation(() => {
      throw new Error("list failed");
    });
    await expect(exportGpx(savedActivity())).resolves.toBeUndefined();
    expect(mockShares).toHaveLength(1);
  });

  test("rejects drafts and unfinished activities before any file work", async () => {
    await expect(
      exportGpx(savedActivity({ status: "recording" })),
    ).rejects.toThrow("Only saved activities");
    expect(mockWrites).toHaveLength(0);
    expect(mockShares).toHaveLength(0);
  });
});
