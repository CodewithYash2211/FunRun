import React, { useEffect, useState } from "react";
import { Pressable, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Icon, Label, type IconName } from "./ui";
import { brandLime, motion } from "./theme";
import { useColors } from "./appearance";
import { useSession } from "./session";

const destinations: { name: string; label: string; icon: IconName }[] = [
  { name: "index", label: "Home", icon: "home" },
  { name: "explore", label: "Explore", icon: "explore" },
  { name: "arena", label: "Arena", icon: "arena" },
  { name: "go", label: "Go", icon: "go" },
  { name: "crew", label: "Crew", icon: "crew" },
  { name: "you", label: "You", icon: "you" },
];
function DockIcon({
  icon,
  selected,
  go,
  reduced,
}: {
  icon: IconName;
  selected: boolean;
  go: boolean;
  reduced: boolean;
}) {
  const c = useColors();
  const progress = useSharedValue(selected ? 1 : 0);
  const scale = useSharedValue(selected ? 1.07 : 1);
  useEffect(() => {
    const reduceMotion = reduced ? ReduceMotion.Always : ReduceMotion.System;
    progress.value = withTiming(selected ? 1 : 0, {
      duration: motion.selection,
      reduceMotion,
    });
    scale.value = reduced
      ? 1
      : withSpring(selected ? 1.07 : 1, { ...motion.spring, reduceMotion });
  }, [progress, reduced, scale, selected]);
  const motionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const accent = useAnimatedStyle(() => ({ opacity: progress.value }));
  const inactive = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  return (
    <Animated.View style={[s.iconSlot, motionStyle]}>
      {go ? (
        <View style={s.go}>
          <Label style={s.goText}>GO</Label>
        </View>
      ) : (
        <>
          <Animated.View style={inactive}>
            <Icon name={icon} color={c.secondary} />
          </Animated.View>
          <Animated.View style={[s.accentIcon, accent]}>
            <Icon name={icon} color={c.lime} />
          </Animated.View>
        </>
      )}
    </Animated.View>
  );
}
export function Dock({ state, navigation }: BottomTabBarProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { pulse, reduced } = useSession();
  const [width, setWidth] = useState(0);
  const active = state.routes[state.index]?.name ?? "index";
  const index = destinations.findIndex((item) => item.name === active);
  const indicator = useAnimatedStyle(() => ({
    opacity: width && index >= 0 ? 1 : 0,
    transform: [
      {
        translateX: withSpring((width / 6) * (index + 0.5) - 7, {
          ...motion.spring,
          reduceMotion: reduced ? ReduceMotion.Always : ReduceMotion.System,
        }),
      },
    ],
  }));
  return (
    <View
      style={{
        paddingBottom: Math.max(insets.bottom, 6),
        paddingTop: 3,
        paddingHorizontal: 8,
        backgroundColor: c.ink,
      }}
    >
      <View
        style={[s.dock, { backgroundColor: c.navy }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {destinations.map((item) => {
          const selected = active === item.name;
          const go = item.name === "go";
          return (
            <Pressable
              key={item.name}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              aria-selected={selected}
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
              style={({ pressed }) => [s.item, pressed && { opacity: 0.65 }]}
            >
              <DockIcon
                icon={item.icon}
                selected={selected}
                go={go}
                reduced={reduced}
              />
            </Pressable>
          );
        })}
        <Animated.View
          pointerEvents="none"
          style={[s.indicator, { backgroundColor: c.lime }, indicator]}
        />
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  dock: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 22,
    paddingBottom: 4,
  },
  item: {
    flex: 1,
    minHeight: 47,
    alignItems: "center",
    justifyContent: "center",
  },
  iconSlot: {
    width: 44,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  accentIcon: { position: "absolute", left: 11, top: 8 },
  go: {
    width: 42,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brandLime,
    borderRadius: 16,
  },
  goText: {
    color: "#07111F",
    fontFamily: "SpaceGrotesk_700Bold",
    fontStyle: "italic",
    fontSize: 16,
  },
  indicator: {
    position: "absolute",
    bottom: 3,
    left: 0,
    width: 14,
    height: 2,
    borderRadius: 2,
  },
});
