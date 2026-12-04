import { buildGpx } from "./gpx";
import { GPX_MIME_TYPE, gpxFilename } from "./gpx-shared";
import { type Activity } from "./model";

/**
 * Exports a saved activity as a GPX 1.1 file through the browser download
 * flow (Blob → object URL → temporary anchor). The object URL is revoked
 * after the download has had a chance to start.
 */
export async function exportGpx(activity: Activity): Promise<void> {
  const gpx = buildGpx(activity);
  const blob = new Blob([gpx], { type: GPX_MIME_TYPE });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = gpxFilename(activity);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
