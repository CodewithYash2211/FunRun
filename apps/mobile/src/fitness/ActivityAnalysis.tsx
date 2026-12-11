import React, { useMemo, useState } from "react";
import Svg, { Circle, Polyline } from "react-native-svg";
import { useColors } from "../appearance";
import { Row, Segmented, Surface } from "../consumer";
import { clock, type Activity } from "../running/model";
import { Button, Label } from "../ui";
import { analyzeActivity } from "./activity-analysis";
import { distanceLabel, elevationLabel, paceLabel, type Units } from "./model";
import { RouteReplay } from "./RouteReplay";

function Plot({
  label,
  lines,
  flip = false,
}: {
  label: string;
  lines: { x: number; y: number }[][];
  flip?: boolean;
}) {
  const c = useColors();
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const line of lines)
    for (const { x, y } of line) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  if (!Number.isFinite(minX)) return null;
  const xAt = (x: number) =>
    maxX === minX ? 160 : 8 + ((x - minX) * 304) / (maxX - minX);
  const yAt = (y: number) =>
    maxY === minY
      ? 52
      : 8 + ((flip ? y - minY : maxY - y) * 88) / (maxY - minY);
  return (
    <Svg
      accessibilityLabel={label}
      width="100%"
      height={104}
      viewBox="0 0 320 104"
      preserveAspectRatio="none"
    >
      {lines.map((line, i) =>
        line.length === 1 ? (
          <Circle
            key={i}
            cx={xAt(line[0].x)}
            cy={yAt(line[0].y)}
            r={3}
            fill={c.aqua}
          />
        ) : (
          <Polyline
            key={i}
            points={line.map(({ x, y }) => `${xAt(x)},${yAt(y)}`).join(" ")}
            stroke={c.aqua}
            strokeWidth={2}
            fill="none"
          />
        ),
      )}
    </Svg>
  );
}

export function ActivityAnalysis({
  activity,
  units,
}: {
  activity: Activity;
  units: Units;
}) {
  const data = useMemo(
    () => analyzeActivity(activity, units),
    [activity, units],
  );
  const [paceAxis, setPaceAxis] = useState<"Distance" | "Moving time">(
    "Distance",
  );
  const [showReplay, setShowReplay] = useState(false);
  const [splitLimit, setSplitLimit] = useState(10);
  const {
    elevation,
    paceSeries,
    paceVariation,
    summary,
    fastestSplit,
    splits,
    trace,
  } = data;

  return (
    <>
      <Surface>
        <Label>Splits · {units === "mi" ? "miles" : "kilometers"}</Label>
        {fastestSplit && (
          <Row
            title="Fastest full split"
            value={clock(fastestSplit.movingSeconds)}
            detail={paceLabel(fastestSplit.pace, units)}
          />
        )}
        {!splits.length && <Label>No measured distance for splits.</Label>}
        {splits.slice(0, splitLimit).map((s) => (
          <Row
            key={s.number}
            title={`${s.complete ? "Split" : "Partial split"} ${s.number}`}
            value={clock(s.movingSeconds)}
            detail={`${distanceLabel(s.distanceM, units)} · ${paceLabel(s.pace, units)}${!s.coverageComplete ? " · Limited GPS evidence" : s.continuous ? "" : " · Separate measured sections"}`}
          />
        ))}
        {splits.length > splitLimit && (
          <Button
            label="Show more splits"
            secondary
            onPress={() => setSplitLimit(splitLimit + 15)}
          />
        )}
      </Surface>
      <Surface>
        <Row
          title="Average pace"
          value={paceLabel(summary.averagePace, units)}
        />
        {paceVariation !== null && (
          <Row
            title="Pace variation"
            detail="Range of measured window paces"
            value={paceLabel(paceVariation, units)}
          />
        )}
        {paceSeries.length ? (
          <>
            <Segmented
              options={["Distance", "Moving time"]}
              value={paceAxis}
              onChange={setPaceAxis}
            />
            <Plot
              label={`Pace over ${paceAxis.toLowerCase()}`}
              flip
              lines={paceSeries.map((part) =>
                part.map((p) => ({
                  x: paceAxis === "Distance" ? p.distanceM : p.movingSeconds,
                  y: p.pace,
                })),
              )}
            />
            <Label>
              {paceAxis === "Distance"
                ? distanceLabel(summary.distanceM, units)
                : clock(summary.movingSeconds)}{" "}
              total · Faster pace is higher
            </Label>
          </>
        ) : (
          <Label>Not enough continuous movement for a pace chart.</Label>
        )}
      </Surface>
      <Surface>
        <Label>Elevation</Label>
        {elevation ? (
          <>
            <Row title="Gain" value={elevationLabel(elevation.gainM, units)} />
            <Row title="Loss" value={elevationLabel(elevation.lossM, units)} />
            <Row
              title="Lowest / highest"
              value={`${elevationLabel(elevation.minM, units)} / ${elevationLabel(elevation.maxM, units)}`}
            />
            <Plot
              label="Elevation over distance"
              lines={elevation.profile.map((part) =>
                part.map((p) => ({ x: p.distanceM, y: p.altitudeM })),
              )}
            />
          </>
        ) : (
          <Label>Reliable elevation data is unavailable.</Label>
        )}
      </Surface>
      {trace.lines.some((line) => line.length > 1) &&
        trace.durationSeconds > 0 && (
          <>
            <Button
              label={showReplay ? "Close route replay" : "Replay route"}
              secondary
              onPress={() => setShowReplay(!showReplay)}
            />
            {showReplay && <RouteReplay trace={trace} units={units} />}
          </>
        )}
    </>
  );
}
