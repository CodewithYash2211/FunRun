import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type RefreshControlProps,
  type TextProps,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ReduceMotion,
} from "react-native-reanimated";
import Svg, { Path, Circle } from "react-native-svg";
import { tokens, motion } from "./theme";
import { useColors, useGlassColors } from "./appearance";
import { GlassSheen } from "./GlassSheen";
import { useReduceMotion } from "./session";

export function Label({ style, ...props }: TextProps) {
  const styles = useUiStyles();
  return <Text {...props} style={[styles.text, style]} />;
}
export function Heading({ children }: React.PropsWithChildren) {
  const styles = useUiStyles();
  return (
    <Label accessibilityRole="header" style={styles.heading}>
      {children}
    </Label>
  );
}
export function Page({
  children,
  eyebrow,
  title,
  header,
  action,
  compact,
  refreshControl,
}: React.PropsWithChildren<{
  eyebrow?: string;
  title: string;
  header?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}>) {
  const styles = useUiStyles();
  const heading = compact ? (
    <Label accessibilityRole="header" style={styles.compactHeading}>
      {title}
    </Label>
  ) : (
    <Heading>{title}</Heading>
  );
  return (
    <ScrollView
      style={styles.page}
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        compact && { gap: 14, paddingHorizontal: 16, paddingTop: 14 },
      ]}
    >
      {header}
      {!!eyebrow && <Label style={styles.eyebrow}>{eyebrow}</Label>}
      {action ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {heading}
          {action}
        </View>
      ) : (
        heading
      )}
      {children}
    </ScrollView>
  );
}
export function Button({
  label,
  onPress,
  disabled = false,
  loading = false,
  secondary = false,
  destructive = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  secondary?: boolean;
  destructive?: boolean;
}) {
  const c = useColors();
  const styles = useUiStyles();
  const reduceMotion = useReduceMotion()
    ? ReduceMotion.Always
    : ReduceMotion.System;
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View style={animated}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        disabled={disabled || loading}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withTiming(0.97, {
            duration: motion.press,
            reduceMotion,
          });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, {
            duration: motion.press,
            reduceMotion,
          });
        }}
        style={[
          styles.button,
          secondary && styles.secondaryButton,
          destructive && {
            backgroundColor: c.navy,
            borderWidth: 1,
            borderColor: c.coral,
          },
          (disabled || loading) && { opacity: 0.5 },
        ]}
      >
        {secondary && !destructive && <GlassSheen radius={tokens.radius.button} />}
        {loading ? (
          <ActivityIndicator color={destructive ? c.coral : secondary ? c.ice : c.onAccent} />
        ) : (
          <Label
            style={{
              color: destructive ? c.coral : secondary ? c.ice : c.onAccent,
              fontFamily: tokens.font.strong,
              textAlign: "center",
            }}
          >
            {label}
          </Label>
        )}
      </Pressable>
    </Animated.View>
  );
}
export type IconName =
  | "explore"
  | "arena"
  | "go"
  | "crew"
  | "you"
  | "arrow"
  | "home"
  | "bell"
  | "settings"
  | "layers"
  | "refresh"
  | "sun"
  | "calendar"
  | "trophy"
  | "chevron"
  | "back"
  | "more"
  | "run"
  | "walk"
  | "plus"
  | "clock"
  | "lock"
  | "check"
  | "photo"
  | "download"
  | "info"
  | "close"
  | "pulse"
  | "target";
