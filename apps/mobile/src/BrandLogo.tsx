import React from "react";
import { View } from "react-native";
import { brand } from "@funrun/shared";
import Svg, { Path } from "react-native-svg";
import { useColors, useLightAppearance } from "./appearance";
import {
  shieldPath,
  staticRunnerPath,
  wordmarkLimePath,
  wordmarkWhitePath,
} from "./splash-art";

export const shieldArt = require("../../../assets/branding/funrun-shield.png");
export const wordmarkArt = require("../../../assets/branding/funrun-wordmark.png");

export function BrandLogo({
  width,
  stacked = false,
}: {
  width: number;
  stacked?: boolean;
}) {
  const theme = useColors();
  const light = useLightAppearance();
  const shieldWidth = width * (stacked ? 0.57 : 0.25);
  const textWidth = stacked ? width : width - shieldWidth - 6;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={brand.name}
      style={{
        width,
        maxWidth: "100%",
        alignItems: "center",
        gap: 6,
        flexDirection: stacked ? "column" : "row",
      }}
    >
      <Svg
        width={shieldWidth}
        height={(shieldWidth * 523) / 494}
        viewBox="0 0 494 523"
      >
        <Path d={shieldPath} fill={theme.ice} fillRule="evenodd" />
        <Path
          d={staticRunnerPath}
          fill={light ? theme.lime : theme.secondary}
          fillRule="evenodd"
        />
      </Svg>
      <Svg
        width={textWidth}
        height={(textWidth * 155) / 917}
        viewBox="0 0 917 155"
      >
        <Path d={wordmarkWhitePath} fill={theme.ice} fillRule="evenodd" />
        <Path
          d={wordmarkLimePath}
          fill={light ? theme.lime : theme.secondary}
          fillRule="evenodd"
        />
      </Svg>
    </View>
  );
}
