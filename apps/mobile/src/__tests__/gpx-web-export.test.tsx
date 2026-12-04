import { exportGpx } from "../running/gpx-export.web";
import { buildGpx } from "../running/gpx";
import { type Activity, type Sample, type Segment } from "../running/model";

const mockObjectUrls: string[] = [];
const mockRevocations: string[] = [];
const mockAnchors: { href: string; download: string }[] = [];
const mockCreateObjectUrl = jest.fn((_blob: unknown) => {
  const url = "blob:mock-" + mockObjectUrls.length;
  mockObjectUrls.push(url);
  return url;
});
const mockRevokeObjectUrl = jest.fn((url: string) => {
  mockRevocations.push(url);
});

const makeElement = (tag: string) => {
  const anchor =
    tag === "a"
      ? {
          href: "",
          download: "",
          click() {
            mockAnchors.push({ href: this.href, download: this.download });
          },
          remove() {},
        }
      : { remove() {} };
  return anchor;
};

beforeAll(() => {
  (globalThis as Record<string, unknown>).Blob = class {
    parts: unknown[];
    type: string;
    constructor(parts: unknown[], options?: { type?: string }) {
      this.parts = parts;
      this.type = options?.type ?? "";
    }
  };
  (globalThis as Record<string, unknown>).URL = {
    createObjectURL: mockCreateObjectUrl,
    revokeObjectURL: mockRevokeObjectUrl,
  };
  (globalThis as Record<string, unknown>).document = {
    createElement: makeElement,
    body: { appendChild() {} },
  };
});

afterAll(() => {
  jest.useRealTimers();
  delete (globalThis as Record<string, unknown>).URL;
  delete (globalThis as Record<string, unknown>).document;
});

beforeEach(() => {
  jest.useFakeTimers();
  mockObjectUrls.length = 0;
  mockRevocations.length = 0;
  mockAnchors.length = 0;
  mockCreateObjectUrl.mockClear();
  mockRevokeObjectUrl.mockClear();
});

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

describe("exportGpx (web)", () => {
  test("creates a Blob with GPX MIME type", async () => {
    const activity = savedActivity();
    await exportGpx(activity);
    const blob = mockCreateObjectUrl.mock.calls[0][0] as {
      parts: string[];
      type: string;
    };
    expect(blob.type).toBe("application/gpx+xml");
    expect(blob.parts.join("")).toBe(buildGpx(activity));
  });

  test("triggers a download with the sanitized filename", async () => {
    await exportGpx(savedActivity());
    expect(mockAnchors).toHaveLength(1);
    expect(mockAnchors[0].download).toBe("FunRun_Run_20010909T014640Z.gpx");
    expect(mockAnchors[0].href).toBe("blob:mock-0");
  });

  test("revokes the object URL after the download starts", async () => {
    await exportGpx(savedActivity());
    expect(mockRevocations).toHaveLength(0);
    jest.advanceTimersByTime(1001);
    expect(mockRevocations).toEqual(["blob:mock-0"]);
  });

  test("rejects drafts before creating any file", async () => {
    await expect(
      exportGpx(savedActivity({ status: "paused" })),
    ).rejects.toThrow("Only saved activities");
    expect(mockCreateObjectUrl).not.toHaveBeenCalled();
  });
});
