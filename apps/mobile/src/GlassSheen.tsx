import React, { useId } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { useLightAppearance } from "./appearance";
import { glassPalette } from "./theme";

export function GlassSheen({
  radius,
  variant = "surface",
}: {
  radius: ViewStyle["borderRadius"];
  variant?: "surface" | "lens" | "dock" | "backdrop";
}) {
  const light = useLightAppearance();
  const { tint, reflection, shade } = glassPalette[light ? "light" : "dark"];
  const id = "glass" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const lens = variant === "lens";
  const backdrop = variant === "backdrop";
  const polishedRim = lens || variant === "dock";

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden" }]}
    >
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="68%" y2="100%">
            <Stop offset="0" stopColor={tint} stopOpacity={backdrop ? 0.94 : 0.38} />
            <Stop offset="0.46" stopColor={tint} stopOpacity={backdrop ? 0.48 : 0.12} />
            <Stop offset="0.77" stopColor={shade} stopOpacity={0} />
            <Stop offset="1" stopColor={shade} stopOpacity={lens ? 0.26 : 0.17} />
          </LinearGradient>
          <RadialGradient
            id={id + "reflection"}
            cx={lens ? "34%" : "21%"}
            cy={lens ? "13%" : "0%"}
            rx={lens ? "63%" : "79%"}
            ry={lens ? "67%" : "85%"}
          >
            <Stop offset="0" stopColor={light && !backdrop ? "#FFFFFF" : reflection} stopOpacity={lens ? 0.67 : 0.34} />
            <Stop offset="0.4" stopColor={reflection} stopOpacity={backdrop ? 0.44 : 0.1} />
            <Stop offset="1" stopColor={reflection} stopOpacity={0} />
          </RadialGradient>
          {!backdrop && (
            <LinearGradient id={id + "rim"} x1="0%" y1="0%" x2="83%" y2="100%">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={polishedRim ? 0.9 : 0.73} />
              <Stop offset="0.38" stopColor="#FFFFFF" stopOpacity={light ? 0.56 : 0.34} />
              <Stop offset="0.68" stopColor={shade} stopOpacity={0.15} />
              <Stop offset="1" stopColor={reflection} stopOpacity={polishedRim ? 0.64 : 0.32} />
            </LinearGradient>
          )}
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
        <Rect width="100%" height="100%" fill={`url(#${id}reflection)`} />
        {!backdrop && (
          // Clip the outer half of the stroke so the reflection stays inside the surface.
          <Rect
            width="100%"
            height="100%"
            rx={typeof radius === "number" || typeof radius === "string" ? radius : undefined}
            fill="none"
            stroke={`url(#${id}rim)`}
            strokeWidth={polishedRim ? 2.6 : 2}
          />
        )}
      </Svg>
    </View>
  );
}
