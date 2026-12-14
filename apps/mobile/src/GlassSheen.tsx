import React, { useId } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useGlassColors, useLightAppearance } from "./appearance";
import { glassPalette } from "./theme";

export function GlassSheen({
  radius,
  diffused = false,
}: {
  radius: ViewStyle["borderRadius"];
  diffused?: boolean;
}) {
  const light = useLightAppearance();
  const palette = glassPalette[light ? "light" : "dark"];
  const { glassEdge } = useGlassColors();
  const id = "glass" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: radius,
          overflow: "hidden",
          ...(diffused
            ? undefined
            : {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: glassEdge,
              }),
        },
      ]}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="68%" y2="100%">
            <Stop
              offset="0"
              stopColor={light ? "#FFFFFF" : palette.tint}
              stopOpacity={diffused ? 0.8 : 0.28}
            />
            <Stop
              offset="0.52"
              stopColor={palette.tint}
              stopOpacity={diffused ? 0.32 : 0.08}
            />
            <Stop
              offset="1"
              stopColor={light ? palette.silver : "#222320"}
              stopOpacity={diffused ? 0.36 : 0.11}
            />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
