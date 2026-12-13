import React, { useMemo } from "react";
import Svg, { Circle, Polyline } from "react-native-svg";
import { useColors } from "../appearance";
import { drawableRouteLines, type Sample } from "./model";
export function RouteInk({
  lines,
  height = 180,
  position,
}: {
  lines: Sample[][];
  height?: number | "100%";
  position?: Pick<Sample, "latitude" | "longitude">;
}) {
  const c = useColors();
  const outline = useMemo(() => {
    const paths = drawableRouteLines(lines),
      points = paths.flat();
    if (!points.length) return;
    const origin = points[0],
      scale = Math.cos((origin.latitude * Math.PI) / 180);
    const project = (p: Pick<Sample, "latitude" | "longitude">) => [
      (((p.longitude - origin.longitude + 540) % 360) - 180) * scale,
      origin.latitude - p.latitude,
    ];
    const [left, top, right, bottom] = points
      .map(project)
      .reduce(
        ([l, t, r, b], [x, y]) => [
          Math.min(l, x),
          Math.min(t, y),
          Math.max(r, x),
          Math.max(b, y),
        ],
        [0, 0, 0, 0],
      );
    const ratio = 160 / Math.max(right - left, bottom - top, 0.000001);
    const xy = (p: Parameters<typeof project>[0]) => {
      const [x, y] = project(p);
      return [
        100 + (x - (left + right) / 2) * ratio,
        90 + (y - (top + bottom) / 2) * ratio,
      ];
    };
    return {
      xy,
      paths: paths.map((line) => line.map((p) => xy(p).join(",")).join(" ")),
    };
  }, [lines]);
  if (!outline) return null;
  const marker = position ? outline.xy(position) : undefined;
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 200 180"
      accessibilityLabel="Recorded route outline"
    >
      {outline.paths.map((line, i) => (
        <Polyline
          key={i}
          points={line}
          fill="none"
          stroke={c.lime}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {marker && (
        <Circle
          cx={marker[0]}
          cy={marker[1]}
          r={5}
          fill={c.aqua}
          stroke={c.ink}
          strokeWidth={2}
        />
      )}
    </Svg>
  );
}
