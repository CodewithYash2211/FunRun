import React, { useId } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useLightAppearance } from "./appearance";
import { glassPalette } from "./theme";

export function GlassSheen({
  radius,
  variant = "surface",
}: {
  radius?: ViewStyle["borderRadius"];
  variant?: "surface" | "ambient" | "lens" | "dock";
}) {
  const light = useLightAppearance();
  const { tint, ambient, illumination } =
    glassPalette[light ? "light" : "dark"];
  const id = "glass" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const environmental = variant === "ambient";
  const [top, middle, bottom] = illumination[variant];
  const pigment = environmental ? ambient : tint;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: radius, overflow: "hidden" },
      ]}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient
            id={id}
            x1={environmental ? "85%" : "0%"}
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <Stop offset="0" stopColor={pigment} stopOpacity={top} />
            <Stop offset="0.42" stopColor={pigment} stopOpacity={middle} />
            <Stop offset="1" stopColor={pigment} stopOpacity={bottom} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
