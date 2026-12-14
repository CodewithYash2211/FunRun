import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Label } from "../ui";
import {
  activityEndpoints,
  activityRouteGeometry,
  indiaCenter,
  replayMarker,
  type MapProps,
} from "./running-map-types";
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
  onViewport,
  onTerritory,
  cameraTarget,
}: MapProps) {
  const { prefs } = usePreferences();
  const c = useColors();
  const styleURL = mapStyleForAppearance(prefs.style, useLightAppearance());
  const requestedStyle = useRef(styleURL);
  requestedStyle.current = styleURL;
  const appliedStyle = useRef("");
  const appliedTarget = useRef<MapProps["cameraTarget"]>(undefined);
  const cameraSnapshot = useRef<{
    center: mapboxgl.LngLat;
    zoom: number;
    bearing: number;
    pitch: number;
  }>(undefined);
  const token = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const callbacks = useRef({ onViewport, onTerritory });
  callbacks.current = { onViewport, onTerritory };
  const focused = useRef(false);
  const [status, set] = useState<"loading" | "ready" | "error">("loading");
  const [limited, setLimited] = useState(false);
  const [attempt, retry] = useState(0);
  const [styleVersion, setStyleVersion] = useState(0);
  useEffect(() => {
    if (!token?.startsWith("pk.") || !element.current) return;
    set("loading");
    setLimited(false);
    focused.current = false;
    let instance: mapboxgl.Map;
    try {
      instance = new mapboxgl.Map({
        container: element.current,
        accessToken: token,
        style: requestedStyle.current,
        ...(cameraSnapshot.current ?? { center: indiaCenter, zoom: 3.5 }),
        collectResourceTiming: false,
        performanceMetricsCollection: false,
      });
    } catch {
      set("error");
      return;
    }
    map.current = instance;
    appliedStyle.current = requestedStyle.current;
    instance.addControl(new mapboxgl.NavigationControl(), "top-right");
    instance.addControl(
      new mapboxgl.ScaleControl({ maxWidth: 80, unit: "metric" }),
      "bottom-left",
    );
    const viewport = () => {
      cameraSnapshot.current = {
        center: instance.getCenter(),
        zoom: instance.getZoom(),
        bearing: instance.getBearing(),
        pitch: instance.getPitch(),
      };
      const bounds = instance.getBounds();
      if (bounds)
        callbacks.current.onViewport?.([
          bounds.getWest(),
          bounds.getSouth(),
          bounds.getEast(),
          bounds.getNorth(),
        ]);
    };
    instance.on("moveend", viewport);
    instance.on("error", ({ error }) => {
      if ("status" in error && error.status === 429) setLimited(true);
    });
    instance.on("click", "territory-fill", ({ features }) => {
      const id: unknown = features?.[0]?.properties?.id;
      if (typeof id === "string") callbacks.current.onTerritory?.(id);
    });
    instance.on("style.load", () => {
      instance.addSource("territories", {
        type: "geojson",
        data: territoryFeatures([]),
      });
      instance.addLayer({
        id: "territory-fill",
        type: "fill",
        source: "territories",
        paint: { "fill-color": ["get", "color"], "fill-opacity": 0.24 },
      });
      instance.addLayer({
        id: "territory-outline",
        type: "line",
        source: "territories",
        paint: { "line-color": ["get", "outline"], "line-width": 2 },
      });
      instance.addSource("run", {
        type: "geojson",
        data: { type: "MultiLineString", coordinates: [] },
      });
      instance.addLayer({
        id: "run-casing",
        type: "line",
        source: "run",
        paint: { "line-color": "#FAFCFC", "line-width": 6 },
      });
      instance.addLayer({
        id: "run",
        type: "line",
        source: "run",
        paint: { "line-color": "#087a71", "line-width": 4 },
      });
      instance.addSource("activity-endpoints", {
        type: "geojson",
        data: activityEndpoints([]),
      });
      instance.addLayer({
        id: "endpoint-markers",
        type: "circle",
        source: "activity-endpoints",
        paint: {
          "circle-color": ["get", "color"],
          "circle-radius": 5,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#07111F",
        },
      });
      instance.addSource("replay-position", {
        type: "geojson",
        data: replayMarker(),
      });
      instance.addLayer({
        id: "replay-marker",
        type: "circle",
        source: "replay-position",
        paint: {
          "circle-color": "#087a71",
          "circle-radius": 7,
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fff",
        },
      });
      setStyleVersion((v) => v + 1);
      set("ready");
      viewport();
    });
    const resize = new ResizeObserver(() => instance.resize());
    resize.observe(element.current);
    return () => {
      resize.disconnect();
      map.current = null;
      instance.remove();
    };
  }, [token, attempt]);
  useEffect(() => {
    if (map.current && appliedStyle.current !== styleURL) {
      set("loading");
      setLimited(false);
      appliedStyle.current = styleURL;
      try {
        map.current.setStyle(styleURL, {
          diff: false,
          localFontFamily: undefined,
          localIdeographFontFamily: undefined,
        });
      } catch {
        set("error");
      }
    }
  }, [styleURL]);
  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(
      () => set((old) => (old === "loading" ? "error" : old)),
      15000,
    );
    return () => clearTimeout(timer);
  }, [status, styleURL, attempt]);
  useEffect(() => {
    if (status === "ready") {
      (
        map.current?.getSource("territories") as
          mapboxgl.GeoJSONSource | undefined
      )?.setData(territoryFeatures(territories ?? []));
    }
  }, [status, territories, styleVersion]);
  useEffect(() => {
    if (status === "ready")
      (
        map.current?.getSource("replay-position") as
          mapboxgl.GeoJSONSource | undefined
      )?.setData(replayMarker(replayPosition));
  }, [status, styleVersion, replayPosition]);
  const last = position ?? lines.at(-1)?.at(-1);
  const focus = () => {
    if (historical && lines.some((l) => l.length > 1)) {
      const bounds = new mapboxgl.LngLatBounds();
      for (const line of lines)
        for (const p of line) bounds.extend([p.longitude, p.latitude]);
      map.current?.fitBounds(bounds, { padding: 35, maxZoom: 16 });
      return;
    }
    map.current?.easeTo({
      center: last ? [last.longitude, last.latitude] : indiaCenter,
      zoom: last ? 15 : 3.5,
      bearing: 0,
      pitch: 0,
    });
  };
  useEffect(() => {
    if (status !== "ready" || !map.current) return;
    (
      map.current.getSource("run") as mapboxgl.GeoJSONSource | undefined
    )?.setData(activityRouteGeometry(lines));
    (
      map.current.getSource("activity-endpoints") as
        mapboxgl.GeoJSONSource | undefined
    )?.setData(activityEndpoints(historical ? lines : []));
    if (last && !cameraTarget && !focused.current) {
      focused.current = true;
      focus();
    }
  }, [status, lines, last, historical, styleVersion, cameraTarget]);
  useEffect(() => {
    if (
      status === "ready" &&
      cameraTarget &&
      appliedTarget.current !== cameraTarget
    ) {
      appliedTarget.current = cameraTarget;
      focused.current = true;
      map.current?.easeTo({
        center: cameraTarget.center,
        zoom: cameraTarget.zoom,
      });
    }
  }, [status, cameraTarget]);
  useEffect(() => {
    if (status !== "ready" || !map.current || !last || historical) return;
    const marker = new mapboxgl.Marker({ color: "#087a71" })
      .setLngLat([last.longitude, last.latitude])
      .addTo(map.current);
    return () => {
      marker.remove();
    };
  }, [last, status, historical]);
  return (
    <View style={{ flex: 1, backgroundColor: c.ink, overflow: "hidden" }}>
      <div
        ref={element}
        aria-label="Mapbox geographical map"
        data-testid={status === "ready" ? "mapbox-ready" : undefined}
        style={{ position: "absolute", inset: 0 }}
      />
      {(!token?.startsWith("pk.") || status !== "ready") && (
        <View
          style={{
            padding: 18,
            alignSelf: "flex-start",
            backgroundColor: c.ink,
          }}
        >
          <Label style={{ color: c.ice }}>
            {!token?.startsWith("pk.")
              ? "Map unavailable."
              : status === "loading"
                ? "Loading geographical map…"
                : "Map unavailable. Check your connection or try another layer."}
          </Label>
          {status === "error" && (
            <Pressable
              accessibilityRole="button"
              onPress={() => retry((i) => i + 1)}
            >
              <Label style={{ color: c.ice }}>Retry map</Label>
            </Pressable>
          )}
        </View>
      )}
      {status === "ready" && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Recenter · North"
          onPress={focus}
          style={{
            position: "absolute",
            right: 8,
            bottom: 32,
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
      )}
      {limited && status === "ready" && (
        <View
          style={{
            position: "absolute",
            left: 8,
            right: 56,
            top: 8,
            padding: 8,
            backgroundColor: c.navy,
          }}
        >
          <Label style={{ fontSize: 12, color: c.ice }}>
            Some map tiles are temporarily unavailable. Try another layer or
            retry.
          </Label>
          <Pressable
            accessibilityRole="button"
            onPress={() => retry((i) => i + 1)}
          >
            <Label style={{ color: c.ice }}>Retry map tiles</Label>
          </Pressable>
        </View>
      )}
    </View>
  );
}
