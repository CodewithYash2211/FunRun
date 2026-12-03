import React from "react";
import { View } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { useColors } from "../appearance";
import { ProgressTrack, Surface } from "../consumer";
import {
  activityFacts,
  activityMilestones,
  distanceLabel,
  paceLabel,
  type Units,
} from "../fitness/model";
import { Metric } from "../fitness/ui";
import { useFitness } from "../fitness/use-fitness";
import { useReduceMotion } from "../session";
import { tokens } from "../theme";
import { Icon, Label } from "../ui";
import { clock, type Activity, type statistics } from "./model";

function EarnedFromActivity({ activity }: { activity: Activity }) {
  const { owner, facts, loaded } = useFitness();
  const c = useColors();
  if (!loaded) return null;
  const items = [
    ...facts.filter((f) => f.a.id !== activity.id),
    ...activityFacts([activity], owner),
  ].sort((a, b) => b.a.started - a.a.started);
  const earned = activityMilestones(items).filter(
    (badge) => badge.date === activity.started,
  );
  return earned.length ? (
    <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
      <Icon name="trophy" size={18} color={c.lime} />
      <Label style={{ flex: 1, color: c.lime, fontSize: 13 }}>
        {earned.map((badge) => badge.name).join(" · ")}
      </Label>
    </View>
  ) : null;
}

export function CompletionMetrics({
  activity,
  result,
  units,
  archive,
}: {
  activity: Activity;
  result: ReturnType<typeof statistics>;
  units: Units;
  archive: boolean;
}) {
  const c = useColors();
  const reduced = useReduceMotion();
  const goal = activity.goal;
  const progress = goal
    ? goal.unit === "km"
      ? result.distance / (goal.value * 1000)
      : result.moving / (goal.value * 60)
    : undefined;
  return (
    <Animated.View
      entering={FadeIn.duration(180).reduceMotion(
        reduced ? ReduceMotion.Always : ReduceMotion.System,
      )}
    >
      <Surface
        style={{ borderTopWidth: 2, borderTopColor: c.lime, padding: 16 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <Icon name="check" color={c.lime} size={18} />
          <Label style={{ color: c.lime, fontSize: 12 }}>
            {activity.status === "saved"
              ? "Activity saved"
              : `${activity.mode} complete`}
          </Label>
        </View>
        <Label
          style={{
            fontFamily: tokens.font.display,
            fontSize: 41,
            lineHeight: 48,
            fontVariant: ["tabular-nums"],
          }}
        >
          {distanceLabel(result.distance, units)}
        </Label>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 9 }}>
          <Metric label="Moving time" value={clock(result.moving)} />
          <Metric
            label="Avg. pace"
            value={paceLabel(
              result.distance >= 25 && result.moving >= 5 ? result.pace : null,
              units,
            )}
          />
          {result.gain !== null && (
            <Metric
              label="Elevation gain"
              value={Math.round(result.gain) + " m"}
            />
          )}
        </View>
        <Label style={{ color: c.secondary, fontSize: 12 }}>
          {clock(result.elapsed)} elapsed ·{" "}
          {new Date(activity.started).toLocaleString()}
        </Label>
        {progress !== undefined && (
          <>
            <Label>{progress >= 1 ? "Goal reached" : "Goal progress"}</Label>
            <ProgressTrack label="Goal progress" fraction={progress} />
          </>
        )}
        {activity.status === "saved" && !archive && (
          <EarnedFromActivity activity={activity} />
        )}
      </Surface>
    </Animated.View>
  );
}
