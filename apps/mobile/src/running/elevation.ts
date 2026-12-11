import type { RouteStep, Sample } from "./model";

export type ElevationPoint = { distanceM: number; altitudeM: number };
export type Elevation = {
  gainM: number;
  lossM: number;
  minM: number;
  maxM: number;
  profile: ElevationPoint[][];
};

function reliable(
  sample: Sample,
): sample is Sample & { altitude: number; altitudeAccuracy: number } {
  return (
    !sample.mocked &&
    sample.altitude !== null &&
    Number.isFinite(sample.altitude) &&
    sample.altitudeAccuracy !== null &&
    Number.isFinite(sample.altitudeAccuracy) &&
    sample.altitudeAccuracy >= 0 &&
    sample.altitudeAccuracy <= 10
  );
}

export function elevationTracker(includeProfile = false) {
  let result: Elevation | null = null;
  let anchor:
    { distance: number; altitude: number; accuracy: number } | undefined;
  let line: ElevationPoint[] | undefined;
  return {
    add(
      {
        previous,
        sample,
        reliable: reliableEdge,
        distanceM,
        movingSeconds,
      }: RouteStep,
      totalM: number,
    ) {
      if (
        !previous ||
        !reliableEdge ||
        distanceM <= 0 ||
        movingSeconds <= 0 ||
        !reliable(previous) ||
        !reliable(sample)
      ) {
        anchor = line = undefined;
        return;
      }
      result ??= {
        gainM: 0,
        lossM: 0,
        minM: previous.altitude,
        maxM: previous.altitude,
        profile: [],
      };
      result.minM = Math.min(result.minM, previous.altitude, sample.altitude);
      result.maxM = Math.max(result.maxM, previous.altitude, sample.altitude);
      if (includeProfile) {
        if (!line) {
          line = [
            { distanceM: totalM - distanceM, altitudeM: previous.altitude },
          ];
          result.profile.push(line);
        }
        line.push({ distanceM: totalM, altitudeM: sample.altitude });
      }
      anchor ??= {
        distance: totalM - distanceM,
        altitude: previous.altitude,
        accuracy: previous.altitudeAccuracy,
      };
      const change = sample.altitude - anchor.altitude;
      if (
        totalM - anchor.distance >= 8 &&
        Math.abs(change) >=
          Math.max(3, anchor.accuracy, sample.altitudeAccuracy)
      ) {
        if (change > 0) result.gainM += change;
        else result.lossM -= change;
        anchor = {
          distance: totalM,
          altitude: sample.altitude,
          accuracy: sample.altitudeAccuracy,
        };
      }
    },
    result: () => result,
  };
}
