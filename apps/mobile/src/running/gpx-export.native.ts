import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { buildGpx } from "./gpx";
import { GPX_MIME_TYPE, gpxFilename } from "./gpx-shared";
import { type Activity } from "./model";

const EXPORT_PREFIX = "FunRun_";
const EXPORT_SUFFIX = ".gpx";
const STALE_EXPORT_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Best-effort sweep of export files older than one week. Files are only
 * removed long after the share sheet has handed them to the receiving app,
 * so sharing is never interrupted. Never fails an export.
 */
function cleanupStaleExports() {
  try {
    const cache = Paths.cache;
    for (const entry of cache.list()) {
      if (!(entry instanceof File)) continue;
      const name = entry.name ?? "";
      if (!name.startsWith(EXPORT_PREFIX) || !name.endsWith(EXPORT_SUFFIX)) {
        continue;
      }
      const modified = entry.info().modificationTime;
      if (typeof modified === "number" && Date.now() - modified > STALE_EXPORT_MS) {
        if (entry.exists) entry.delete();
      }
    }
  } catch {
    // Cleanup is best-effort; an export must never be blocked by it.
  }
}

// Serialize export requests so concurrent taps cannot open multiple share
// sheets or race on temporary files.
let chain: Promise<void> = Promise.resolve();

/**
 * Exports a saved activity as a GPX 1.1 temporary file and opens the native
 * share sheet. The file stays in the cache directory until the stale sweep
 * removes it, so receiving applications always have time to read it.
 */
export async function exportGpx(activity: Activity): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is unavailable on this device.");
  }
  const run = chain.then(async () => {
    const gpx = buildGpx(activity);
    cleanupStaleExports();
    const file = new File(Paths.cache, gpxFilename(activity));
    file.write(gpx);
    await Sharing.shareAsync(file.uri, {
      mimeType: GPX_MIME_TYPE,
      UTI: "public.xml",
      dialogTitle: "Export FunRun activity",
    });
  });
  chain = run.catch(() => {});
  return run;
}
