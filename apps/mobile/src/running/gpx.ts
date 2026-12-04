import { type Activity, type Sample } from "./model";

/**
 * Pure GPX 1.1 serializer for saved FunRun activities.
 *
 * This module has no platform dependencies: it turns a saved `Activity` into
 * a well-formed GPX 1.1 document. File handling lives in `gpx-export.native.ts`
 * and `gpx-export.web.ts`.
 *
 * Conventions:
 * - Only `saved` activities can be exported.
 * - Route points are the stored, accepted `points` of each segment (never raw
 *   samples, never reconstructed data).
 * - Recording segments are preserved. Within a segment, GPS-loss gaps (the
 *   model's `gaps` timestamps) break the track into separate `<trkseg>`
 *   elements so no straight-line connection is drawn across missing coverage.
 * - Elevation is emitted only when present and finite (zero and negative
 *   elevations are valid).
 * - Timestamps are emitted as UTC ISO-8601, exactly as recorded.
 * - No internal identifiers (activity id, owner, gameplay metadata) are exposed.
 */

export const GPX_VERSION = "1.1";
export const GPX_CREATOR = "FunRun (https://github.com/CodewithYash2211/FunRun)";
export const GPX_NAMESPACE = "http://www.topografix.com/GPX/1/1";
export const GPX_XSI_NAMESPACE = "http://www.w3.org/2001/XMLSchema-instance";
export const GPX_SCHEMA_LOCATION =
  "http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd";

/** Error type for user-presentable GPX export failures. */
export class GpxExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GpxExportError";
  }
}

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => XML_ESCAPES[ch]);
}

/** Removes characters that are not legal in XML 1.0 documents. */
function stripInvalidXmlChars(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function formatLatitude(value: number): string {
  if (!Number.isFinite(value) || value < -90 || value > 90) {
    throw new GpxExportError("Activity contains an invalid latitude.");
  }
  return String(value);
}

function formatLongitude(value: number): string {
  if (!Number.isFinite(value) || value < -180 || value > 180) {
    throw new GpxExportError("Activity contains an invalid longitude.");
  }
  return String(value);
}

function formatElevation(value: number): string {
  if (!Number.isFinite(value)) {
    throw new GpxExportError("Activity contains an invalid elevation value.");
  }
  return String(value);
}

function formatIsoTimestamp(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) {
    throw new GpxExportError("Activity contains an invalid recorded timestamp.");
  }
  return new Date(ms).toISOString();
}

/**
 * Returns the series of connected sub-path point lists for one segment.
 * A new sub-path starts after a recorded GPS-loss gap, mirroring the model's
 * line semantics in `statistics()` (see `model.ts`).
 */
function connectedLines(segment: {
  points: Sample[];
  gaps?: number[];
}): Sample[][] {
  const gaps = segment.gaps ? new Set(segment.gaps) : null;
  const lines: Sample[][] = [];
  let line: Sample[] = [];
  let last: Sample | undefined;
  for (const point of segment.points) {
    const seconds = last ? (point.timestamp - last.timestamp) / 1000 : 0;
    const disconnected = gaps ? gaps.has(point.timestamp) : seconds > 30;
    if (last && disconnected) {
      lines.push(line);
      line = [];
    }
    line.push(point);
    last = point;
  }
  if (line.length) lines.push(line);
  return lines;
}

function renderTrackPoint(point: Sample): string {
  const lat = formatLatitude(point.latitude);
  const lon = formatLongitude(point.longitude);
  const elevation =
    point.altitude !== null && point.altitude !== undefined
      ? `<ele>${formatElevation(point.altitude)}</ele>`
      : "";
  const time = `<time>${formatIsoTimestamp(point.timestamp)}</time>`;
  return (
    `    <trkpt lat="${lat}" lon="${lon}">` +
    elevation +
    time +
    "</trkpt>\n"
  );
}

function renderTrackSegments(activity: Activity): {
  xml: string;
  pointCount: number;
} {
  let xml = "";
  let pointCount = 0;
  for (const segment of activity.segments) {
    for (const line of connectedLines(segment)) {
      if (!line.length) continue;
      xml += "  <trkseg>\n";
      for (const point of line) {
        xml += renderTrackPoint(point);
        pointCount += 1;
      }
      xml += "  </trkseg>\n";
    }
  }
  return { xml, pointCount };
}

/**
 * Builds a complete GPX 1.1 document for a saved activity.
 *
 * @throws GpxExportError when the activity is not saved, contains malformed
 * route data, or has no route points to export.
 */
export function buildGpx(activity: Activity): string {
  if (activity.status !== "saved") {
    throw new GpxExportError(
      "Only saved activities can be exported. Finish and save this activity first.",
    );
  }
  const { xml, pointCount } = renderTrackSegments(activity);
  if (pointCount === 0) {
    throw new GpxExportError("This activity has no route points to export.");
  }
  const name = activity.name?.trim();
  const title = name ? escapeXml(stripInvalidXmlChars(name)) : `FunRun ${activity.mode.toLowerCase()}`;
  const type = activity.mode.toLowerCase() === "walk" ? "walking" : "running";
  const startTime = formatIsoTimestamp(activity.started);
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<gpx version="${GPX_VERSION}" creator="${escapeXml(GPX_CREATOR)}" ` +
    `xmlns="${GPX_NAMESPACE}" ` +
    `xmlns:xsi="${GPX_XSI_NAMESPACE}" ` +
    `xsi:schemaLocation="${GPX_SCHEMA_LOCATION}">\n` +
    `  <metadata>\n    <time>${startTime}</time>\n  </metadata>\n` +
    `  <trk>\n` +
    `    <name>${title}</name>\n` +
    `    <type>${type}</type>\n` +
    xml +
    `  </trk>\n` +
    `</gpx>\n`
  );
}
