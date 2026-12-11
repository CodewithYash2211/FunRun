import type { EvidenceStatus } from "@funrun/shared";
import { meters, type Segment, type Sample } from "./model";

// Keep these conservative windows in sync with migration 014. The local
// result is used only for private challenge progress. The server scores play.
export function competitiveMotion(
  segments: Segment[],
): Exclude<EvidenceStatus, "insufficient"> {
  let suspicious = false;
  for (const segment of segments) {
    let previous: Sample | undefined;
    let anchor: Sample | undefined;
    let priorTimestamp = -Infinity;
    let fastWindows = 0,
      veryFastWindows = 0,
      fastSeconds = 0,
      veryFastSeconds = 0,
      abruptSeconds = 0;
    const speeds: number[] = [];
    const resetWindow = () => {
      speeds.length = 0;
      fastSeconds = veryFastSeconds = abruptSeconds = 0;
    };
    for (const fix of segment.rawSamples ?? segment.points) {
      if (
        fix.mocked ||
        !Number.isFinite(fix.timestamp) ||
        fix.timestamp <= priorTimestamp ||
        fix.timestamp < segment.start ||
        fix.timestamp > (segment.end ?? Infinity) ||
        !Number.isFinite(fix.latitude) ||
        Math.abs(fix.latitude) > 90 ||
        !Number.isFinite(fix.longitude) ||
        Math.abs(fix.longitude) > 180
      )
        return "invalid";
      priorTimestamp = fix.timestamp;
      if (
        fix.accuracy === null ||
        !Number.isFinite(fix.accuracy) ||
        fix.accuracy < 0 ||
        fix.accuracy > 15
      ) {
        previous = anchor = undefined;
        fastWindows = veryFastWindows = 0;
        resetWindow();
        continue;
      }
      const dt = previous
        ? (fix.timestamp - previous.timestamp) / 1000
        : Infinity;
      if (
        !previous ||
        !anchor ||
        dt > 5 ||
        Math.abs(fix.longitude - previous.longitude) > 180
      ) {
        previous = anchor = fix;
        fastWindows = veryFastWindows = 0;
        resetWindow();
        continue;
      }
      const speed = meters(previous, fix) / dt;
      const lastSpeed = speeds.at(-1);
      if (lastSpeed !== undefined && Math.abs(speed - lastSpeed) / dt > 4)
        abruptSeconds += dt;
      speeds.push(speed);
      if (speed >= 9) fastSeconds += dt;
      if (speed >= 13) veryFastSeconds += dt;
      const duration = (fix.timestamp - anchor.timestamp) / 1000;
      if (duration >= 6) {
        const lowerSpeed =
          (meters(anchor, fix) - (anchor.accuracy ?? 15) - fix.accuracy) /
          duration;
        speeds.sort((a, b) => a - b);
        const mid = Math.floor(speeds.length / 2);
        const median =
          (speeds[mid] + speeds[Math.floor((speeds.length - 1) / 2)]) / 2;
        const fast =
          speeds.length >= 2 &&
          lowerSpeed >= 7.5 &&
          median >= 9 &&
          fastSeconds * 3 >= duration * 2 &&
          abruptSeconds * 3 <= duration;
        const veryFast =
          speeds.length >= 2 &&
          lowerSpeed >= 12 &&
          median >= 13 &&
          veryFastSeconds * 3 >= duration * 2;
        fastWindows = fast ? fastWindows + 1 : 0;
        veryFastWindows = veryFast ? veryFastWindows + 1 : 0;
        if (fastWindows >= 4 || veryFastWindows >= 2) suspicious = true;
        anchor = fix;
        resetWindow();
      }
      previous = fix;
    }
  }
  return suspicious ? "suspicious" : "valid";
}
