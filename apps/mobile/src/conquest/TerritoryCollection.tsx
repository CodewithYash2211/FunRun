import React from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import Svg, { Path } from "react-native-svg";
import type { GameHome, GameTerritory } from "@funrun/shared";
import { useColors, useGlassColors } from "../appearance";
import { Notice, Row, SectionTitle, Surface } from "../consumer";
import { Label, Icon } from "../ui";
import { tokens } from "../theme";
import { Avatar } from "../fitness/ui";
import { distanceLabel } from "../fitness/model";
import { usePreferences } from "../fitness/preferences";
import { useConquest } from "./context";
import { formatArea, territoryColors, territoryOutline } from "./geometry";
import { DefenseCountdown } from "./ui";
import { useSocial } from "../social/context";
import { openAthlete } from "../social/presentation";

const eventNames = {
  claimed: "Territory captured or expanded",
  challenge_set: "Challenge updated",
  contested: "Attack started",
  defended: "Defense successful",
  transferred: "Ownership transferred",
};

export function TerritoryThumbnail({
  territory,
}: {
  territory: GameTerritory;
}) {
  const c = useColors();
  const outline = territoryOutline(territory.geometry);
  const { color, outline: stroke } = territoryColors(territory);
  return (
    <View
      accessibilityLabel={
        outline ? "Territory boundary" : "Boundary preview unavailable"
      }
      style={{
        width: 64,
        height: 64,
        borderRadius: 10,
        backgroundColor: c.elevated,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {outline ? (
        <Svg width={64} height={64} viewBox="0 0 100 100">
          <Path
            d={outline.path}
            fillRule="evenodd"
            fill={color}
            fillOpacity={0.2}
            stroke={stroke}
            strokeWidth={2.5}
          />
        </Svg>
      ) : (
        <Icon name="explore" color={c.secondary} size={20} />
      )}
    </View>
  );
}

function TerritoryCard({ territory }: { territory: GameTerritory }) {
  const c = useColors();
  const {
    prefs: { units },
  } = usePreferences();
  const { visibleTerritories } = useConquest();
  const item = {
    ...territory,
    geometry:
      territory.geometry ?? visibleTerritories?.[territory.id]?.geometry,
  };
  const defending = item.state === "contested" && item.mine;
  const live = item.state !== "owned";
  const target = defending ? (item.defenseM ?? item.targetM) : item.targetM;
  return (
    <Surface style={{ padding: 9 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.name} territory details`}
        onPress={() =>
          router.push({
            pathname: "/territory-detail",
            params: { id: item.id },
          })
        }
        style={({ pressed }) => [
          { flexDirection: "row", alignItems: "center", gap: 10 },
          pressed && { opacity: 0.72 },
        ]}
      >
        <TerritoryThumbnail territory={item} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Label style={{ fontFamily: tokens.font.strong }} numberOfLines={2}>
            {item.name}
          </Label>
          <Label style={{ fontSize: 12, color: c.secondary }}>
            {formatArea(item.areaM2, units)} · {distanceLabel(target, units)}{" "}
            {defending ? "to defend" : "attack target"}
          </Label>
          {live && (
            <Label style={{ color: c.coral, fontSize: 12 }}>
              {defending
                ? "Defense active"
                : item.state === "contested"
                  ? "Awaiting defense"
                  : "Attack in progress"}
            </Label>
          )}
          {live && !!item.deadline && (
            <>
              <Label style={{ color: c.secondary, fontSize: 12 }}>
                {new Date(item.deadline).toLocaleString()}
              </Label>
              <DefenseCountdown
                deadline={item.deadline}
                label={defending ? "to defend" : "remaining"}
              />
            </>
          )}
        </View>
        <Icon name="chevron" color={c.secondary} size={15} />
      </Pressable>
    </Surface>
  );
}

export function TerritoryCollection({
  home,
  management = false,
  stale = false,
}: {
  home: GameHome;
  management?: boolean;
  stale?: boolean;
}) {
  const c = useColors();
  const {
    prefs: { units },
  } = usePreferences();
  return (
    <>
      <Surface style={{ padding: 18 }}>
        <Label style={{ fontSize: 12, color: c.secondary }}>Area owned</Label>
        <Label
          style={{
            fontFamily: tokens.font.display,
            fontSize: 35,
            lineHeight: 41,
            color: c.lime,
          }}
        >
          {formatArea(home.stats.areaM2, units)}
        </Label>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {[
            { label: "Territories", value: home.stats.count },
            { label: "Attacks", value: home.stats.attacks },
            { label: "Defenses", value: home.stats.defenses },
          ].map(({ label, value }) => (
            <View key={label} style={{ flexBasis: 68, flexGrow: 1 }}>
              <Label
                style={{
                  fontFamily: tokens.font.display,
                  fontSize: 22,
                  lineHeight: 26,
                }}
              >
                {value.toLocaleString()}
              </Label>
              <Label style={{ fontSize: 12, color: c.secondary }}>
                {label}
              </Label>
            </View>
          ))}
        </View>
      </Surface>
      {management && (
        <>
          <SectionTitle title="Active challenges" />
          {home.challenges.length ? (
            home.challenges.map((t) => (
              <TerritoryCard key={t.id} territory={t} />
            ))
          ) : (
            <Notice
              icon={stale ? "info" : "arena"}
              title={
                stale ? "Challenge status unavailable" : "No active challenges"
              }
            />
          )}
        </>
      )}
      <SectionTitle title="My territories" />
      {home.territories.length ? (
        home.territories.map((t) => <TerritoryCard key={t.id} territory={t} />)
      ) : (
        <Notice
          icon="explore"
          title="No saved territory"
          detail={
            stale
              ? "Showing the last available results."
              : "Enable territory capture in GO to claim your first ground."
          }
        />
      )}
      {management && !!home.events.length && (
        <>
          <SectionTitle title="Recent events" />
          {home.events.map((event) => (
            <Row
              key={event.id}
              icon={
                event.kind === "defended"
                  ? "arena"
                  : event.kind === "contested"
                    ? "pulse"
                    : "explore"
              }
              title={eventNames[event.kind]}
              detail={`${event.name} · ${new Date(event.at).toLocaleString()}`}
            />
          ))}
        </>
      )}
    </>
  );
}

export function TerritoryRankings({
  entries,
}: {
  entries: GameHome["leaderboard"];
}) {
  const c = useColors();
  const gc = useGlassColors();
  const {
    prefs: { units },
  } = usePreferences();
  const mine = entries.find((row) => row.mine);
  const leaders =
    entries.length >= 3 ? entries.slice(0, 3) : entries.slice(0, 1);
  const rest = entries.slice(leaders.length);
  return (
    <>
      <SectionTitle
        title="Territory leaderboard"
        detail={
          mine
            ? `Your rank #${mine.rank} · ${formatArea(mine.areaM2, units)}`
            : "You are unranked"
        }
      />
      {!entries.length && (
        <Notice icon="trophy" title="No ranked territories yet" />
      )}
      {!!leaders.length && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 6,
            paddingHorizontal: 1,
          }}
        >
          {leaders.map((entry) => (
            <Surface
              key={entry.rank}
              style={{
                flex: 1,
                minWidth: 0,
                padding: 6,
                alignItems: "center",
                marginTop: entry.rank === 1 ? 0 : 12,
                borderTopColor: entry.rank === 1 ? c.lime : gc.glassBorder,
                borderTopWidth: 2,
              }}
            >
              <Label
                style={{
                  color: c.lime,
                  fontFamily: tokens.font.display,
                  fontSize: 19,
                }}
              >{`#${entry.rank}`}</Label>
              <Avatar
                athlete={entry.avatarAthlete ?? undefined}
                name={entry.name}
                size={40}
              />
              <RankName entry={entry} />
              <Label
                style={{
                  color: c.secondary,
                  textAlign: "center",
                  fontSize: 12,
                }}
              >
                {formatArea(entry.areaM2, units)}
              </Label>
              <Label
                style={{
                  color: c.secondary,
                  textAlign: "center",
                  fontSize: 11,
                }}
              >
                {entry.count} {entry.count === 1 ? "territory" : "territories"}
              </Label>
            </Surface>
          ))}
        </View>
      )}
      {rest.map((entry) => (
        <View
          key={entry.rank}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            minHeight: 60,
            padding: 8,
            borderRadius: 9,
            backgroundColor: entry.mine ? c.elevated : c.ink,
          }}
        >
          <Label
            style={{
              color: c.secondary,
              minWidth: 26,
              fontVariant: ["tabular-nums"],
            }}
          >
            {entry.rank}
          </Label>
          <Avatar
            athlete={entry.avatarAthlete ?? undefined}
            name={entry.name}
            size={34}
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <RankName entry={entry} />
            <Label style={{ color: c.secondary, fontSize: 12 }}>
              {entry.count} {entry.count === 1 ? "territory" : "territories"}
            </Label>
          </View>
          <Label style={{ fontSize: 12, fontVariant: ["tabular-nums"] }}>
            {formatArea(entry.areaM2, units)}
          </Label>
        </View>
      ))}
    </>
  );
}

function RankName({ entry }: { entry: GameHome["leaderboard"][number] }) {
  const c = useColors();
  const { social } = useSocial();
  const authorized =
    entry.avatarAthlete &&
    social?.friends.some((person) => person.id === entry.avatarAthlete);
  const name = (
    <Label
      numberOfLines={2}
      style={{
        color: entry.mine ? c.lime : c.ice,
        fontFamily: tokens.font.strong,
        fontSize: 12,
      }}
    >
      {entry.name}
      {entry.mine ? " (you)" : ""}
    </Label>
  );
  return authorized ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${entry.name}'s profile`}
      onPress={() => openAthlete(entry.avatarAthlete!)}
      style={{ minHeight: 44, justifyContent: "center" }}
    >
      {name}
    </Pressable>
  ) : (
    name
  );
}
