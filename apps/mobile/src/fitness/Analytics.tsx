import React, { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { useColors, useGlassColors } from "../appearance";
import {
  Notice,
  ProgressTrack,
  Row,
  SectionTitle,
  Segmented,
  Surface,
} from "../consumer";
import { formatArea } from "../conquest/geometry";
import { clock } from "../running/model";
import { tokens } from "../theme";
import { Button, Label, type IconName } from "../ui";
import {
  distanceLabel,
  fitness,
  elevationLabel,
  metersPerUnit,
  paceLabel,
  periods,
  periodComparison,
  totals,
  type Fact,
  type Period,
  type Units,
} from "./model";
import { IconAction, Metric } from "./ui";
import { personalBests, recordDistances } from "./personal-records";

function DistanceChart({
  series,
  units,
}: {
  series: { label: string; value: number }[];
  units: Units;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const [index, setIndex] = useState(0);
  const selected = Math.min(series.length - 1, index);
  const point = series[selected];
  const stepUnit = metersPerUnit(units);
  const limit = Math.max(
    stepUnit,
    Math.ceil(Math.max(...series.map((p) => p.value), 0) / stepUnit) * stepUnit,
  );
  const labelEvery = series.length > 15 ? 7 : series.length > 8 ? 3 : 1;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <View style={{ height: 108, justifyContent: "space-between" }}>
          {[limit, limit / 2, 0].map((value) => (
            <Label
              key={value}
              style={{ fontSize: 10, lineHeight: 12, color: c.secondary }}
            >
              {String(Number((value / stepUnit).toFixed(1)))}
            </Label>
          ))}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View
            accessible
            accessibilityLabel={series
              .map((p) => p.label + " " + distanceLabel(p.value, units))
              .join(", ")}
            style={{
              height: 108,
              flexDirection: "row",
              alignItems: "flex-end",
              gap: 2,
              borderBottomWidth: 1,
              borderColor: gc.glassBorder,
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: "50%",
                borderTopWidth: 1,
                borderColor: gc.glassBorder,
              }}
            />
            {series.map((p, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: Math.max(2, (106 * p.value) / limit),
                  backgroundColor:
                    i === selected
                      ? p.value
                        ? c.lime
                        : c.secondary
                      : p.value
                        ? c.aqua
                        : gc.glassBorder,
                  borderTopLeftRadius: 3,
                  borderTopRightRadius: 3,
                }}
              />
            ))}
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginTop: 3,
            }}
          >
            {series
              .filter((_, i) => i % labelEvery === 0)
              .map((p, i) => (
                <Label
                  key={i}
                  style={{ fontSize: 9, lineHeight: 12, color: c.secondary }}
                >
                  {p.label}
                </Label>
              ))}
          </View>
        </View>
      </View>
      {point && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <IconAction
            label="Previous chart point"
            icon="back"
            onPress={() => setIndex(Math.max(0, selected - 1))}
          />
          <Label
            accessibilityLiveRegion="polite"
            style={{ color: c.secondary, fontSize: 12 }}
          >
            {point.label} · {distanceLabel(point.value, units)}
          </Label>
          <IconAction
            label="Next chart point"
            icon="arrow"
            onPress={() => setIndex(Math.min(series.length - 1, selected + 1))}
          />
        </View>
      )}
    </View>
  );
}

