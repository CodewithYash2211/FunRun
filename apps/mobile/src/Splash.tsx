import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSession } from "./session";
import {
  shieldPath,
  staticRunnerPath,
  wordmarkLimePath,
  wordmarkWhitePath,
} from "./splash-art";
import { useColors, useLightAppearance } from "./appearance";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const shieldWidth = 148;

export function Splash() {
  const c = useColors();
  const accent = useLightAppearance() ? c.lime : c.secondary;
  const systemReduced = useReducedMotion();
  const { reduced } = useSession();
  const staticPose = systemReduced || reduced;
  const progress = useSharedValue(0);

  useEffect(() => {
    if (staticPose) return;
    progress.value = withRepeat(
      withTiming(1, { duration: 2300, easing: Easing.linear }),
      -1,
    );
    return () => cancelAnimation(progress);
  }, [progress, staticPose]);

  const runner = useAnimatedStyle(() => {
    const t = progress.value;
    const gait = t * Math.PI * 6;
    return {
      opacity: Math.min(1, t * 20, (1 - t) * 13),
      transform: [
        { translateX: (0.08 + 0.69 * t) * shieldWidth },
        {
          translateY:
            (0.63 + 0.27 * (1 - t) ** 2) * shieldWidth -
            1.7 * Math.abs(Math.sin(gait)),
        },
        { scale: 1.04 - 0.22 * t },
      ],
    };
  });
  const limbs = useAnimatedProps(() => {
    const cycle = progress.value * Math.PI * 6;
    const stride = (phase: number) => {
      const thigh = Math.sin(phase) * 0.86;
      const calf = thigh - Math.max(0, Math.cos(phase)) * 1.5;
      const kneeX = 11 + 5.5 * Math.sin(thigh),
        kneeY = 16 + 5.5 * Math.cos(thigh);
      return `M11 16 L${kneeX} ${kneeY} l${5.7 * Math.sin(calf)} ${5.7 * Math.cos(calf)}`;
    };
    const arm = (phase: number) => {
      const upper = -Math.sin(phase) * 0.9 - 0.4;
      const fore = upper + 1.48;
      return `M13 9 l${4 * Math.sin(upper)} ${4 * Math.cos(upper)} l${4 * Math.sin(fore)} ${4 * Math.cos(fore)}`;
    };
    return {
      d: [
        stride(cycle),
        stride(cycle + Math.PI),
        arm(cycle),
        arm(cycle + Math.PI),
      ].join(" "),
    };
  });

  return (
    <View
      accessibilityLabel="FunRun starting"
      style={[
        StyleSheet.absoluteFillObject,
        {
          backgroundColor: c.ink,
          alignItems: "center",
          justifyContent: "center",
          zIndex: 100,
        },
      ]}
    >
      <View style={{ width: shieldWidth, aspectRatio: 494 / 523 }}>
        <Svg width="100%" height="100%" viewBox="0 0 494 523">
          <Path d={shieldPath} fill={c.ice} fillRule="evenodd" />
          {staticPose && (
            <Path d={staticRunnerPath} fill={accent} fillRule="evenodd" />
          )}
        </Svg>
        {!staticPose && (
          <Animated.View
            style={[{ position: "absolute", left: -11, top: -25 }, runner]}
          >
            <Svg width={24} height={27} viewBox="0 0 25 28">
              <Circle cx={15.8} cy={4.4} r={3.3} fill={accent} />
              <Path
                d="M 14 9 L 11 16"
                stroke={accent}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <AnimatedPath
                animatedProps={limbs}
                stroke={accent}
                fill="none"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>
        )}
      </View>
      <Svg
        width={260}
        height={44}
        style={{ marginTop: 5 }}
        viewBox="0 0 917 155"
      >
        <Path d={wordmarkWhitePath} fill={c.ice} fillRule="evenodd" />
        <Path d={wordmarkLimePath} fill={accent} fillRule="evenodd" />
      </Svg>
    </View>
  );
}
