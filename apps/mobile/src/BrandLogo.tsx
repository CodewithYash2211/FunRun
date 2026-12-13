import React from "react";
import { Image, View } from "react-native";
import { brand } from "@funrun/shared";
import Svg, { Path } from "react-native-svg";
import { lightColors, useColors } from "./appearance";
import { wordmarkLimePath, wordmarkWhitePath } from "./splash-art";

export const shieldArt = require("../../../assets/branding/funrun-shield.png");
export const wordmarkArt = require("../../../assets/branding/funrun-wordmark.png");
const lockupArt = require("../../../assets/branding/funrun-lockup.png");

export function BrandLogo({
  width,
  stacked = false,
}: {
  width: number;
  stacked?: boolean;
}) {
  const theme = useColors();
  if (theme === lightColors) {
    const shieldWidth = width * (stacked ? 0.57 : 0.25);
    const textWidth = stacked ? width : width - shieldWidth - 6;
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={brand.name}
        style={{
          width,
          alignItems: "center",
          gap: 6,
          flexDirection: stacked ? "column" : "row",
        }}
      >
        <View
          style={{
            backgroundColor: "#07111F",
            borderRadius: stacked ? 16 : 6,
            padding: stacked ? 8 : 3,
          }}
        >
          <Image
            source={shieldArt}
            resizeMode="contain"
            style={{
              width: shieldWidth - (stacked ? 16 : 6),
              height: (shieldWidth - (stacked ? 16 : 6)) * (523 / 494),
            }}
          />
        </View>
        <Svg
          width={textWidth}
          height={(textWidth * 155) / 917}
          viewBox="0 0 917 155"
        >
          <Path d={wordmarkWhitePath} fill={theme.ice} fillRule="evenodd" />
          <Path d={wordmarkLimePath} fill={theme.lime} fillRule="evenodd" />
        </Svg>
      </View>
    );
  }
  if (stacked) {
    return (
      <Image
        source={lockupArt}
        accessibilityLabel={brand.name}
        resizeMode="contain"
        style={{ width, maxWidth: "100%", height: width * (699 / 917) }}
      />
    );
  }
  const shieldWidth = width * 0.25;
  const wordmarkWidth = width - shieldWidth - 6;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={brand.name}
      style={{ width, flexDirection: "row", alignItems: "center", gap: 6 }}
    >
      <Image
        source={shieldArt}
        resizeMode="contain"
        style={{ width: shieldWidth, height: shieldWidth * (523 / 494) }}
      />
      <Svg
        width={wordmarkWidth}
        height={(wordmarkWidth * 155) / 917}
        viewBox="0 0 917 155"
      >
        <Path d={wordmarkWhitePath} fill={theme.ice} fillRule="evenodd" />
        <Path d={wordmarkLimePath} fill={theme.lime} fillRule="evenodd" />
      </Svg>
    </View>
  );
}
