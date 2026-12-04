import { type Activity } from "./model";

/**
 * Shared, platform-neutral GPX export helpers. This module intentionally has
 * no `.native` / `.web` siblings so it can be imported safely from platform
 * implementations without re-resolving to themselves.
 */

export const GPX_MIME_TYPE = "application/gpx+xml";

export function gpxFilename(activity: Activity): string {
  const mode = activity.mode === "Walk" ? "Walk" : "Run";
  const stamp = new Date(activity.started)
    .toISOString()
    .slice(0, 19)
    .replace(/[-:]/g, "") + "Z";
  return `FunRun_${mode}_${stamp}.gpx`;
}
