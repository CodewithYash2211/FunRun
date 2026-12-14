import React, { useEffect, useRef } from "react";
import {
  Platform,
  Pressable,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Icon, FilledIcon, Label, type IconName } from "./ui";
import { motion, tokens } from "./theme";
import { useColors, useGlassColors, useLightAppearance } from "./appearance";
import { GlassSheen } from "./GlassSheen";
import { useSession } from "./session";

const destinations: { name: string; label: string; icon: IconName }[] = [
  { name: "index", label: "Home", icon: "home" },
  { name: "explore", label: "Explore", icon: "explore" },
  { name: "arena", label: "Arena", icon: "arena" },
  { name: "go", label: "GO", icon: "go" },
  { name: "crew", label: "Crew", icon: "crew" },
  { name: "you", label: "You", icon: "you" },
];

const ICON_SIZE = 22;

function DockItem({
  icon,
  label,
  selected,
  isGo,
  onPress,
  reduced,
}: {
  icon: IconName;
  label: string;
  selected: boolean;
  isGo: boolean;
  onPress: () => void;
  reduced: boolean;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const progress = useSharedValue(selected ? 1 : 0);
  const scale = useSharedValue(selected ? 1.05 : 1);

  useEffect(() => {
    const rm = reduced ? ReduceMotion.Always : ReduceMotion.System;
    progress.value = withSpring(selected ? 1 : 0, {
      ...motion.spring,
      reduceMotion: rm,
    });
    scale.value = withSpring(selected ? (isGo ? 1.08 : 1.05) : 1, {
      ...motion.spring,
      reduceMotion: rm,
    });
  }, [progress, reduced, scale, selected, isGo]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const outlineStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
  }));

  const pillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      {
        scale: 0.85 + 0.15 * progress.value,
      },
    ],
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-selected={selected}
      onPress={onPress}
      style={styles.itemPress}
    >
      <Animated.View style={[styles.iconContainer, containerStyle]}>
        <Animated.View
          style={[
            styles.pillBg,
            { backgroundColor: gc.glassAccent },
            pillStyle,
          ]}
        />
        <View style={styles.iconRow}>
          {isGo && (
            <View
              pointerEvents="none"
              style={[
                styles.goRing,
                { borderColor: selected ? c.onAccent : gc.glassEdge },
              ]}
            />
          )}
          <Animated.View style={outlineStyle}>
            <Icon
              name={icon}
              color={isGo ? c.lime : c.secondary}
              size={ICON_SIZE}
            />
          </Animated.View>
          <Animated.View style={[styles.filledIcon, pillStyle]}>
            <FilledIcon name={icon} color={c.onAccent} size={ICON_SIZE} />
          </Animated.View>
        </View>
        <Label
          style={[
            styles.label,
            {
              color: selected ? c.onAccent : isGo ? c.lime : c.secondary,
              fontFamily:
                selected || isGo ? tokens.font.strong : tokens.font.body,
            },
          ]}
        >
          {label}
        </Label>
      </Animated.View>
    </Pressable>
  );
}

export function Dock({ state, navigation }: BottomTabBarProps) {
  const c = useColors();
  const gc = useGlassColors();
  const light = useLightAppearance();
  const target = useRef<View>(null);
  const blur = Platform.OS !== "android" || Number(Platform.Version) >= 31;
  const Backdrop = blur ? BlurTargetView : View;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { pulse, reduced } = useSession();
  const active = state.routes[state.index]?.name ?? "index";

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, 12),
          paddingHorizontal: width < 360 ? 10 : 16,
        },
      ]}
    >
      <View style={styles.dockShadow}>
        <View style={[styles.dockShell, { backgroundColor: c.ink }]}>
          <Backdrop
            ref={target}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          >
            <GlassSheen radius={tokens.radius.capsule} diffused />
          </Backdrop>
          {blur && (
            <BlurView
              testID="dock-backdrop-blur"
              style={StyleSheet.absoluteFill}
              blurTarget={target}
              blurMethod="dimezisBlurViewSdk31Plus"
              tint={light ? "light" : "default"}
              intensity={24}
              pointerEvents="none"
            />
          )}
          <View
            pointerEvents="none"
            style={[
              styles.dockBg,
              { backgroundColor: gc.glassDock, borderColor: gc.glassBorder },
            ]}
          >
            <GlassSheen radius={tokens.radius.capsule} />
          </View>
          <View style={styles.dock}>
            {destinations.map((item) => {
              const selected = active === item.name;
              const isGo = item.name === "go";
              return (
                <DockItem
                  key={item.name}
                  icon={item.icon}
                  label={item.label}
                  selected={selected}
                  isGo={isGo}
                  reduced={reduced}
                  onPress={() => {
                    const route = state.routes.find(
                      (r) => r.name === item.name,
                    );
                    if (!route) return;
                    if (
                      !navigation.emit({
                        type: "tabPress",
                        target: route.key,
                        canPreventDefault: true,
                      }).defaultPrevented
                    ) {
                      if (selected) return;
                      pulse();
                      navigation.navigate(item.name);
                    }
                  }}
                />
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: 8,
  },
  dockShell: {
    borderRadius: tokens.radius.capsule,
    overflow: "hidden",
  },
  dockShadow: {
    borderRadius: tokens.radius.capsule,
    boxShadow: "0px 5px 13px rgba(18,24,24,0.24)",
  },
  dock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: tokens.radius.capsule,
    paddingHorizontal: 6,
    paddingVertical: 4,
    minHeight: 60,
    position: "relative",
  },
  dockBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: tokens.radius.capsule,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  itemPress: {
    flex: 1,
    minHeight: tokens.touch,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    paddingHorizontal: 1,
  },
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 40,
    alignSelf: "stretch",
  },
  pillBg: {
    position: "absolute",
    borderRadius: tokens.radius.pill,
    width: "100%",
    height: 40,
  },
  iconRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: ICON_SIZE,
    height: ICON_SIZE,
  },
  filledIcon: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  goRing: {
    position: "absolute",
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
  },
  label: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: "center",
    letterSpacing: 0.2,
  },
});
