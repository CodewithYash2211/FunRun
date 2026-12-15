import React, { useRef, useState } from "react";
import { useAvatar } from "./avatar";
import { PhotoViewer } from "./PhotoViewer";
import {
  Image,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { router } from "expo-router";
import { Label, Icon, useUiStyles, type IconName } from "../ui";

import { useColors, useGlassColors } from "../appearance";
import { GlassSheen } from "../GlassSheen";
import { RouteInk } from "../running/RouteInk";
import { statistics } from "../running/model";
import { distanceLabel, paceLabel, type Fact, type Units } from "./model";
import { clock } from "../running/model";

export function IconAction({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
}) {
  const gc = useGlassColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: 44,
        minHeight: 44,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        pointerEvents="none"
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: gc.glassLens,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: gc.glassBorder,
          borderTopColor: gc.glassEdge,
        }}
      >
        <GlassSheen radius={17} variant="lens" />
        <Icon name={icon} />
      </View>
    </Pressable>
  );
}

export function CompactAction({
  label,
  onPress,
  disabled,
  secondary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={{
        minHeight: 44,
        justifyContent: "center",
        paddingHorizontal: 8,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Label style={{ color: secondary ? c.secondary : c.lime, fontSize: 13 }}>
        {label}
      </Label>
    </Pressable>
  );
}

export function Avatar({
  name,
  size = 42,
  athlete,
  photo,
  viewable = true,
  onFallbackPress,
}: {
  name?: string;
  size?: number;
  athlete?: string;
  photo?: string;
  viewable?: boolean;
  onFallbackPress?: () => void;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const { record, fresh, scope } = useAvatar(athlete);
  const uri = photo ?? record?.uri;
  const [failed, fail] = useState<string>();
  const [viewer, setViewer] = useState<{
    scope: string;
    uri?: string;
    failed: boolean;
  }>();
  const attempts = useRef(0);
  const request = useRef(0);
  const open = viewer && viewer.scope === scope ? viewer : undefined;
  const enabled = viewable && !!scope && !!uri && failed !== uri;
  const load = () => {
    const id = ++request.current;
    setViewer({ scope, failed: false });
    void fresh().then(
      (next) => {
        if (request.current === id)
          setViewer({ scope, uri: next, failed: !next });
      },
      () => {
        if (request.current === id) setViewer({ scope, failed: true });
      },
    );
  };
  const letters = name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => Array.from(s)[0]?.toUpperCase())
    .join("");
  const face = (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: gc.glassElevated,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {uri && failed !== uri ? (
        <Image
          accessibilityIgnoresInvertColors
          source={{ uri }}
          resizeMode="cover"
          onError={() => {
            fail(uri);
          }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : letters ? (
        <Label style={{ color: c.lime, fontSize: size * 0.28 }}>
          {letters}
        </Label>
      ) : (
        <Icon name="you" />
      )}
    </View>
  );
  return (
    <>
      {enabled || onFallbackPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            enabled
              ? name
                ? `View ${name}'s profile photo`
                : "View profile photo"
              : "Your profile"
          }
          style={{
            minWidth: 44,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
          onPress={
            enabled
              ? () => {
                  attempts.current = 0;
                  load();
                }
              : onFallbackPress
          }
        >
          {face}
        </Pressable>
      ) : (
        face
      )}
      {open && (
        <PhotoViewer
          uri={open.uri}
          failed={open.failed}
          reload={() => {
            if (attempts.current++ === 0) load();
            else setViewer({ scope, failed: true });
          }}
          close={() => {
            request.current++;
            setViewer(undefined);
          }}
        />
      )}
    </>
  );
}
export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const gc = useGlassColors();
  const styles = useUiStyles();
  return (
    <View
      style={{
        gap: 8,
        borderTopWidth: 1,
        borderColor: gc.glassBorder,
        paddingTop: 14,
        marginTop: 6,
      }}
    >
      <Label accessibilityRole="header" style={styles.subheading}>
        {title}
      </Label>
      {children}
    </View>
  );
}
export function Tabs<T extends string>({
  values,
  value,
  onChange,
}: {
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  const gc = useGlassColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
      {values.map((s) => (
        <Pressable
          key={s}
          accessibilityRole="button"
          accessibilityState={{ selected: s === value }}
          onPress={() => onChange(s)}
          style={{
            minHeight: 44,
            paddingHorizontal: 12,
            justifyContent: "center",
            borderBottomWidth: 2,
            borderColor: s === value ? c.lime : gc.glassBorder,
          }}
        >
          <Label
            style={{ color: s === value ? c.lime : c.secondary, fontSize: 13 }}
          >
            {s}
          </Label>
        </Pressable>
      ))}
    </View>
  );
}
export function Field(props: TextInputProps) {
  const c = useColors();
  const gc = useGlassColors();
  return (
    <TextInput
      {...props}
      placeholderTextColor={c.secondary}
      style={{
        color: c.ice,
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderBottomWidth: 1,
        borderColor: gc.glassBorder,
        minHeight: 46,
      }}
    />
  );
}
export function Metric({ value, label }: { value: string; label: string }) {
  const c = useColors();
  return (
    <View style={{ minWidth: 80, flexGrow: 1 }}>
      <Label
        style={{
          fontFamily: "SpaceGrotesk_700Bold",
          fontSize: 23,
          lineHeight: 29,
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Label>
      <Label style={{ fontSize: 12, color: c.secondary }}>{label}</Label>
    </View>
  );
}
export function Bars({
  values,
  units,
}: {
  values: { label: string; value: number }[];
  units: Units;
}) {
  const c = useColors();
  const top = Math.max(1, ...values.map((v) => v.value));
  return (
    <View
      accessibilityLabel={values
        .map((v) => v.label + " " + distanceLabel(v.value, units))
        .join(", ")}
      accessible
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 3,
        minHeight: values.some(({ value }) => value > 0) ? 72 : 28,
      }}
    >
      {values.map((v, i) => (
        <View key={i} style={{ flex: 1, alignItems: "center" }}>
          <View
            style={{
              height: Math.max(2, (50 * v.value) / top),
              width: "75%",
              minWidth: 3,
              backgroundColor: v.value ? c.lime : c.line,
              borderRadius: 2,
            }}
          />
          {values.length <= 12 && (
            <Label
              numberOfLines={1}
              style={{ fontSize: 11, lineHeight: 18, color: c.secondary }}
            >
              {v.label}
            </Label>
          )}
        </View>
      ))}
    </View>
  );
}
export function ActivityRow({
  item,
  units,
  archive = false,
}: {
  item: Fact;
  units: Units;
  archive?: boolean;
}) {
  const c = useColors();
  const gc = useGlassColors();
  const { a, m } = item;
  const title = a.name || "Outdoor " + a.mode.toLowerCase();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title + " activity details"}
      onPress={() =>
        router.push({
          pathname: "/record",
          params: { saved: a.id, ...(archive ? { archive: "yes" } : {}) },
        })
      }
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderColor: gc.glassBorder,
      }}
    >
      <View
        style={{
          width: 64,
          minHeight: 48,
          backgroundColor: gc.glassElevated,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {a.segments.some((s) => s.points.length > 1) ? (
          <RouteInk lines={statistics(a).lines} height={45} />
        ) : (
          <Icon name="go" color={c.secondary} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Label numberOfLines={1}>{title}</Label>
        <Label style={{ fontSize: 12, color: c.secondary }}>
          {a.mode} ·{" "}
          {new Date(a.started).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </Label>
        <Label style={{ fontSize: 13 }}>
          {distanceLabel(m.distance, units)} · {clock(m.moving)} ·{" "}
          {paceLabel(m.pace, units)}
        </Label>
      </View>
      <Icon name="arrow" color={c.secondary} />
    </Pressable>
  );
}
