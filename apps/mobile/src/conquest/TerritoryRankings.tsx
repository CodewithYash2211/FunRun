import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { GameHome } from "@funrun/shared";
import { useColors, useGlassColors } from "../appearance";
import { Notice, SectionTitle, Surface } from "../consumer";
import type { Units } from "../fitness/model";
import { usePreferences } from "../fitness/preferences";
import { Avatar } from "../fitness/ui";
import { useSocial } from "../social/context";
import { openAthlete } from "../social/presentation";
import { tokens } from "../theme";
import { Icon, Label } from "../ui";
import { formatArea } from "./geometry";

type Entry = GameHome["leaderboard"][number];

function territoryCount(entry: Entry) {
  return `${entry.count.toLocaleString()} ${entry.count === 1 ? "territory" : "territories"}`;
}

function RankName({ entry, featured }: { entry: Entry; featured?: boolean }) {
  const c = useColors();
  const { social } = useSocial();
  const athlete = entry.avatarAthlete;
  const authorized =
    athlete && social?.friends.some((person) => person.id === athlete);
  const name = (
    <Label
      style={[
        featured ? styles.leaderName : styles.name,
        entry.mine && { color: c.lime },
      ]}
      numberOfLines={2}
    >
      {entry.name}
      {entry.mine && " · You"}
    </Label>
  );
  return authorized ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${entry.name}'s profile`}
      onPress={() => openAthlete(athlete)}
      style={styles.profileLink}
    >
      {name}
    </Pressable>
  ) : (
    name
  );
}

function Placement({
  entry,
  units,
  featured = false,
}: {
  entry: Entry;
  units: Units;
  featured?: boolean;
}) {
  const c = useColors();
  const gc = useGlassColors();
  return (
    <Surface
      raised={featured}
      style={featured ? styles.feature : styles.placement}
    >
      <View style={featured ? styles.identity : styles.placementTop}>
        <Avatar
          athlete={entry.avatarAthlete ?? undefined}
          name={entry.name}
          size={featured ? 46 : 32}
        />
        {featured && (
          <View style={styles.nameCell}>
            <RankName entry={entry} featured />
          </View>
        )}
        <View style={[styles.rankMedal, { backgroundColor: gc.glassLens }]}>
          {featured && <Icon name="trophy" size={16} color={c.lime} />}
          <Label style={[styles.rankValue, { color: c.lime }]}>
            #{entry.rank}
          </Label>
        </View>
      </View>
      {!featured && <RankName entry={entry} />}
      <View style={[styles.placementStats, featured && styles.featureStats]}>
        <View style={featured && styles.nameCell}>
          <Label style={featured ? styles.featureArea : styles.area}>
            {formatArea(entry.areaM2, units)}
          </Label>
          <Label style={[styles.caption, { color: c.secondary }]}>
            Area owned
          </Label>
        </View>
        <Label style={[styles.caption, { color: c.secondary }]}>
          {territoryCount(entry)}
        </Label>
      </View>
    </Surface>
  );
}

export function TerritoryRankings({ entries }: { entries: readonly Entry[] }) {
  const c = useColors();
  const gc = useGlassColors();
  const {
    prefs: { units },
  } = usePreferences();
  const own = entries.find((entry) => entry.mine);
  const [leader, ...others] = entries;
  const next = others.slice(0, 2);
  const rest = others.slice(2);
  return (
    <>
      <SectionTitle title="Territory leaderboard" />
      <View style={[styles.standing, { borderColor: gc.glassBorder }]}>
        <Label style={styles.name}>
          {own ? `Your rank #${own.rank}` : "You are unranked"}
        </Label>
        {own && (
          <Label style={[styles.caption, { color: c.secondary }]}>
            {formatArea(own.areaM2, units)} · {territoryCount(own)}
          </Label>
        )}
      </View>
      {leader ? (
        <Placement entry={leader} units={units} featured />
      ) : (
        <Notice icon="trophy" title="No ranked territories yet" />
      )}
      {!!next.length && (
        <View style={styles.pair}>
          {next.map((entry) => (
            <Placement key={entry.rank} entry={entry} units={units} />
          ))}
        </View>
      )}
      {!!rest.length && (
        <Surface style={styles.table}>
          <View style={styles.columns}>
            <Label
              style={[
                styles.caption,
                styles.rankColumn,
                { color: c.secondary },
              ]}
            >
              Rank
            </Label>
            <Label
              style={[styles.caption, styles.nameCell, { color: c.secondary }]}
            >
              Athlete
            </Label>
            <Label style={[styles.caption, { color: c.secondary }]}>
              Area owned
            </Label>
          </View>
          {rest.map((entry) => (
            <View
              key={entry.rank}
              style={[
                styles.rankRow,
                { borderTopColor: gc.glassBorder },
                entry.mine && { backgroundColor: c.elevated },
              ]}
            >
              <Label style={[styles.rankColumn, styles.rankValue]}>
                {entry.rank}
              </Label>
              <View style={[styles.identity, styles.nameCell]}>
                <Avatar
                  athlete={entry.avatarAthlete ?? undefined}
                  name={entry.name}
                  size={30}
                />
                <View style={styles.nameCell}>
                  <RankName entry={entry} />
                  <Label style={[styles.caption, { color: c.secondary }]}>
                    {territoryCount(entry)}
                  </Label>
                </View>
              </View>
              <Label style={[styles.area, styles.rowArea]}>
                {formatArea(entry.areaM2, units)}
              </Label>
            </View>
          ))}
        </Surface>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  standing: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    columnGap: 10,
    rowGap: 4,
    paddingBottom: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  feature: { padding: 16, gap: 12 },
  featureStats: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  pair: { flexDirection: "row", gap: 8 },
  placement: { flex: 1, minWidth: 0, padding: 10, gap: 10 },
  placementTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  placementStats: { gap: 3 },
  identity: { flexDirection: "row", alignItems: "center", gap: 7 },
  rankMedal: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: tokens.radius.pill,
  },
  nameCell: { flex: 1, minWidth: 0 },
  profileLink: { minHeight: 44, justifyContent: "center" },
  name: { fontFamily: tokens.font.strong, fontSize: 13, lineHeight: 18 },
  leaderName: { fontFamily: tokens.font.display, fontSize: 19, lineHeight: 23 },
  caption: { fontSize: 12, lineHeight: 17 },
  rankValue: {
    fontFamily: tokens.font.strong,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  featureArea: {
    fontFamily: tokens.font.display,
    fontSize: 32,
    lineHeight: 36,
    fontVariant: ["tabular-nums"],
  },
  area: {
    fontFamily: tokens.font.strong,
    fontSize: 14,
    lineHeight: 19,
    fontVariant: ["tabular-nums"],
  },
  table: { padding: 6, gap: 0 },
  columns: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  rankColumn: { width: 32 },
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    padding: 8,
    gap: 8,
    minHeight: 58,
  },
  rowArea: { textAlign: "right", maxWidth: "34%" },
});
