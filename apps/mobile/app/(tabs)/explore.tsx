import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { BackHandler, Platform, Switch, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import BottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { useReducedMotion } from "react-native-reanimated";
import { Button, Label } from "../../src/ui";

import { useColors, useGlassColors } from "../../src/appearance";
import { territoryPalette, tokens } from "../../src/theme";
import { demoAllowed, useSession } from "../../src/session";
import { DemoMap } from "../../src/maps/DemoMap";
import { demoTerritories, closedTerritory } from "../../src/demo/fixtures";

import { useGame } from "../../src/demo/context";
import { IconAction, Tabs } from "../../src/fitness/ui";
import { usePreferences } from "../../src/fitness/preferences";
import { mapStyles, type MapStyle } from "../../src/maps/styles";
import RunningMap from "../../src/maps/RunningMap";
import { locate, authorizedPosition } from "../../src/running/gps";
import type { Sample } from "../../src/running/model";
import type { TerritoryBounds } from "@funrun/shared";
import {
  TerritoryDetails,
  useViewportTerritories,
} from "../../src/conquest/ui";
export default function Explore() {
  const c = useColors();
  const gc = useGlassColors();
  const { demo, setDemo } = useSession();
  const { prefs, update } = usePreferences();
  const [layers, setLayers] = useState(false);
  const { territory: focusId, focus } = useLocalSearchParams<{
    territory?: string;
    focus?: string;
  }>();
  const cameraTarget = useMemo(() => {
    if (!focus) return;
    const [lon, lat, zoom, extra] = focus.split(",").map(Number);
    if (
      extra !== undefined ||
      ![lon, lat, zoom].every(Number.isFinite) ||
      Math.abs(lon) > 180 ||
      Math.abs(lat) > 85 ||
      zoom < 4 ||
      zoom > 18
    )
      return;
    return { center: [lon, lat] as [number, number], zoom };
  }, [focus]);
  const [position, setPosition] = useState<Sample>();
  const [locationTarget, setLocationTarget] = useState<{
    center: [number, number];
    zoom: number;
  }>();
  const [locationError, setLocationError] = useState("");
  useFocusEffect(
    useCallback(() => {
      if (demo) return;
      let live = true;
      void authorizedPosition()
        .then((value) => {
          if (live && value) setPosition(value);
        })
        .catch(() => {});
      return () => {
        live = false;
      };
    }, [demo]),
  );
  const [selected, setSelected] = useState<string>();
  useEffect(() => {
    if (focusId) {
      setLocationTarget(undefined);
      setSelected(focusId);
      update({ territories: true });
    }
  }, [focusId, focus]);
  const [bounds, setBounds] = useState<TerritoryBounds>();
  const liveTerritories = useViewportTerritories(
    prefs.territories ? bounds : undefined,
  );
  const selectedTerritory = liveTerritories.items.find(
    (t) => t.id === selected,
  );
  const sheet = useRef<BottomSheet>(null);
  const [s] = useGame();
  const [expanded, setExpanded] = useState(false);
  const reduce = useReducedMotion();
  const territory = [...demoTerritories, closedTerritory].find(
    (t) => t.id === selected,
  );
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!selected) return false;
      sheet.current?.close();
      setSelected(undefined);
      return true;
    });
    return () => listener.remove();
  }, [selected]);
  if (!demo)
    return (
      <View style={{ flex: 1, backgroundColor: c.ink }}>
        <View
          style={{
            paddingHorizontal: 14,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Label
            accessibilityRole="header"
            style={{ fontFamily: "SpaceGrotesk_700Bold", fontSize: 24 }}
          >
            Explore
          </Label>
          <View style={{ flexDirection: "row" }}>
            <IconAction
              icon="target"
              label="Show my location"
              onPress={() => {
                setLocationError("");
                void locate()
                  .then((p) => {
                    if (p.accuracy !== null && p.accuracy > 100)
                      setLocationError("Showing an approximate location.");
                    setPosition(p);
                    setLocationTarget({
                      center: [p.longitude, p.latitude],
                      zoom: 15,
                    });
                  })
                  .catch((e) =>
                    setLocationError(
                      e instanceof Error ? e.message : "Location unavailable.",
                    ),
                  );
              }}
            />
            <IconAction
              icon="layers"
              label="Map layers"
              onPress={() => setLayers(!layers)}
            />
          </View>
        </View>
        {layers && (
          <View
            style={{
              paddingHorizontal: 14,
              paddingBottom: 8,
              backgroundColor: gc.glassElevated,
            }}
          >
            <Tabs
              values={Object.keys(mapStyles) as MapStyle[]}
              value={prefs.style}
              onChange={(style) => update({ style })}
            />
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Label>Show territories</Label>
              <Switch
                accessibilityLabel="Show territories"
                value={prefs.territories}
                onValueChange={(territories) => update({ territories })}
              />
            </View>
          </View>
        )}
        {prefs.territories && liveTerritories.items.length > 0 && (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: tokens.space[3],
              rowGap: tokens.space[1],
              paddingHorizontal: tokens.space[4],
              paddingBottom: tokens.space[2],
            }}
          >
            {[
              ["Yours", territoryPalette.owned],
              ["Rival", territoryPalette.rival],
              ["Attack", territoryPalette.attack],
              ["Defense", territoryPalette.defense],
            ].map(([label, color]) => (
              <View
                key={label}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: tokens.space[1],
                }}
              >
                <View
                  style={{
                    height: 8,
                    width: 8,
                    borderColor: color,
                    borderWidth: 2,
                    borderRadius: 4,
                  }}
                />
                <Label style={{ fontSize: 11 }}>{label}</Label>
              </View>
            ))}
          </View>
        )}
        <View style={{ flex: 1 }}>
          <RunningMap
            position={position}
            territories={liveTerritories.items}
            onTerritory={setSelected}
            onViewport={setBounds}
            cameraTarget={locationTarget ?? cameraTarget}
          />
        </View>
        <View style={{ paddingHorizontal: 16 }}>
          {!!locationError && <Label>{locationError}</Label>}
          {liveTerritories.error && <Label>Territories unavailable.</Label>}
          {liveTerritories.needsZoom && (
            <Label>Zoom in to see nearby territories.</Label>
          )}
          {demoAllowed() && (
            <Button
              secondary
              label="Explore the development demo"
              onPress={() => setDemo(true)}
            />
          )}
        </View>
        {prefs.territories && selectedTerritory && (
          <BottomSheet
            ref={sheet}
            key={selectedTerritory.id}
            snapPoints={["50%", "82%"]}
            enableDynamicSizing={false}
            enablePanDownToClose
            onClose={() => setSelected(undefined)}
            backgroundStyle={{ backgroundColor: gc.glassDialog, borderWidth: 1, borderColor: gc.glassEdge }}
            handleIndicatorStyle={{ backgroundColor: c.secondary }}
          >
            <BottomSheetScrollView
              contentContainerStyle={{ padding: 16, gap: 8 }}
            >
              <TerritoryDetails territory={selectedTerritory} />
              <Button
                label="Open territory details"
                onPress={() =>
                  router.push({
                    pathname: "/territory-detail",
                    params: { id: selectedTerritory.id },
                  })
                }
              />
              <Button
                label="Close territory details"
                secondary
                onPress={() => setSelected(undefined)}
              />
            </BottomSheetScrollView>
          </BottomSheet>
        )}
      </View>
    );
  return (
    <View style={{ flex: 1 }}>
      <DemoMap
        selected={selected}
        onSelect={(id) => {
          setSelected(id);
          sheet.current?.snapToIndex(0);
        }}
      />
      <BottomSheet
        ref={sheet}
        index={-1}
        snapPoints={["29%", "75%"]}
        onChange={(i) => setExpanded(i === 1)}
        enableDynamicSizing={false}
        enablePanDownToClose
        animateOnMount={!reduce}
        onClose={() => setSelected(undefined)}
        backgroundStyle={{ backgroundColor: gc.glassDialog, borderWidth: 1, borderColor: gc.glassEdge }}
        handleIndicatorStyle={{ backgroundColor: c.secondary }}
      >
        {territory && (
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 4,
              paddingBottom: 16,
              gap: 2,
            }}
          >
            <Label style={{ color: c.secondary, fontSize: 12 }}>
              {territory === closedTerritory
                ? "Unavailable"
                : s.owned.includes(territory.id)
                  ? "Your territory"
                  : territory.status === "neutral"
                    ? "Unclaimed"
                    : "Rival territory"}{" "}
              · Demo
            </Label>
            <Label
              style={{
                fontSize: 24,
                lineHeight: 28,
                fontFamily: "SpaceGrotesk_700Bold",
              }}
            >
              {territory.name}{" "}
              {territory.challengeDistanceM
                ? territory.challengeDistanceM / 1000 + " km"
                : ""}
            </Label>
            <Button
              disabled={territory.id === closedTerritory.id}
              label={
                territory.id === closedTerritory.id
                  ? "Access closed"
                  : "Preview challenge setup"
              }
              onPress={() => {
                sheet.current?.close();
                router.push({
                  pathname: "/(tabs)/go",
                  params: { territory: territory.id },
                });
              }}
            />
            <Button
              secondary
              label={expanded ? "Collapse details" : "Expand details"}
              onPress={() => {
                setExpanded(!expanded);
                sheet.current?.snapToIndex(expanded ? 0 : 1);
              }}
            />
            {expanded && (
              <Label>
                Owner:{" "}
                {s.owned.includes(territory.id)
                  ? "Practice runner"
                  : territory.status === "rival"
                    ? "Mira"
                    : "Unclaimed"}
                . Distance and route coverage are required. Shield and cooldown
                durations await pilot rules. Stay on public paths.
              </Label>
            )}
            <Button
              secondary
              label="Close details"
              onPress={() => sheet.current?.close()}
            />
          </BottomSheetScrollView>
        )}
      </BottomSheet>
    </View>
  );
}
