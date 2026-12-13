import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useColors, useGlassColors } from "../appearance";
import { Segmented, Surface } from "../consumer";
import RunningMap from "../maps/RunningMap";
import { clock } from "../running/model";
import { RouteInk } from "../running/RouteInk";
import { Button, Label } from "../ui";
import { replayFrame, type ActivityTrace } from "./activity-analysis";
import { distanceLabel, type Units } from "./model";

const speeds = ["1×", "2×", "5×"] as const;
export function RouteReplay({
  trace,
  units,
}: {
  trace: ActivityTrace;
  units: Units;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof speeds)[number]>("1×");
  const [view, setView] = useState<"Outline" | "Map">("Outline");
  const width = useRef(0);
  const cursor = useRef(0);
  const duration = trace.durationSeconds;
  const seek = useCallback(
    (at: number) => {
      cursor.current = Math.min(duration, Math.max(0, at));
      setElapsed(cursor.current);
    },
    [duration],
  );
  useFocusEffect(useCallback(() => () => setPlaying(false), []));
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => {
      if (state !== "active") setPlaying(false);
    });
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      seek(cursor.current + ((now - last) * Number(speed[0])) / 1000);
      last = now;
      if (cursor.current >= duration) setPlaying(false);
    }, 100);
    return () => clearInterval(timer);
  }, [duration, playing, seek, speed]);

  const frame = replayFrame(trace, elapsed);
  const timelineValue = {
    min: 0,
    max: Math.ceil(duration),
    now: Math.floor(elapsed),
    text: clock(elapsed),
  };
  const webTimeline =
    Platform.OS === "web"
      ? {
          tabIndex: 0 as const,
          "aria-valuemin": timelineValue.min,
          "aria-valuemax": timelineValue.max,
          "aria-valuenow": timelineValue.now,
          "aria-valuetext": timelineValue.text,
          onKeyDown: (event: React.KeyboardEvent) => {
            let target: number;
            switch (event.key) {
              case "ArrowLeft":
              case "ArrowDown":
                target = cursor.current - 5;
                break;
              case "ArrowRight":
              case "ArrowUp":
                target = cursor.current + 5;
                break;
              case "Home":
                target = 0;
                break;
              case "End":
                target = duration;
                break;
              default:
                return;
            }
            event.preventDefault();
            setPlaying(false);
            seek(target);
          },
        }
      : undefined;
  const scrub = (x: number) => {
    if (width.current > 0 && Number.isFinite(x))
      seek((duration * x) / width.current);
  };
  return (
    <Surface>
      <Segmented options={["Outline", "Map"]} value={view} onChange={setView} />
      {view === "Map" ? (
        <View style={{ height: 220, overflow: "hidden" }}>
          <RunningMap
            lines={trace.lines}
            historical
            replayPosition={frame.position}
          />
        </View>
      ) : (
        <RouteInk lines={trace.lines} position={frame.position} />
      )}
      <Label>
        {clock(elapsed)} / {clock(duration)} elapsed ·{" "}
        {distanceLabel(frame.distanceM, units)} · {clock(frame.movingSeconds)}{" "}
        moving
      </Label>
      {!frame.position && <Label>Waiting for the next recorded position</Label>}
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Replay timeline"
        accessibilityValue={timelineValue}
        {...webTimeline}
        accessibilityActions={[
          { name: "increment", label: "Forward five seconds" },
          { name: "decrement", label: "Back five seconds" },
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          setPlaying(false);
          seek(
            cursor.current + (nativeEvent.actionName === "increment" ? 5 : -5),
          );
        }}
        onLayout={({ nativeEvent }) => {
          width.current = nativeEvent.layout.width;
        }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={({ nativeEvent }) => {
          setPlaying(false);
          scrub(nativeEvent.locationX);
        }}
        onResponderMove={({ nativeEvent }) => scrub(nativeEvent.locationX)}
        style={{ height: 44, justifyContent: "center" }}
      >
        <View
          pointerEvents="none"
          style={{ height: 6, backgroundColor: gc.glassBorder }}
        >
          <View
            style={{
              width: `${duration ? (100 * elapsed) / duration : 0}%`,
              height: 6,
              backgroundColor: c.lime,
            }}
          />
        </View>
      </View>
      <Segmented options={speeds} value={speed} onChange={setSpeed} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button
          label={playing ? "Pause replay" : "Play replay"}
          onPress={() => {
            if (!playing && cursor.current >= duration) seek(0);
            setPlaying(!playing);
          }}
        />
        <Button
          label="Restart"
          secondary
          onPress={() => {
            seek(0);
            setPlaying(false);
          }}
        />
        <Button
          label="−5 s"
          secondary
          onPress={() => {
            setPlaying(false);
            seek(cursor.current - 5);
          }}
        />
        <Button
          label="+5 s"
          secondary
          onPress={() => {
            setPlaying(false);
            seek(cursor.current + 5);
          }}
        />
      </View>
    </Surface>
  );
}