const paths: Record<IconName, string> = {
  explore:
    "M3 5v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-6-4-6 4-6-4zM3 13v6a2 2 0 0 0 2 2h4v-8H5a2 2 0 0 0-2 2zm18 0v6a2 2 0 0 1-2 2h-4v-8h4a2 2 0 0 1 2 2zM9 3v8m6-8v8",
  arena:
    "M12 2L4 6v6c0 5.5 3.5 9.5 8 10 4.5-.5 8-4.5 8-10V6l-8-4zM9 13l2.5 3 3.5-4m1.5 5h.01",
  go: "M9 4l10 8-10 8z",
  chevron: "m9 5 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  more: "M4 12h1m6 0h1m6 0h1",
  run:
    "M13.5 2.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM6.5 11.5l5-2.5 4 1 3.5 4h3.5M9.5 11.5l-2.5 6.5L5 22.5m7-5.5 6.5 3 1.5-3.5M15 21.5l-5.5-2.5",
  walk:
    "M14.5 2.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM6 12.5l4.5-2.5 4 1 3.5 3.5h4M10 12.5l-3 5.5-3.5 2m6-5 3 4.5 3.5 1m-9-1-1.5 5-3.5 5m13.5-6 3 5 1-3",
  plus: "M12 4v16M4 12h16",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3.5 2",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  check: "m5 12 4 4 10-10",
  photo: "M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M17 8h.01",
  download: "M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v5m0-8h.01",
  close: "m5 5 14 14M19 5 5 19",
  pulse: "M2 13h5l3-8 4 14 3-6h5",
  crew:
    "M2 21v-3c0-4 10-4 10 0v3M14 15c4-2 8 0 8 3v3M17 3a4 4 0 0 1 0 8",
  you: "M4 21v-3c0-6 16-6 16 0v3",
  arrow: "M4 12h16M14 6l6 6-6 6",
  home:
    "M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10",
  bell: "M3 17h18l-2-3V9a7 7 0 0 0-14 0v5zM10 21h4",
  settings:
    "m10 2-.6 3-2 .9L4 5l-2 4 2.4 2v2L2 15l2 4 3.4-.9 2 .9.6 3h4l.6-3 2-.9 3.4.9 2-4-2.4-2v-2L22 9l-2-4-3.4.9-2-.9L14 2zM12 9a3 3 0 1 0 .01 0z",
  layers: "m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  refresh:
    "M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5m-4 8a8 8 0 0 0 14 3l3-3m0 5v-5h-5",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2m12-7a5 5 0 1 1-10 0 5 5 0 0 1 10 0z",
  calendar: "M4 5h16v15H4zM4 9h16M8 3v4m8-4v4M8 13h3m2 0h3m-8 4h3",
  trophy:
    "M8 3h8v7a4 4 0 0 1-8 0zM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v6m-4 1h8",
  target:
    "M12 3v3m0 12v3M3 12h3m12 0h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
};

const filledPaths: Record<IconName, string> = {
  explore:
    "M3 5v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-6-4-6 4-6-4zM5 13v6a2 2 0 0 0 2 2h4v-8H7a2 2 0 0 0-2 2zm18 0v6a2 2 0 0 1-2 2h-4v-8h4a2 2 0 0 1 2 2zM9 3v8m6-8v8",
  arena:
    "M12 2L4 6v6c0 5.5 3.5 9.5 8 10 4.5-.5 8-4.5 8-10V6l-8-4z",
  go: "M9 4l10 8-10 8z",
  chevron: "m9 5 7 7-7 7",
  back: "M20 12H4m7-7-7 7 7 7",
  more: "M4 12h1m6 0h1m6 0h1",
  run:
    "M13.5 2.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM6.5 11.5l5-2.5 4 1 3.5 4h3.5M9.5 11.5l-2.5 6.5L5 22.5m7-5.5 6.5 3 1.5-3.5M15 21.5l-5.5-2.5",
  walk:
    "M14.5 2.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM6 12.5l4.5-2.5 4 1 3.5 3.5h4M10 12.5l-3 5.5-3.5 2m6-5 3 4.5 3.5 1m-9-1-1.5 5-3.5 5m13.5-6 3 5 1-3",
  plus: "M12 4v16M4 12h16",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3.5 2",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  check: "m5 12 4 4 10-10",
  photo: "M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6M17 8h.01",
  download: "M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v5m0-8h.01",
  close: "m5 5 14 14M19 5 5 19",
  pulse: "M2 13h5l3-8 4 14 3-6h5",
  crew:
    "M2 21v-3c0-4 10-4 10 0v3M14 15c4-2 8 0 8 3v3M17 3a4 4 0 0 1 0 8",
  you: "M4 21v-3c0-6 16-6 16 0v3",
  arrow: "M4 12h16M14 6l6 6-6 6",
  home:
    "M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10",
  bell: "M3 17h18l-2-3V9a7 7 0 0 0-14 0v5zM10 21h4",
  settings:
    "m10 2-.6 3-2 .9L4 5l-2 4 2.4 2v2L2 15l2 4 3.4-.9 2 .9.6 3h4l.6-3 2-.9 3.4.9 2-4-2.4-2v-2L22 9l-2-4-3.4.9-2-.9L14 2zM12 9a3 3 0 1 0 .01 0z",
  layers: "m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  refresh:
    "M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5m-4 8a8 8 0 0 0 14 3l3-3m0 5v-5h-5",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2m12-7a5 5 0 1 1-10 0 5 5 0 0 1 10 0z",
  calendar: "M4 5h16v15H4zM4 9h16M8 3v4m8-4v4M8 13h3m2 0h3m-8 4h3",
  trophy:
    "M8 3h8v7a4 4 0 0 1-8 0zM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v6m-4 1h8",
  target:
    "M12 3v3m0 12v3M3 12h3m12 0h3M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
};

