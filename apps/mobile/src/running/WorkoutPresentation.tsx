import React, { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  ReduceMotion,
  useSharedValue,
  useAnimatedProps,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G } from "react-native-svg";
import { useColors, useGlassColors } from "../appearance";
import { useReduceMotion } from "../session";
import { Icon, Label } from "../ui";
import { tokens } from "../theme";
import { GlassSheen } from "../GlassSheen";
import type { Mode } from "./model";

export function WorkoutModes({
  value,
  onChange,
}: {
  value: Mode;
  onChange: (mode: Mode) => void;
}) {
  const c = useColors();
  const gc = useGlassColors();
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {(["Run", "Walk"] as const).map((mode) => (
        <Pressable
          key={mode}
          accessibilityRole="button"
          accessibilityState={{ selected: mode === value }}
          onPress={() => onChange(mode)}
          style={({ pressed }) => ({
            flex: 1,
            minHeight: tokens.touch,
            paddingHorizontal: 8,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
            borderRadius: 11,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: mode === value ? c.action : gc.glassBorder,
            backgroundColor: mode === value ? c.action : pressed ? c.elevated : gc.glassLens,
          })}
        >
          {mode !== value && <GlassSheen radius={11} variant="lens" />}
          <Icon
            name={mode === "Run" ? "run" : "walk"}
            color={mode === value ? c.onAccent : c.secondary}
            size={20}
          />
          <Label style={{ fontFamily: tokens.font.strong, color: mode === value ? c.onAccent : c.ice }}>{mode}</Label>
        </Pressable>
      ))}
    </View>
  );
}

const Ring = Animated.createAnimatedComponent(Circle);
const ringLength = 2 * Math.PI * 47;
export function CountdownFace({
  count,
  total,
  mode,
}: {
  count: number;
  total: number;
  mode: Mode;
}) {
  const c = useColors();
  const reduced = useReduceMotion();
  const remaining = useSharedValue(count / Math.max(total, 1));
  useEffect(() => {
    const denominator = Math.max(total, 1);
    remaining.value = count / denominator;
    if (!reduced)
      remaining.value = withTiming(Math.max(0, count - 1) / denominator, {
        duration: 1000,
        reduceMotion: ReduceMotion.System,
      });
  }, [count, total, reduced, remaining]);
  const attrs = useAnimatedProps(() => ({
    strokeDashoffset: ringLength * (1 - remaining.value),
  }));
  return (
    <View style={{ alignItems: "center", gap: 12, marginBottom: 16 }}>
      <Label style={{ color: c.secondary, fontSize: 13 }}>
        {count ? `Outdoor ${mode.toLowerCase()}` : "Starting activity"}
      </Label>
      <View
        style={{
          width: 222,
          height: 222,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Svg
          width={222}
          height={222}
          viewBox="0 0 110 110"
          style={{ position: "absolute" }}
        >
          <Circle
            cx={55}
            cy={55}
            r={47}
            fill={c.navy}
            stroke={c.line}
            strokeWidth={2.5}
          />
          <G transform="rotate(-90 55 55)">
            <Ring
              cx={55}
              cy={55}
              r={47}
              fill="none"
              stroke={c.lime}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeDasharray={[ringLength, ringLength]}
              animatedProps={attrs}
            />
          </G>
        </Svg>
        <Label
          accessibilityLiveRegion="polite"
          style={{
            fontFamily: tokens.font.display,
            fontSize: count ? 82 : 60,
            lineHeight: 95,
            color: c.lime,
            fontVariant: ["tabular-nums"],
          }}
        >
          {count ? count : "GO!"}
        </Label>
      </View>
    </View>
  );
}
