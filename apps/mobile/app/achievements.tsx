import React, { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useReducedMotion } from "react-native-reanimated";
import { router } from "expo-router";
import { useColors } from "../src/appearance";
import { Notice, ProgressTrack, SectionTitle, Surface } from "../src/consumer";
import { IconAction } from "../src/fitness/ui";
import { useFitness } from "../src/fitness/use-fitness";
import {
  BadgeEmblem,
  useAchievements,
  type Achievement,
} from "../src/fitness/achievements";
import { useSocial } from "../src/social/context";
import { useCommunity } from "../src/community/use-community";
import { challengePeriod } from "../src/community/CommunityChallenges";
import { isPersonal } from "../src/community/model";
import { useReduceMotion } from "../src/session";
import { Label, Page } from "../src/ui";

export default function Achievements() {
  const c = useColors();
  const { facts, owner, loaded, error } = useFitness();
  const badges = useAchievements(facts);
  const community = useCommunity(facts, loaded && !error);
  const { social, enabled } = useSocial();
  const reduced = useReduceMotion();
  const systemReduced = useReducedMotion();
  const [selection, select] = useState<{ id: string; owner: string | null }>();
  const collection: Achievement[] = [
    ...badges.filter((b) => !b.competitive || !!social),
    ...community.completed.map((r) => ({
      id: r.key,
      name: r.name,
      detail: r.description + " · " + challengePeriod(r),
      date: r.completed,
      progress: 1,
      competitive: !isPersonal(r.metric),
    })),
  ];
  const selected =
    selection?.owner === owner
      ? collection.find((b) => b.id === selection?.id)
      : undefined;
  const earned = collection.filter((b) => b.date !== undefined);
  const others = collection.filter((b) => b.date === undefined);
  const status = (b: Achievement) =>
    b.date !== undefined
      ? "Unlocked"
      : b.progress
        ? Math.floor(b.progress * 100) + "% complete"
        : "Locked";
  const grid = (items: Achievement[]) => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {items.map((b) => (
        <Surface key={b.id} style={{ width: "31%", flexGrow: 1, padding: 5 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={b.name + ", " + status(b)}
            onPress={() => select({ id: b.id, owner })}
            style={({ pressed }) => [
              {
                alignItems: "center",
                gap: 5,
                minHeight: 110,
                paddingVertical: 7,
              },
              pressed && { opacity: 0.7 },
            ]}
          >
            <BadgeEmblem badge={b} size={53} />
            <Label
              numberOfLines={2}
              style={{ textAlign: "center", fontSize: 12, lineHeight: 16 }}
            >
              {b.name}
            </Label>
            <Label
              style={{
                textAlign: "center",
                color: b.date !== undefined ? c.lime : c.secondary,
                fontSize: 10,
              }}
            >
              {status(b)}
            </Label>
          </Pressable>
        </Surface>
      ))}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Page
        compact
        title="Achievements"
        action={
          <IconAction
            icon="back"
            label="Back to You"
            onPress={() => router.dismissTo("/(tabs)/you")}
          />
        }
      >
        <Surface style={{ borderTopWidth: 2, borderTopColor: c.lime }}>
          <SectionTitle
            title={earned.length + " unlocked"}
            detail="Your activity and territory milestones"
          />
        </Surface>
        {!!earned.length && (
          <>
            <SectionTitle title="Unlocked" />
            {grid(earned)}
          </>
        )}
        {!!others.length && (
          <>
            <SectionTitle title="In the collection" />
            {grid(others)}
          </>
        )}
        {!social && (
          <Notice
            icon="arena"
            title={
              enabled
                ? "Territory badges unavailable"
                : "Sign in for territory badges"
            }
          />
        )}
      </Page>
      {selected && (
        <Modal
          animationType={reduced || systemReduced ? "none" : "fade"}
          onRequestClose={() => select(undefined)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
            <Page
              compact
              title={selected.name}
              action={
                <IconAction
                  icon="close"
                  label="Close achievement"
                  onPress={() => select(undefined)}
                />
              }
            >
              <Surface style={{ alignItems: "center", padding: 24 }}>
                <BadgeEmblem badge={selected} size={126} />
                <Label style={{ color: c.lime }}>{status(selected)}</Label>
              </Surface>
              <SectionTitle title="Requirement" />
              <Label>{selected.detail}</Label>
              <ProgressTrack
                label="Achievement progress"
                fraction={selected.progress}
              />
              {selected.date !== undefined && (
                <Label>
                  Unlocked {new Date(selected.date).toLocaleDateString()}
                </Label>
              )}
            </Page>
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  );
}
