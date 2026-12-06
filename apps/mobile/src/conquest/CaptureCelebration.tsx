import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import Storage from "@react-native-async-storage/async-storage";
import type { GameplayReceipt } from "@funrun/shared";
import { router } from "expo-router";
import { Button, Icon, Label, useUiStyles } from "../ui";

import { useColors } from "../appearance";
import { formatArea } from "./geometry";
import { distanceLabel, type Units } from "../fitness/model";

export function CaptureCelebration({
  actor,
  activityId,
  receipt,
  distance,
  units,
}: {
  actor: string;
  activityId: string;
  receipt: GameplayReceipt | undefined;
  distance: number;
  units: Units;
}) {
  const colors = useColors();
  const styles = useUiStyles();
  const accepted =
    receipt?.status === "claimed" ||
    receipt?.status === "contested" ||
    receipt?.status === "defended";
  const key = accepted
    ? "funrun.capture-celebration." +
      actor +
      "." +
      activityId +
      "." +
      receipt.status
    : undefined;
  const [visible, setVisible] = useState<string>();
  useEffect(() => {
    if (!key) return;
    let live = true;
    void Storage.getItem(key)
      .then((value) => {
        if (!live || value) return;
        setVisible(key);
        void Storage.setItem(key, "yes").catch(() => {});
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key]);
  if (!key || visible !== key || !receipt) return null;
  const showCaptured = () => {
    if (receipt.status !== "claimed") return;
    const shape = receipt.territory.geometry;
    if (!shape) return;
    const coords =
      shape.type === "Polygon"
        ? shape.coordinates.flat()
        : shape.coordinates.flat(2);
    if (!coords.length) return;
    const [w, s, e, n] = coords.reduce(
      ([w, s, e, n], [x, y]) => [
        Math.min(w, x),
        Math.min(s, y),
        Math.max(e, x),
        Math.max(n, y),
      ],
      [180, 90, -180, -90],
    );
    const zoom = Math.max(
      5,
      Math.min(
        17,
        Math.floor(Math.log2(125 / Math.max(e - w, n - s, 0.00001))) - 1,
      ),
    );
    router.push({
      pathname: "/(tabs)/explore",
      params: {
        focus: [(w + e) / 2, (s + n) / 2, zoom].join(","),
        territory: receipt.territory.id,
      },
    });
  };
  return (
    <Animated.View
      entering={FadeInDown.duration(320).reduceMotion(ReduceMotion.System)}
      style={{
        backgroundColor: colors.navy,
        borderLeftWidth: 3,
        borderColor: colors.lime,
        padding: 14,
        gap: 6,
      }}
    >
      <Icon name="arena" color={colors.lime} />
      <Label style={styles.subheading}>
        {receipt.status === "claimed"
          ? receipt.rivalAreaExcluded
            ? "Unclaimed ground awarded"
            : "Congratulations!"
          : receipt.status === "defended"
            ? "Territory defended"
            : "Attack successful"}
      </Label>
      {receipt.status === "claimed" ? (
        <>
          <Label>
            {receipt.claimOutcome === "expanded"
              ? "Territory expanded"
              : "New territory captured"}{" "}
            · {formatArea(receipt.territory.areaM2, units)}
          </Label>
          <Label>{distanceLabel(distance, units)} recorded</Label>
          {receipt.territory.geometry && (
            <Button
              label="View territory on map"
              secondary
              onPress={showCaptured}
            />
          )}
        </>
      ) : (
        <Label>
          {receipt.status === "defended"
            ? "You retained your territory."
            : "The defense window has started."}
        </Label>
      )}
      <View>
        <Button
          label="Dismiss result"
          secondary
          onPress={() => setVisible(undefined)}
        />
      </View>
    </Animated.View>
  );
}
