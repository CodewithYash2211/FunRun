import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import Svg, { Path, Circle } from "react-native-svg";
import { useAuth } from "../auth";
import { useSocial } from "../social/context";
import { Label } from "../ui";

import { useColors } from "../appearance";
import { activityMilestones, type Fact } from "./model";

export interface Achievement {
  id: string;
  name: string;
  detail: string;
  date?: number;
  progress: number;
  competitive?: boolean;
}
export function useAchievements(facts: Fact[]) {
  const { session, loading } = useAuth();
  const owner = session?.user.id ?? "guest";
  const { social } = useSocial();
  const key = "funrun.achievements.v1." + owner;
  const [archive, setArchive] = useState<{
    key: string;
    dates: Record<string, number>;
  }>();
  const local = activityMilestones(facts);
  useEffect(() => {
    if (loading) return;
    let live = true;
    void Storage.getItem(key)
      .then((raw) => {
        if (live)
          setArchive({
            key,
            dates: raw ? (JSON.parse(raw) as Record<string, number>) : {},
          });
      })
      .catch(() => {
        if (live) setArchive({ key, dates: {} });
      });
    return () => {
      live = false;
    };
  }, [key, loading]);
  const eligible = JSON.stringify(
    Object.fromEntries(
      local.flatMap(({ id, date }) => (date === undefined ? [] : [[id, date]])),
    ),
  );
  useEffect(() => {
    if (archive?.key !== key) return;
    const next = { ...archive.dates };
    let changed = false;
    for (const [id, date] of Object.entries(
      JSON.parse(eligible) as Record<string, number>,
    )) {
      if (next[id] === undefined || date < next[id]) {
        next[id] = date;
        changed = true;
      }
    }
    if (changed) {
      setArchive({ key, dates: next });
      void Storage.setItem(key, JSON.stringify(next)).catch(() => {});
    }
  }, [eligible, key, archive]);
  const c = social?.competitive;
  const parse = (value?: string | null) =>
    value ? Date.parse(value) : undefined;
  const competitive: Achievement[] = [
    {
      id: "ground",
      name: "Ground Breaker",
      detail: "Capture your first verified territory",
      date: parse(c?.first),
      progress: c?.first ? 1 : 0,
    },
    {
      id: "explorer",
      name: "Explorer",
      detail: "Capture five distinct territories",
      date: parse(c?.fifth),
      progress: Math.min(1, (c?.claims ?? 0) / 5),
    },
    {
      id: "guardian",
      name: "Guardian",
      detail: "Successfully defend a territory",
      date: parse(c?.guardian),
      progress: c?.guardian ? 1 : 0,
    },
    {
      id: "conqueror",
      name: "Conqueror",
      detail: "Take ownership after a rival defense window ends",
      date: parse(c?.conqueror),
      progress: c?.conqueror ? 1 : 0,
    },
  ].map((a) => ({ ...a, competitive: true }));
  return [
    ...local.map((a) => {
      const date =
        archive?.key === key ? (archive.dates[a.id] ?? a.date) : a.date;
      return { ...a, date, progress: date !== undefined ? 1 : a.progress };
    }),
    ...competitive,
  ] as Achievement[];
}
const marks = {
  distance: "M10 31h8l4-6 4 3 8-12m-7 1 8-1 1 8",
  consistency: "M13 31h4V22h-4zm8 0h4V16h-4zm8 0h4V11h-4z",
  fitness: "M11 24h6l3-8 4 13 3-5h7",
  territory: "m13 14 16-2 6 8-4 13-14 2-7-12 3-9zm0 14 15-9 7 1",
  defense: "m22 12 11 4v8c0 5-6 9-11 12-5-3-11-7-11-12v-8zm-5 11 4 4 7-8",
  challenge:
    "M15 12h14v7a7 7 0 0 1-14 0zm0 3h-4v5l5 3m13-8h4v5l-5 3m-6 3v8m-6 0h12",
};
export function BadgeEmblem({
  badge,
  size = 48,
}: {
  badge: Achievement;
  size?: number;
}) {
  const c = useColors();
  const family = badge.id.includes(":")
    ? "challenge"
    : badge.id === "guardian"
      ? "defense"
      : badge.competitive
        ? "territory"
        : badge.id === "consistent" || badge.id === "momentum"
          ? "consistency"
          : badge.id === "5k" || badge.id === "10k"
            ? "distance"
            : "fitness";
  const earned = badge.date !== undefined;
  const tint = !earned
    ? c.muted
    : family === "consistency" || family === "defense"
      ? c.aqua
      : family === "challenge"
        ? c.violet
        : c.lime;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      accessibilityLabel={earned ? "Unlocked badge" : "Locked badge"}
    >
      <Path
        d={
          family === "defense" || family === "territory"
            ? "M22 2 40 9v14c0 8-9 15-18 19C13 38 4 31 4 23V9z"
            : "M22 2 38 10l4 12-4 12-16 8-16-8-4-12 4-12z"
        }
        fill={c.elevated}
        stroke={tint}
        strokeWidth={1.7}
      />
      <Circle
        cx={22}
        cy={22}
        r={16}
        fill="none"
        stroke={tint}
        strokeOpacity={0.25}
      />
      <Path
        d={marks[family]}
        stroke={tint}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function Badge({ badge }: { badge: Achievement }) {
  const c = useColors();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingVertical: 6,
      }}
    >
      <BadgeEmblem badge={badge} />
      <View style={{ flex: 1 }}>
        <Label>{badge.name}</Label>
        <Label style={{ color: c.secondary, fontSize: 12 }}>
          {badge.date !== undefined
            ? new Date(badge.date).toLocaleDateString()
            : badge.detail}
        </Label>
      </View>
    </View>
  );
}