export function Analytics({
  facts,
  units,
  largest,
  goalsAvailable = true,
}: {
  facts: Fact[];
  units: Units;
  largest?: number;
  goalsAvailable?: boolean;
}) {
  const c = useColors();
  const [period, setPeriod] = useState<Period>("Week");
  const [comparisonRange, setComparisonRange] = useState<
    "Full previous" | "Same elapsed time"
  >("Full previous");
  const view = fitness(facts, period);
  const rec = useMemo(() => personalBests(facts), [facts]);
  const comparison =
    period === "Week" || period === "Month"
      ? periodComparison(facts, period)
      : undefined;
  const compareSameTime = comparisonRange === "Same elapsed time";
  const baseline = compareSameTime ? comparison?.elapsed : comparison;
  const run = totals(view.selected.filter((v) => v.a.mode === "Run"));
  const walk = totals(view.selected.filter((v) => v.a.mode === "Walk"));
  const metrics = [
    ["Moving time", clock(view.moving)],
    [
      view.runs && view.walks ? "Combined avg. pace" : "Average pace",
      paceLabel(view.pace, units),
    ],
    ["Activities", String(view.count)],
    ["Active days", String(view.activeDays)],
    ["Elapsed time", clock(view.elapsed)],
    ...(view.gain === null
      ? []
      : [["Elevation gain", elevationLabel(view.gain, units)]]),
  ];
  const recordRows: { label: string; value: string; icon: IconName }[] = [
    ...(rec.longestM > 0
      ? [
          {
            label: "Longest activity",
            value: distanceLabel(rec.longestM, units),
            icon: "trophy" as const,
          },
        ]
      : []),
    ...(rec.longestRunM > 0
      ? [
          {
            label: "Longest run",
            value: distanceLabel(rec.longestRunM, units),
            icon: "run" as const,
          },
        ]
      : []),
    ...(rec.longestWalkM > 0
      ? [
          {
            label: "Longest walk",
            value: distanceLabel(rec.longestWalkM, units),
            icon: "walk" as const,
          },
        ]
      : []),
    ...(rec.averageRunPace !== null
      ? [
          {
            label: "Fastest average run pace",
            value: paceLabel(rec.averageRunPace, units),
            icon: "clock" as const,
          },
        ]
      : []),
    ...(rec.longestElapsedSeconds > 0
      ? [
          {
            label: "Longest elapsed activity",
            value: clock(rec.longestElapsedSeconds),
            icon: "clock" as const,
          },
        ]
      : []),
    ...(rec.bestWeekM > 0
      ? [
          {
            label: "Best weekly distance",
            value: distanceLabel(rec.bestWeekM, units),
            icon: "calendar" as const,
          },
        ]
      : []),
    ...(rec.bestMonthM > 0
      ? [
          {
            label: "Best monthly distance",
            value: distanceLabel(rec.bestMonthM, units),
            icon: "calendar" as const,
          },
        ]
      : []),
    ...recordDistances.flatMap(({ label }) =>
      (["Run", "Walk"] as const).flatMap((mode) => {
        const seconds = rec.times[label][mode];
        return seconds === null
          ? []
          : [
              {
                label: `Fastest ${label} ${mode.toLowerCase()}`,
                value: clock(seconds),
                icon: "pulse" as const,
              },
            ];
      }),
    ),
    ...(largest
      ? [
          {
            label: "Largest verified capture",
            value: formatArea(largest, units),
            icon: "arena" as const,
          },
        ]
      : []),
  ];
  return (
    <>
      <Segmented options={periods} value={period} onChange={setPeriod} />
      {goalsAvailable && (
        <Button
          label="Personal goals"
          secondary
          onPress={() => router.push("/fitness-goals")}
        />
      )}
      <Surface
        style={{ padding: 16, borderTopColor: c.lime, borderTopWidth: 2 }}
      >
        <Label style={{ color: c.secondary, fontSize: 12 }}>
          {view.dateLabel}
        </Label>
        <Label
          style={{
            fontFamily: tokens.font.display,
            fontSize: 40,
            lineHeight: 46,
            fontVariant: ["tabular-nums"],
          }}
        >
          {distanceLabel(view.distance, units)}
        </Label>
        <Label style={{ color: c.secondary, fontSize: 12 }}>
          {view.count
            ? "Distance (" + units + ")"
            : "No saved activities in this period"}
        </Label>
        <DistanceChart key={period} series={view.series} units={units} />
      </Surface>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {metrics.map(([label, value]) => (
          <Surface
            key={label}
            style={{ flexBasis: "47%", flexGrow: 1, padding: 11 }}
          >
            <Metric label={label} value={value} />
          </Surface>
        ))}
      </View>
      {comparison && (
        <Surface>
          <Segmented
            options={["Full previous", "Same elapsed time"]}
            value={comparisonRange}
            onChange={setComparisonRange}
          />
          <Label>
            {compareSameTime
              ? `This ${period.toLowerCase()} to date vs the same elapsed time last ${period.toLowerCase()}`
              : `This ${period.toLowerCase()} to date vs previous full ${period.toLowerCase()}`}
          </Label>
          {!baseline && (
            <Label>
              The previous period was shorter. A comparison at the same elapsed
              time is unavailable.
            </Label>
          )}
          {baseline?.changes.map(({ metric, percent }) => {
            const label = {
              distance: "Distance",
              count: "Activities",
              moving: "Moving time",
              activeDays: "Active days",
            }[metric];
            const format = (value: number) =>
              metric === "distance"
                ? distanceLabel(value, units)
                : metric === "moving"
                  ? clock(value)
                  : String(value);
            return (
              <Row
                key={metric}
                title={label}
                value={format(comparison.current[metric])}
                detail={`Previous ${format(baseline.previous[metric])}${percent === null ? "" : ` · ${Math.round(percent) > 0 ? "+" : ""}${Math.round(percent)}%`}`}
              />
            );
          })}
          {baseline &&
            (["run", "walk"] as const).map((mode) => {
              const current = comparison.current[mode],
                previous = baseline.previous[mode];
              return (
                <Row
                  key={mode}
                  title={mode === "run" ? "Runs" : "Walks"}
                  value={`${current.count} · ${distanceLabel(current.distance, units)}`}
                  detail={`Previous ${previous.count} · ${distanceLabel(previous.distance, units)} · ${clock(previous.moving)} moving`}
                />
              );
            })}
        </Surface>
      )}
      {!!view.count && (
        <>
          <SectionTitle title="Run and Walk" />
          <Surface>
            <ProgressTrack
              fraction={run.count / view.count}
              label="Share of activities that are runs"
            />
            <Row
              title="Runs"
              icon="run"
              detail={run.count ? clock(run.moving) + " moving" : undefined}
              value={run.count + " · " + distanceLabel(run.distance, units)}
            />
            <Row
              title="Walks"
              icon="walk"
              detail={walk.count ? clock(walk.moving) + " moving" : undefined}
              value={walk.count + " · " + distanceLabel(walk.distance, units)}
            />
          </Surface>
        </>
      )}
      {!!recordRows.length && (
        <>
          <SectionTitle title="All-time personal records" />
          {recordRows.map((row) => (
            <Row
              key={row.label}
              title={row.label}
              value={row.value}
              icon={row.icon}
            />
          ))}
        </>
      )}
      <SectionTitle title="Activity consistency" />
      {facts.length ? (
        <Surface>
          <Label>
            {view.currentStreak} day streak · Best {view.longestStreak}
          </Label>
          <Label style={{ color: c.secondary, fontSize: 12 }}>
            Last 35 days
          </Label>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
            {view.calendar.map((day) => (
              <Pressable
                key={day.date}
                accessible
                accessibilityRole="button"
                disabled={!day.active}
                onPress={() =>
                  router.push({
                    pathname: "/local-history",
                    params: { date: day.key },
                  })
                }
                accessibilityLabel={
                  day.date + (day.active ? " active" : " no activity")
                }
                style={{
                  width: "12%",
                  height: 15,
                  borderRadius: 3,
                  backgroundColor: day.active ? c.lime : c.line,
                }}
              />
            ))}
          </View>
        </Surface>
      ) : (
        <Notice
          icon="calendar"
          title="Your calendar starts with your first activity"
        />
      )}
    </>
  );
}
