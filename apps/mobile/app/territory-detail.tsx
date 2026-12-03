import React, { useMemo } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColors } from "../src/appearance";
import { Notice, Row, Surface } from "../src/consumer";
import { IconAction } from "../src/fitness/ui";
import { usePreferences } from "../src/fitness/preferences";
import { distanceLabel } from "../src/fitness/model";
import { useConquest } from "../src/conquest/context";
import { formatArea, territoryOutline } from "../src/conquest/geometry";
import {
  ChallengeActions,
  ChallengeEditor,
  DefenseCountdown,
} from "../src/conquest/ui";
import RunningMap from "../src/maps/RunningMap";
import { Button, Label, Page } from "../src/ui";

export default function TerritoryDetail() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { actor, home, error, visibleTerritories } = useConquest();
  const {
    prefs: { units },
  } = usePreferences();
  const area =
    home?.territories.find((t) => t.id === id) ??
    home?.challenges.find((t) => t.id === id);
  const mapArea = id ? visibleTerritories?.[id] : undefined;
  const item = useMemo(
    () =>
      area
        ? { ...area, geometry: area.geometry ?? mapArea?.geometry }
        : mapArea,
    [area, mapArea],
  );
  const target = useMemo(
    () => territoryOutline(item?.geometry),
    [item?.geometry],
  );
  const overlays = useMemo(() => (item ? [item] : []), [item]);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Page
        compact
        title={item?.name ?? "Territory details"}
        action={
          <IconAction
            label="Back"
            icon="back"
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace("/(tabs)/arena")
            }
          />
        }
      >
        {item && actor ? (
          <>
            {target ? (
              <View
                style={{ height: 210, overflow: "hidden", borderRadius: 14 }}
              >
                <RunningMap territories={overlays} cameraTarget={target} />
              </View>
            ) : (
              <Notice
                icon="explore"
                title="Boundary preview unavailable"
                detail="Open Explore to load territory boundaries in the map area."
              />
            )}
            <Surface>
              <Row
                icon="you"
                title="Owner"
                value={item.mine ? "You" : item.ownerName}
              />
              <Row
                icon="explore"
                title="Area"
                value={formatArea(item.areaM2, units)}
              />
              <Row
                icon="target"
                title="Attack target"
                value={distanceLabel(item.targetM, units)}
              />
              {item.state === "contested" && item.defenseM !== null && (
                <Row
                  icon="arena"
                  title="Defense target"
                  value={distanceLabel(item.defenseM, units)}
                />
              )}
              {item.lastEligibleM != null && (
                <Row
                  icon="pulse"
                  title="Last eligible distance"
                  value={distanceLabel(item.lastEligibleM, units)}
                />
              )}
              {item.state !== "owned" && (
                <Label>
                  {item.state === "contested"
                    ? "Contested"
                    : "Attack attempt in progress"}
                </Label>
              )}
              {!!item.deadline && (
                <>
                  <Label>{new Date(item.deadline).toLocaleString()}</Label>
                  <DefenseCountdown
                    deadline={item.deadline}
                    label={item.mine ? "to defend" : "remaining"}
                  />
                </>
              )}
            </Surface>
            <Button
              label="View on map"
              secondary
              onPress={() =>
                router.navigate({
                  pathname: "/(tabs)/explore",
                  params: {
                    territory: item.id,
                    ...(target && {
                      focus: [...target.center, target.zoom].join(","),
                    }),
                  },
                })
              }
            />
            <ChallengeActions territory={item} />
            <ChallengeEditor key={item.name + item.targetM} territory={item} />
          </>
        ) : (
          <Notice
            title={
              error ? "Territory unavailable" : "Territory details unavailable"
            }
            detail="Open this territory from Arena or Explore."
          />
        )}
      </Page>
    </SafeAreaView>
  );
}
