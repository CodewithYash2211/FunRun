import React from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { useColors, useGlassColors } from "../appearance";
import { Surface } from "../consumer";
import { distanceLabel, paceLabel, type Units } from "../fitness/model";
import { Avatar } from "../fitness/ui";
import { clock } from "../running/model";
import { tokens } from "../theme";
import { Icon, Label } from "../ui";
import type { SocialHome } from "./context";

export const athleteLabel = (username: string | null) =>
  username ? `@${username}` : undefined;
export const openAthlete = (id: string) =>
  router.push({ pathname: "/athlete", params: { id } });

export function SharedActivity({
  entry,
  units,
  profileLink,
}: {
  entry: SocialHome["feed"][number];
  units: Units;
  profileLink?: boolean;
}) {
  const c = useColors();
  const { glassElevated } = useGlassColors();
  const name = (
    <Label style={{ fontFamily: tokens.font.strong }}>{entry.name}</Label>
  );
  return (
    <Surface style={{ backgroundColor: glassElevated, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Avatar athlete={entry.actor} name={entry.name} size={38} />
        <View style={{ flex: 1, minWidth: 0 }}>
          {profileLink ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View ${entry.name}'s profile`}
              onPress={() => openAthlete(entry.actor)}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              {name}
            </Pressable>
          ) : (
            name
          )}
          <Label style={{ color: c.secondary, fontSize: 12 }}>
            {new Date(entry.at).toLocaleDateString()}
          </Label>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon
          name={entry.mode === "Walk" ? "walk" : "run"}
          color={c.lime}
          size={19}
        />
        <Label
          style={{ flex: 1, fontFamily: tokens.font.display, fontSize: 19 }}
        >
          {entry.title}
        </Label>
      </View>
      <Label
        style={{
          color: c.secondary,
          fontSize: 12,
          borderTopWidth: 1,
          borderColor: c.line,
          paddingTop: 6,
        }}
      >
        {entry.mode} · {distanceLabel(entry.distance, units)} ·{" "}
        {clock(entry.moving)} ·{" "}
        {paceLabel(
          entry.distance > 0 && entry.moving > 0
            ? (entry.moving * 1000) / entry.distance
            : null,
          units,
        )}
      </Label>
    </Surface>
  );
}
