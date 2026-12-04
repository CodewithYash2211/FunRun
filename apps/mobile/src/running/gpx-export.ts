import { type Activity } from "./model";

/**
 * Shared GPX export surface and platform-agnostic helpers.
 *
 * Platform export implementations live in `gpx-export.native.ts` and
 * `gpx-export.web.ts`; this base module mirrors the repository's
 * `storage.ts` / `gps.ts` platform-split convention and is never used at
 * runtime (Metro resolves the platform-specific sibling).
 */

export { GPX_MIME_TYPE, gpxFilename } from "./gpx-shared";

/** @throws {Error} on platforms without a GPX export implementation. */
export async function exportGpx(_activity: Activity): Promise<void> {
  throw new Error("GPX export is unavailable in this environment.");
}
