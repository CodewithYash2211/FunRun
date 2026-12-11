import { drawableRouteLines, type Sample } from "../running/model";
import type { TerritoryBounds } from "@funrun/shared";
import type { TerritoryOverlay } from "../conquest/geometry";
export interface MapProps {
  lines?: Sample[][];
  position?: Sample;
  replayPosition?: Pick<Sample, "latitude" | "longitude">;
  historical?: boolean;
  territories?: TerritoryOverlay[];
  onTerritory?: (id: string) => void;
  onViewport?: (bounds: TerritoryBounds) => void;
  cameraTarget?: { center: [number, number]; zoom: number };
}
export function replayMarker(
  position?: MapProps["replayPosition"],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: position
      ? [
          {
            type: "Feature",
            properties: {},
            geometry: {
              type: "Point",
              coordinates: [position.longitude, position.latitude],
            },
          },
        ]
      : [],
  };
}
export const indiaCenter: [number, number] = [79, 22];

export function activityRouteGeometry(
  lines: Sample[][],
): GeoJSON.MultiLineString {
  return {
    type: "MultiLineString",
    coordinates: drawableRouteLines(lines).map((line) =>
      line.map((p) => [p.longitude, p.latitude]),
    ),
  };
}

export function activityEndpoints(
  lines: Sample[][],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const first = lines[0]?.[0],
    last = lines.at(-1)?.at(-1);
  return {
    type: "FeatureCollection",
    features:
      first && last
        ? [first, last].map((p, i) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [p.longitude, p.latitude] },
            properties: { color: i ? "#C7FF4A" : "#35E0C8" },
          }))
        : [],
  };
}