export function Icon({
  name,
  color,
  size = tokens.icon,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  const c = useColors();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? c.ice}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={paths[name]} />
      {(name === "you" || name === "crew") && (
        <Circle cx={name === "you" ? 12 : 7} cy={7} r={4} />
      )}
    </Svg>
  );
}

export function FilledIcon({
  name,
  color,
  size = tokens.icon,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  const c = useColors();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color ?? c.lime}
      stroke={color ?? c.lime}
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={filledPaths[name]} />
      {(name === "you" || name === "crew") && (
        <Circle cx={name === "you" ? 12 : 7} cy={7} r={4} />
      )}
    </Svg>
  );
}
export type StateKind =
  | "loading"
  | "empty"
  | "error"
  | "offline"
  | "permission-denied"
  | "pending-review"
  | "unavailable";
const states: Record<StateKind, string> = {
  loading: "Loading",
  empty: "Nothing here yet",
  error: "Something went wrong",
  offline: "You are offline",
  "permission-denied": "Location permission needed",
  "pending-review": "Awaiting review",
  unavailable: "Not available yet",
};
export function State({
  kind,
  detail,
  retry,
}: {
  kind: StateKind;
  detail: string;
  retry?: () => void;
}) {
  const c = useColors();
  const styles = useUiStyles();
  return (
    <View style={styles.state} accessibilityLiveRegion="polite">
      {kind === "loading" && <ActivityIndicator color={c.lime} />}
      <Label style={styles.subheading}>{states[kind]}</Label>
      <Label style={styles.muted}>{detail}</Label>
      {retry && <Button label="Try again" onPress={retry} secondary />}
    </View>
  );
}
export function useUiStyles() {
  const c = useColors();
  const gc = useGlassColors();
  return React.useMemo(
    () =>
      StyleSheet.create({
        text: {
          color: c.ice,
          fontSize: 15,
          lineHeight: 23,
          fontFamily: tokens.font.body,
        },
        heading: {
          fontFamily: tokens.font.display,
          fontSize: 34,
          lineHeight: 40,
          letterSpacing: -1,
          marginBottom: 24,
        },
        compactHeading: {
          fontFamily: tokens.font.display,
          fontSize: 28,
          lineHeight: 34,
          letterSpacing: -0.8,
          flexShrink: 1,
        },
        subheading: {
          fontFamily: tokens.font.display,
          fontSize: 22,
          lineHeight: 28,
        },
        eyebrow: {
          color: c.secondary,
          fontSize: 12,
          letterSpacing: 2,
          marginBottom: 12,
        },
        page: { flex: 1, backgroundColor: c.ink },
        content: { padding: 24, paddingBottom: 36, gap: 12 },
        muted: { color: c.secondary },
        button: {
          minHeight: 52,
          paddingVertical: 14,
          paddingHorizontal: 20,
          backgroundColor: c.action,
          borderRadius: tokens.radius.button,
          justifyContent: "center",
          marginVertical: 6,
        },
        secondaryButton: {
          backgroundColor: gc.glassElevated,
          borderColor: gc.glassBorder,
          borderWidth: 1,
        },
        state: { paddingVertical: 28, gap: 12 },
        row: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderColor: gc.glassBorder,
        },
        metric: {
          fontFamily: tokens.font.display,
          fontSize: 62,
          lineHeight: 72,
          fontVariant: ["tabular-nums"],
        },
      }),
    [c, gc],
  );
}
