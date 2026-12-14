import React from "react";
import { View } from "react-native";
import { brand } from "@funrun/shared";
import Svg, { Path } from "react-native-svg";
import { useLightAppearance } from "./appearance";
import { logoPalette } from "./theme";
import {
  shieldPath,
  staticRunnerPath,
  wordmarkLimePath,
  wordmarkWhitePath,
} from "./splash-art";

export const shieldArt = require("../../../assets/branding/funrun-shield.png");
export const wordmarkArt = require("../../../assets/branding/funrun-wordmark.png");

// The crest follows the original shield contour, leaving the open track outside.
const shieldBackingPath =
  "M254 1 245 1 193 11 142 23 68 45 16 64 1 71 2 142 6 181 16 236 32 289 11 388 51 360 112 336 202 369 142 412 132 435 141 458 182 491 239 521 242 521 300 486 362 432 406 378 434 332 450 298 470 239 485 165 490 121 492 70 457 56 402 37 350 22 300 10Z";

export function BrandLogo({
  width,
  stacked = false,
}: {
  width: number;
  stacked?: boolean;
}) {
  const palette = logoPalette[useLightAppearance() ? "light" : "dark"];
  const gap = stacked ? 8 : 7;
  const shieldWidth = width * (stacked ? 0.57 : 0.22);
  const textWidth = stacked ? width : width - shieldWidth - gap;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={brand.name}
      style={{
        width,
        maxWidth: "100%",
        alignItems: "center",
        gap,
        flexDirection: stacked ? "column" : "row",
      }}
    >
      <Svg
        width={shieldWidth}
        height={(shieldWidth * 523) / 494}
        viewBox="0 0 494 523"
      >
        <Path d={shieldBackingPath} fill={palette.shield} />
        <Path d={shieldPath} fill={palette.detail} fillRule="evenodd" />
        <Path d={staticRunnerPath} fill="#FFFFFF" fillRule="evenodd" />
      </Svg>
      <Svg
        width={textWidth}
        height={(textWidth * 155) / 917}
        viewBox="0 0 917 155"
      >
        <Path d={wordmarkWhitePath} fill={palette.fun} fillRule="evenodd" />
        <Path
          d={wordmarkLimePath}
          fill={palette.run}
          fillRule="evenodd"
        />
      </Svg>
    </View>
  );
}
