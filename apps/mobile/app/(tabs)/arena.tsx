import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, Label, Page, State, useUiStyles } from "../../src/ui";
import { useSession } from "../../src/session";

import { useColors, useGlassColors } from "../../src/appearance";

import { useGame } from "../../src/demo/context";
import { useConquest } from "../../src/conquest/context";
import { ConquestPractice } from "../../src/conquest/Practice";
import { Segmented } from "../../src/consumer";
import { TerritoryCollection } from "../../src/conquest/TerritoryCollection";
import { TerritoryRankings } from "../../src/conquest/TerritoryRankings";
import { CommunityChallenges } from "../../src/community/CommunityChallenges";

const sections = ["Challenges", "Territories", "Rankings"] as const;
export default function Arena() {
  const c = useColors();
  const gc = useGlassColors();
  const styles = useUiStyles();
  const [s] = useGame();
  const { demo } = useSession();
  const [tab, setTab] = useState<"incoming" | "outgoing">("incoming");
  const [section, setSection] =
    useState<(typeof sections)[number]>("Challenges");
  const params = useLocalSearchParams<{ section?: string }>();
  useEffect(() => {
    if (params.section === "Territories") {
      setSection("Territories");
      router.setParams({ section: undefined });
    }
  }, [params.section]);
  const game = useConquest();
  const home = game.home;
  const defense = home?.challenges.find(
    (territory) => territory.mine && territory.state === "contested",
  );
  return (
    <Page title="Arena" compact glass>
      {!demo ? (
        <>
          <Segmented options={sections} value={section} onChange={setSection} />
          {defense && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open active defenses"
              onPress={() => setSection("Territories")}
              style={{
                minHeight: 48,
                justifyContent: "center",
                padding: 10,
                borderLeftWidth: 3,
                borderColor: c.coral,
                backgroundColor: gc.glassElevated,
              }}
            >
              <Label
                style={{ color: c.coral }}
                accessibilityLiveRegion="polite"
              >
                Territory under attack · {defense.name}
              </Label>
              {defense.deadline && (
                <Label style={styles.muted}>
                  Defend by {new Date(defense.deadline).toLocaleString()}
                </Label>
              )}
            </Pressable>
          )}
          {section === "Challenges" && <CommunityChallenges />}
          {section !== "Challenges" && !game.actor && (
            <State
              kind="empty"
              detail="Sign in to capture territory and join challenges."
            />
          )}
          {section !== "Challenges" && game.actor && !home && (
            <Label>{game.error ?? "Loading territories and challenges…"}</Label>
          )}
          {section !== "Challenges" && home && !!game.error && (
            <Label>{game.error} Showing the last loaded results.</Label>
          )}
          {section === "Territories" && home && (
            <TerritoryCollection home={home} management stale={!!game.error} />
          )}
          {section === "Rankings" && home && (
            <TerritoryRankings entries={home.leaderboard} />
          )}
        </>
      ) : (
        <>
          <ConquestPractice />
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Button
              label="Incoming"
              secondary={tab !== "incoming"}
              onPress={() => setTab("incoming")}
            />
            <Button
              label="Outgoing"
              secondary={tab !== "outgoing"}
              onPress={() => setTab("outgoing")}
            />
          </View>
          {tab === "incoming" ? (
            <View
              style={{
                borderLeftWidth: 3,
                borderColor: c.coral,
                paddingLeft: 20,
                marginVertical: 24,
                gap: 18,
              }}
            >
              <Label style={{ color: c.coral }}>
                {s.defense === "incoming"
                  ? "Incoming attack"
                  : s.defense === "expired"
                    ? "Lost on expiry"
                    : "Defense completed"}
              </Label>
              <Label style={styles.subheading}>The grove</Label>
              <Label>5 km + eligible route coverage</Label>
              <Label style={styles.muted}>
                Practice battle · 24-hour defense window. Inspect the battle to
                defend or simulate expiry.
              </Label>
              <Button
                label="Inspect example battle"
                onPress={() => router.push("/arena-detail")}
              />
            </View>
          ) : s.attack ? (
            <Label>Active attack · East yard · awaiting defense</Label>
          ) : (
            <State
              kind="empty"
              detail="No outgoing example battles. Explore a rival territory to preview its challenge."
            />
          )}
        </>
      )}
      <Button
        secondary
        label="Explore territories"
        onPress={() => router.navigate("/(tabs)/explore")}
      />
    </Page>
  );
}
