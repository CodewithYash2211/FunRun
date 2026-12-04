import { buildGpx, GpxExportError } from "../running/gpx";
import { type Activity, type Sample, type Segment } from "../running/model";

function point(
  latitude: number,
  longitude: number,
  timestamp: number,
  options: Partial<Sample> = {},
): Sample {
  return {
    latitude,
    longitude,
    timestamp,
    accuracy: 4,
    altitude: null,
    altitudeAccuracy: null,
    speed: null,
    ...options,
  };
}

function seg(points: Sample[], gaps?: number[]): Segment {
  return {
    start: points[0]?.timestamp ?? 0,
    end: points.at(-1)?.timestamp,
    points,
    gaps,
  };
}

function savedRun(overrides: Partial<Activity> = {}): Activity {
  return {
    id: "7000000000001",
    mode: "Run",
    started: 1000000000000,
    ended: 1000000060000,
    status: "saved",
    segments: [
      seg([
        point(19.1234567, 72.8765432, 1000000000000),
        point(19.1235, 72.8766, 1000000005000),
        point(19.1236, 72.8767, 1000000010000),
      ]),
    ],
    background: false,
    sync: "local",
    ...overrides,
  };
}

describe("buildGpx", () => {
  test("emits a GPX 1.1 document with namespaces and creator", () => {
    const xml = buildGpx(savedRun());
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(true);
    expect(xml).toContain('<gpx version="1.1"');
    expect(xml).toContain('creator="FunRun (https://github.com/CodewithYash2211/FunRun)"');
    expect(xml).toContain('xmlns="http://www.topografix.com/GPX/1/1"');
    expect(xml).toContain(
      'xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd"',
    );
    expect(xml.endsWith("</gpx>\n")).toBe(true);
  });

  test("writes metadata start time in UTC ISO-8601", () => {
    const xml = buildGpx(savedRun());
    expect(xml).toContain("<metadata>\n    <time>2001-09-09T01:46:40.000Z</time>\n  </metadata>");
  });

  test("writes running type and default name", () => {
    const xml = buildGpx(savedRun());
    expect(xml).toContain("<name>FunRun run</name>");
    expect(xml).toContain("<type>running</type>");
  });

  test("writes walking type for walking activities", () => {
    const xml = buildGpx(savedRun({ mode: "Walk" }));
    expect(xml).toContain("<name>FunRun walk</name>");
    expect(xml).toContain("<type>walking</type>");
  });

  test("uses the user-provided activity name when present", () => {
    const xml = buildGpx(savedRun({ name: "Morning 5K" }));
    expect(xml).toContain("<name>Morning 5K</name>");
  });

  test("serializes coordinates with full stored precision", () => {
    const xml = buildGpx(savedRun());
    expect(xml).toContain('<trkpt lat="19.1234567" lon="72.8765432">');
  });

  test("emits UTC timestamps for every point", () => {
    const xml = buildGpx(savedRun());
    expect(xml).toContain("<time>2001-09-09T01:46:40.000Z</time>");
    expect(xml).toContain("<time>2001-09-09T01:46:45.000Z</time>");
    expect(xml).toContain("<time>2001-09-09T01:46:50.000Z</time>");
  });

  test("preserves stored point order", () => {
    const xml = buildGpx(savedRun());
    const first = xml.indexOf("19.1234567");
    const second = xml.indexOf("19.1235");
    const third = xml.indexOf("19.1236");
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);
  });

  test("emits one trkseg per recording segment", () => {
    const a = savedRun({
      segments: [
        seg([point(19.1, 72.1, 1000000000000), point(19.11, 72.11, 1000000005000)]),
        seg([point(19.2, 72.2, 1000000020000), point(19.21, 72.21, 1000000025000)]),
      ],
    });
    const xml = buildGpx(a);
    expect(xml.match(/<trkseg>/g)).toHaveLength(2);
  });

  test("splits a segment at GPS-loss gaps instead of connecting across them", () => {
    const a = savedRun({
      segments: [
        seg(
          [
            point(19.1, 72.1, 1000000000000),
            point(19.11, 72.11, 1000000005000),
            point(19.5, 72.5, 1000000600000),
            point(19.51, 72.51, 1000000605000),
          ],
          [1000000600000],
        ),
      ],
    });
    const xml = buildGpx(a);
    const segments = xml.match(/<trkseg>[\s\S]*?<\/trkseg>/g) ?? [];
    expect(segments).toHaveLength(2);
    expect(segments[0]).toContain("19.1");
    expect(segments[0]).not.toContain("19.5");
    expect(segments[1]).toContain("19.5");
    expect(segments[1]).not.toContain("19.1");
  });

  test("emits elevation only when present and finite", () => {
    const withEle = savedRun({
      segments: [
        seg([
          point(19.1, 72.1, 1000000000000, { altitude: 42.5 }),
          point(19.11, 72.11, 1000000005000),
        ]),
      ],
    });
    const xml = buildGpx(withEle);
    expect(xml).toContain("<ele>42.5</ele>");
    expect(xml).not.toContain("<ele>42.5</ele><ele>");
  });

  test("treats zero and negative elevation as valid", () => {
    const xml = buildGpx(
      savedRun({
        segments: [
          seg([
            point(19.1, 72.1, 1000000000000, { altitude: 0 }),
            point(19.11, 72.11, 1000000005000, { altitude: -12.25 }),
          ]),
        ],
      }),
    );
    expect(xml).toContain("<ele>0</ele>");
    expect(xml).toContain("<ele>-12.25</ele>");
  });

  test("keeps element order inside trkpt (ele before time)", () => {
    const xml = buildGpx(
      savedRun({
        segments: [
          seg([
            point(19.1, 72.1, 1000000000000, { altitude: 12 }),
            point(19.11, 72.11, 1000000005000, { altitude: 13 }),
          ]),
        ],
      }),
    );
    expect(xml).toContain(
      '<trkpt lat="19.1" lon="72.1"><ele>12</ele><time>2001-09-09T01:46:40.000Z</time></trkpt>',
    );
  });

  test("escapes XML special characters in activity names", () => {
    const xml = buildGpx(savedRun({ name: 'A&B <Run> "fast" \'one\'' }));
    expect(xml).toContain("<name>A&amp;B &lt;Run&gt; &quot;fast&quot; &apos;one&apos;</name>");
  });

  test("preserves unicode activity names", () => {
    const xml = buildGpx(savedRun({ name: "भाग 5K – morning ☀" }));
    expect(xml).toContain("<name>भाग 5K – morning ☀</name>");
  });

  test("strips XML-invalid control characters from names", () => {
    const xml = buildGpx(savedRun({ name: "Hi\u0001you\u0008!" }));
    expect(xml).toContain("<name>Hiyou!</name>");
  });

  test("rejects unsaved activities", () => {
    expect(() => buildGpx(savedRun({ status: "finishing" }))).toThrow(
      GpxExportError,
    );
    expect(() => buildGpx(savedRun({ status: "recording" }))).toThrow(
      GpxExportError,
    );
  });

  test("rejects activities with no route points", () => {
    expect(() => buildGpx(savedRun({ segments: [] }))).toThrow(GpxExportError);
    expect(() =>
      buildGpx(savedRun({ segments: [seg([])] })),
    ).toThrow(GpxExportError);
  });

  test("rejects malformed coordinates", () => {
    expect(() =>
      buildGpx(
        savedRun({
          segments: [seg([point(NaN, 72.1, 1000000000000)])],
        }),
      ),
    ).toThrow(GpxExportError);
    expect(() =>
      buildGpx(
        savedRun({
          segments: [seg([point(19.1, Infinity, 1000000000000)])],
        }),
      ),
    ).toThrow(GpxExportError);
    expect(() =>
      buildGpx(
        savedRun({
          segments: [seg([point(91, 72.1, 1000000000000)])],
        }),
      ),
    ).toThrow(GpxExportError);
  });

  test("rejects invalid timestamps", () => {
    expect(() =>
      buildGpx(
        savedRun({
          segments: [seg([point(19.1, 72.1, Number.NaN)])],
        }),
      ),
    ).toThrow(GpxExportError);
    expect(() =>
      buildGpx(
        savedRun({
          segments: [seg([point(19.1, 72.1, -5)])],
        }),
      ),
    ).toThrow(GpxExportError);
  });

  test("rejects non-finite elevation", () => {
    expect(() =>
      buildGpx(
        savedRun({
          segments: [
            seg([point(19.1, 72.1, 1000000000000, { altitude: Infinity })]),
          ],
        }),
      ),
    ).toThrow(GpxExportError);
  });

  test("handles a large but valid activity", () => {
    const points: Sample[] = Array.from({ length: 5000 }, (_, i) =>
      point(19 + i * 0.000001, 72 + i * 0.000001, 1000000000000 + i * 1000),
    );
    const xml = buildGpx(savedRun({ segments: [seg(points)] }));
    expect(xml.match(/<trkpt /g)).toHaveLength(5000);
  });

  test("does not expose internal identifiers or owner metadata", () => {
    const xml = buildGpx(
      savedRun({ id: "7000000000001", owner: "actor-123" }),
    );
    expect(xml).not.toContain("7000000000001");
    expect(xml).not.toContain("actor-123");
    expect(xml).not.toContain("gameplay");
    expect(xml).not.toContain("owner");
  });
});
