import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Pressable } from "react-native";
import { Label } from "../ui";
import {
  activityEndpoints,
  activityRouteGeometry,
  indiaCenter,
  replayMarker,
  type MapProps,
} from "./running-map-types";
import type { Camera } from "@rnmapbox/maps";
import { territoryFeatures } from "../conquest/geometry";
import { usePreferences } from "../fitness/preferences";
import { mapStyleForAppearance } from "./styles";
import { useColors, useLightAppearance } from "../appearance";

export default function RunningMap({
  lines = [],
  position,
  replayPosition,
  historical,
  territories,
  onTerritory,
  onViewport,
  cameraTarget,
}: MapProps) {
  const { prefs } = usePreferences();
  const c = useColors();
  const styleURL = mapStyleForAppearance(prefs.style, useLightAppearance());
  const token = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;
  const configured = !!token && /^pk\.[\w.-]+$/.test(token);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0);
  const camera = useRef<Camera>(null);
  const firstFocus = useRef(false);
  const appliedTarget = useRef<MapProps["cameraTarget"]>(undefined);
  const lastCamera = useRef<{
    centerCoordinate: number[];
    zoomLevel: number;
    heading: number;
    pitch: number;
  }>(null);
  const [sdk, setSdk] = useState<typeof import("@rnmapbox/maps")>();
  useEffect(() => {
    if (!configured) return;
    try {
      const maps = require("@rnmapbox/maps") as typeof import("@rnmapbox/maps");
      void Promise.resolve(maps.default.setAccessToken(token))
        .then(() => {
          maps.default.setTelemetryEnabled(false);
          setSdk(maps);
        })
        .catch(() => setError("Mapbox could not initialize."));
    } catch {
      setError("Mapbox requires a native development build.");
    }
  }, [configured, token]);
  const latest = position ?? lines[lines.length - 1]?.at(-1);
  useEffect(() => {
    setReady(false);
    setError("");
  }, [styleURL]);
  useEffect(() => {
    if (ready && cameraTarget && appliedTarget.current !== cameraTarget) {
      appliedTarget.current = cameraTarget;
      firstFocus.current = true;
      camera.current?.setCamera({
        centerCoordinate: cameraTarget.center,
        zoomLevel: cameraTarget.zoom,
        animationDuration: 400,
      });
    }
  }, [ready, cameraTarget]);
  const center = latest
    ? ([latest.longitude, latest.latitude] as [number, number])
    : indiaCenter;
  const points = useMemo(() => lines.flat(), [lines]);
  const geometry = useMemo(() => activityRouteGeometry(lines), [lines]);
  const endpoints = useMemo(() => activityEndpoints(lines), [lines]);
  const focus = () => {
    if (historical && points.length > 1) {
      const bounds = points.reduce(
        ([west, south, east, north], p) => [
          Math.min(west, p.longitude),
          Math.min(south, p.latitude),
          Math.max(east, p.longitude),
          Math.max(north, p.latitude),
        ],
        [180, 90, -180, -90],
      );
      if (bounds[0] !== bounds[2] || bounds[1] !== bounds[3]) {
        camera.current?.fitBounds(
          [bounds[2], bounds[3]],
          [bounds[0], bounds[1]],
          48,
          400,
        );
        return;
      }
    }
    camera.current?.setCamera({
      centerCoordinate: center,
      heading: 0,
      zoomLevel: latest ? 15 : 4,
      animationDuration: 400,
    });
  };
  useEffect(() => {
    if (ready && latest && !cameraTarget && !firstFocus.current) {
      firstFocus.current = true;
      focus();
    }
  });
  if (!sdk || error)
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          padding: 24,
          backgroundColor: c.ink,
        }}
      >
        <Label style={{ color: "#07111F" }}>
          {error || (!configured ? "Map unavailable" : "Loading map…")}
        </Label>
        {sdk && error && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setError("");
              setReady(false);
              firstFocus.current = !!lastCamera.current;
              retry(attempt + 1);
            }}
          >
            <Label style={{ color: "#07111F" }}>Retry map</Label>
          </Pressable>
        )}
      </View>
    );
  const { MapView, Camera, ShapeSource, FillLayer, LineLayer, CircleLayer } =
    sdk;
  return (
    <View style={{ flex: 1 }}>
      <MapView
        key={attempt}
        style={{ flex: 1 }}
        styleURL={styleURL}
        attributionEnabled
        logoEnabled
        compassEnabled
        compassPosition={{ top: 60, right: 8 }}
        onCameraChanged={({ properties }) => {
          lastCamera.current = {
            centerCoordinate: properties.center,
            zoomLevel: properties.zoom,
            heading: properties.heading,
            pitch: properties.pitch,
          };
        }}
        scaleBarEnabled={ready}
        scaleBarPosition={{ top: 8, left: 8 }}
        onMapIdle={
          onViewport
            ? ({ properties: { bounds } }) =>
                onViewport([
                  bounds.sw[0],
                  bounds.sw[1],
                  bounds.ne[0],
                  bounds.ne[1],
                ])
            : undefined
        }
        onDidFinishLoadingMap={() => setReady(true)}
        onMapLoadingError={() =>
          setError(
            "Map tiles could not load. Check your connection or try another layer.",
          )
        }
      >
        <Camera
          ref={camera}
          defaultSettings={
            lastCamera.current ?? {
              centerCoordinate: indiaCenter,
              zoomLevel: 4,
            }
          }
        />
        {!!territories?.length && (
          <ShapeSource
            id="territories"
            shape={territoryFeatures(territories)}
            onPress={
              onTerritory
                ? ({ features }) => {
                    const id: unknown = features[0]?.properties?.id;
                    if (typeof id === "string") onTerritory(id);
                  }
                : undefined
            }
          >
            <FillLayer
              id="territory-fill"
              style={{ fillColor: ["get", "color"], fillOpacity: 0.24 }}
            />
            <LineLayer
              id="territory-outline"
              style={{ lineColor: ["get", "outline"], lineWidth: 2 }}
            />
          </ShapeSource>
        )}
        <ShapeSource id={historical ? "history" : "route"} shape={geometry}>
          <LineLayer
            id="activity-line-casing"
            style={{ lineColor: "#FAFCFC", lineWidth: 6, lineCap: "round", lineJoin: "round" }}
          />
          <LineLayer
            id="activity-line"
            style={{
              lineColor: "#087a71",
              lineWidth: 4,
              lineCap: "round",
              lineJoin: "round",
            }}
          />
        </ShapeSource>
        {historical && lines.length > 0 && (
          <ShapeSource id="activity-endpoints" shape={endpoints}>
            <CircleLayer
              id="endpoint-markers"
              style={{
                circleColor: ["get", "color"],
                circleRadius: 5,
                circleStrokeWidth: 2,
                circleStrokeColor: "#07111F",
              }}
            />
          </ShapeSource>
        )}
        {replayPosition && (
          <ShapeSource
            id="replay-position"
            shape={replayMarker(replayPosition)}
          >
            <CircleLayer
              id="replay-marker"
              style={{
                circleColor: "#087a71",
                circleRadius: 7,
                circleStrokeWidth: 2,
                circleStrokeColor: "#fff",
              }}
            />
          </ShapeSource>
        )}
        {latest && !historical && (
          <ShapeSource
            id="current-position"
            shape={{ type: "Point", coordinates: center }}
          >
            <CircleLayer
              id="position"
              style={{
                circleColor: "#087a71",
                circleRadius: 7,
                circleStrokeColor: "#fff",
                circleStrokeWidth: 2,
              }}
            />
          </ShapeSource>
        )}
      </MapView>
      {!ready && (
        <Label
          style={{
            position: "absolute",
            left: 12,
            top: 12,
            color: c.ice,
            backgroundColor: c.navy,
          }}
        >
          Loading map…
        </Label>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Recenter · North"
        onPress={focus}
        style={{
          position: "absolute",
          right: 8,
          top: 8,
          width: 44,
          height: 44,
          borderRadius: 8,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: c.navy,
        }}
      >
        <Label style={{ fontSize: 14, color: c.ice }}>N</Label>
      </Pressable>
    </View>
  );
}
