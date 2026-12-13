import React, { useEffect } from "react";
import { Pressable, View, StyleSheet, useWindowDimensions } from "react-native";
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
import { useColors, useGlassColors } from "./appearance";
import { useSession } from "./session";

const destinations: { name: string; label: string; icon: IconName }[] = [
  { name: "index", label: "Home", icon: "home" },
  { name: "explore", label: "Explore", icon: "explore" },
  { name: "arena", label: "Arena", icon: "arena" },
  { name: "go", label: "Go", icon: "go" },
  { name: "crew", label: "Crew", icon: "crew" },
  { name: "you", label: "You", icon: "you" },
];

const ICON_SIZE = 22;
const DOCK_ITEM_MIN_WIDTH = 48;
const GO_SIZE = 52;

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
  const outlineStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));

  const pillStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      {
        scale: 0.85 + 0.15 * progress.value,
      },
    ],
  }));

  if (isGo) {
    return (
      <Animated.View style={[styles.goWrapper, containerStyle]}>
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="GO"
          accessibilityState={{ selected }}
          aria-selected={selected}
          onPress={onPress}
          style={({ pressed }) => [
            styles.goButton,
            pressed && { opacity: 0.8 },
          ]}
        >
          <View style={[styles.goInner, { backgroundColor: gc.glassDock }]}>
            <View style={[styles.goSpecular, { backgroundColor: gc.glassSpecular }]} />
            <View style={[styles.goGlow, { backgroundColor: gc.glassAccent }]} />
            <Icon name="go" color={c.ice} size={26} />
          </View>
        </Pressable>
      </Animated.View>
    );
  }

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
        <Animated.View style={[styles.pillBg, { backgroundColor: gc.glassAccent }, pillStyle]} />
        <View style={styles.iconRow}>
          <Animated.View style={outlineStyle}>
            <Icon
              name={icon}
              color={c.secondary}
              size={ICON_SIZE}
            />
          </Animated.View>
          <Animated.View style={[styles.filledIcon, pillStyle]}>
            <FilledIcon name={icon} color={c.ice} size={ICON_SIZE} />
          </Animated.View>
        </View>
        <Label
          style={[
            styles.label,
            {
              color: selected ? c.ice : c.secondary,
              fontFamily: selected ? tokens.font.strong : tokens.font.body,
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
      <View style={[styles.dockShell, { backgroundColor: c.ink }]}>
        <View style={[styles.dock]}>
          <View style={[styles.dockBg, { backgroundColor: gc.glassDock }]}>
            <View style={[styles.dockBorder, { borderColor: gc.glassBorder }]} />
          </View>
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
                  const route = state.routes.find((r) => r.name === item.name);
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
  dock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: tokens.radius.capsule,
    paddingHorizontal: 4,
    paddingVertical: 6,
    minHeight: 72,
    position: "relative",
  },
  dockBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: tokens.radius.capsule,
  },
  dockBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: tokens.radius.capsule,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  itemPress: {
    flex: 1,
    minHeight: DOCK_ITEM_MIN_WIDTH,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    paddingHorizontal: 2,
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
  label: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: "center",
    letterSpacing: 0.2,
  },
  goWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: -8,
    marginBottom: 4,
  },
  goButton: {
    width: GO_SIZE,
    height: GO_SIZE,
    borderRadius: GO_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: "rgba(255,255,255,0.2)",
  },
  goInner: {
    width: GO_SIZE - 4,
    height: GO_SIZE - 4,
    borderRadius: (GO_SIZE - 4) / 2,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  goSpecular: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "45%",
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: "rgba(255,255,255,0.3)",
  },
  goGlow: {
    position: "absolute",
    bottom: 4,
    left: "25%",
    right: "25%",
    height: 8,
    borderRadius: 4,
  },
});
