import { useState } from "react";
import { ActivityIndicator, Pressable } from "react-native";
import { useColors } from "../appearance";
import { Label } from "../ui";
import { exportGpx } from "./gpx-export";
import type { Activity } from "./model";

/**
 * A small export control for saved activities.
 *
 * - Serializes and shares the activity via the platform export module.
 * - Guards against repeated taps while an export is in flight.
 * - Reports outcome through `onStatus` so screens can surface feedback in
 *   their own message area; the compact row variant stays silent.
 */
export function ExportButton({
  activity,
  compact = false,
  onStatus,
}: {
  activity: Activity;
  compact?: boolean;
  onStatus?: (message: string | null) => void;
}) {
  const c = useColors();
  const [busy, setBusy] = useState(false);

  const press = async () => {
    if (busy) return;
    setBusy(true);
    onStatus?.(null);
    try {
      await exportGpx(activity);
      onStatus?.("GPX exported");
    } catch (error) {
      onStatus?.(error instanceof Error ? error.message : "GPX export failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={compact ? "Export GPX" : "Export activity as GPX"}
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={() => void press()}
      style={{
        minWidth: compact ? 64 : undefined,
        minHeight: 48,
        paddingHorizontal: compact ? 12 : 18,
        borderWidth: 1,
        borderColor: c.line,
        borderRadius: 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        opacity: busy ? 0.6 : 1,
      }}
    >
      {busy ? (
        <ActivityIndicator color={c.ice} size="small" />
      ) : (
        <Label
          style={{
            color: c.ice,
            fontSize: compact ? 13 : 15,
          }}
        >
          {compact ? "Export GPX" : "Export GPX"}
        </Label>
      )}
    </Pressable>
  );
}
