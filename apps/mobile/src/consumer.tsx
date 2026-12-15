import React, { useEffect } from "react";
import { Pressable, View, StyleSheet, type ViewStyle } from "react-native";
import Animated, {
  ReduceMotion,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { useColors, useGlassColors } from "./appearance";
import { useReduceMotion } from "./session";
import { motion, tokens } from "./theme";
import { Icon, Label, type IconName } from "./ui";
import { GlassSheen } from "./GlassSheen";

export function Surface({
  children,
  style,
  raised = false,
}: React.PropsWithChildren<{ style?: ViewStyle; raised?: boolean }>) {
  const { glassPrimary, glassRaised, glassEdge, glassBorder, glassCardShadow } =
    useGlassColors();
  return (
    <View
      style={[
        s.surface,
        {
          backgroundColor: raised ? glassRaised : glassPrimary,
          borderColor: glassBorder,
          borderTopColor: glassEdge,
          boxShadow: glassCardShadow,
        },
        style,
      ]}
    >
      <GlassSheen radius={style?.borderRadius ?? tokens.radius.card} />
      {children}
    </View>
  );
}

export function SectionTitle({
  title,
  detail,
  action,
}: {
  title: string;
  detail?: string;
  action?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <View style={s.header}>
      <View style={{ flex: 1, gap: 2 }}>
        <Label accessibilityRole="header" style={s.title}>
          {title}
        </Label>
        {!!detail && (
          <Label style={{ color: c.secondary, fontSize: 12 }}>{detail}</Label>
        )}
      </View>
      {action}
    </View>
  );
}

export function Row({
  icon,
  title,
  detail,
  value,
  onPress,
  trailing,
}: {
  icon?: IconName;
  title: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const content = (
    <>
      {icon && (
        <View style={[s.icon, { backgroundColor: gc.glassElevated }]}>
          <Icon name={icon} color={c.lime} size={19} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Label style={{ fontFamily: tokens.font.strong }}>{title}</Label>
        {!!detail && (
          <Label style={{ fontSize: 12, lineHeight: 18, color: c.secondary }}>
            {detail}
          </Label>
        )}
      </View>
      {!!value && (
        <Label
          style={{
            color: c.secondary,
            fontSize: 12,
            flexShrink: 1,
            textAlign: "right",
          }}
        >
          {value}
        </Label>
      )}
      {trailing ??
        (onPress && <Icon name="chevron" size={15} color={c.secondary} />)}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, value].filter(Boolean).join(", ")}
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        pressed && { backgroundColor: gc.glassElevated },
      ]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={s.row}>{content}</View>
  );
}

export function Notice({
  icon = "info",
  title,
  detail,
}: {
  icon?: IconName;
  title: string;
  detail?: string;
}) {
  const c = useColors();
  return (
    <Surface style={{ padding: 12 }}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
        <Icon name={icon} color={c.lime} size={19} />
        <View style={{ flex: 1 }}>
          <Label style={{ fontFamily: tokens.font.strong }}>{title}</Label>
          {!!detail && (
            <Label style={{ fontSize: 13, color: c.secondary }}>{detail}</Label>
          )}
        </View>
      </View>
    </Surface>
  );
}

export function ProgressTrack({
  fraction,
  label,
  color,
}: {
  fraction: number;
  label: string;
  color?: string;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const value = Number.isFinite(fraction)
    ? Math.max(0, Math.min(1, fraction))
    : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{
        height: 5,
        borderRadius: 3,
        backgroundColor: gc.glassBorder,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height: 5,
          width: `${value * 100}%`,
          borderRadius: 3,
          backgroundColor: color ?? c.lime,
        }}
      />
    </View>
  );
}

function Segment({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const reduceMotion = useReduceMotion()
    ? ReduceMotion.Always
    : ReduceMotion.System;
  const fill = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    fill.value = withTiming(selected ? 1 : 0, {
      duration: motion.selection,
      reduceMotion,
    });
  }, [fill, reduceMotion, selected]);
  const style = useAnimatedStyle(() => ({ opacity: fill.value }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      aria-selected={selected}
      onPress={onPress}
      style={s.segment}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: gc.glassAccent, borderRadius: 8 },
          style,
        ]}
      />
      <Label
        style={{
          color: selected ? c.onAccent : c.secondary,
          fontSize: 12,
          lineHeight: 16,
          textAlign: "center",
          fontFamily: tokens.font.strong,
        }}
      >
        {label}
      </Label>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (item: T) => void;
}) {
  const gc = useGlassColors();
  return (
    <View
      style={[
        s.segments,
        {
          backgroundColor: gc.glassPrimary,
          borderColor: gc.glassBorder,
          borderTopColor: gc.glassEdge,
        },
      ]}
    >
      <GlassSheen radius={12} />
      {options.map((option) => (
        <Segment
          key={option}
          label={option}
          selected={option === value}
          onPress={() => onChange(option)}
        />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  surface: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: tokens.radius.card,
    padding: 14,
    gap: 10,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontFamily: tokens.font.display, fontSize: 19, lineHeight: 25 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  icon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
  },
  segments: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    flexDirection: "row",
    gap: 2,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
});
