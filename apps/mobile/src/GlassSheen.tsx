import React, { useId } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useLightAppearance } from "./appearance";
import { glassPalette } from "./theme";

export function GlassSheen({
  radius,
  backdrop = false,
}: {
  radius: ViewStyle["borderRadius"];
  backdrop?: boolean;
}) {
  const light = useLightAppearance();
  const { tint, sheen, diffusion } = glassPalette[light ? "light" : "dark"];
  const id = "glass" + useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden" }]}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={tint} stopOpacity={backdrop ? diffusion : sheen} />
            <Stop offset="1" stopColor={tint} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
