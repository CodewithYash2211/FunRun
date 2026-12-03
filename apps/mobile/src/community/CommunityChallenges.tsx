import React, { useRef, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { router } from "expo-router";
import { useColors } from "../appearance";
import { useSession } from "../session";
import {
  Button,
  Icon,
  Label,
  Page,
  State,
  useUiStyles,
  type IconName,
} from "../ui";
import { useFitness } from "../fitness/use-fitness";
import { usePreferences } from "../fitness/preferences";
import { distanceLabel, type Units } from "../fitness/model";
import { CompactAction, IconAction } from "../fitness/ui";
import { Notice, ProgressTrack, SectionTitle, Surface } from "../consumer";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokens } from "../theme";
import { isPersonal, type CommunityRecord } from "./model";
import { useCommunity } from "./use-community";

const icons: Record<string, IconName> = {
  "weekly-10k": "go",
  weekend: "sun",
  "monthly-50k": "calendar",
  century: "trophy",
  consistency: "target",
  "ground-hunter": "explore",
  guardian: "arena",
};
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const challengePeriod = (record: CommunityRecord) =>
  `${shortDate(record.startsAt)} – ${shortDate(record.endsAt)}`;
const endsAt = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
function amount(record: CommunityRecord, value: number, units: Units) {
  if (record.metric === "distance") return distanceLabel(value, units);
  if (record.metric === "days")
    return `${value} ${value === 1 ? "day" : "days"}`;
  if (record.metric === "defended")
    return `${value} ${value === 1 ? "defense" : "defenses"}`;
  return `${value} ${value === 1 ? "territory" : "territories"}`;
}

export function CommunityChallenges() {
  const fitness = useFitness();
  const community = useCommunity(
    fitness.facts,
    fitness.loaded && !fitness.error,
  );
  const {
    prefs: { units },
  } = usePreferences();
  const { reduced } = useSession();
  const reducedBySystem = useReducedMotion();
  const colors = useColors();
  const styles = useUiStyles();
  const [joining, setJoining] = useState<string>();
  const [details, setDetails] = useState<string>();
  const pending = useRef(false);
  const [failure, setFailure] = useState("");
  const [dismissed, setDismissed] = useState<Record<string, true>>({});
  const award =
    community.achievement &&
    !dismissed[`${community.actor}:${community.achievement.key}`]
      ? community.achievement
      : undefined;
  const join = async (item: CommunityRecord) => {
    if (pending.current) return;
    pending.current = true;
    setJoining(item.key);
    setFailure("");
    try {
      await community.join(item);
    } catch (e) {
      setFailure(
        e instanceof Error ? e.message : "Could not join this challenge.",
      );
    } finally {
      pending.current = false;
      setJoining(undefined);
    }
  };
  const dismiss = () => {
    if (!award) return;
    setDismissed((old) => ({
      ...old,
      [`${community.actor}:${award.key}`]: true,
    }));
    void community.dismiss(award.key).catch(() => {});
  };

  if (!community.records)
    return (
      <State
        kind={community.error ? "offline" : "loading"}
        detail={
          community.error
            ? "Community challenges could not be loaded."
            : "Loading community challenges…"
        }
        retry={community.error ? () => void community.refresh() : undefined}
      />
    );
  const discover = community.records.current.filter(
    (r) => !r.joinedAt && r.joinable,
  );
  const upcoming = community.records.current.filter(
    (r) => !r.joinedAt && !r.joinable && Date.parse(r.startsAt) > Date.now(),
  );
  const featured = discover[0];
  const currentKey = new Set(community.records.current.map((r) => r.key));
  const active = community.records.joined.filter(
    (r) => r.completed === undefined && currentKey.has(r.key),
  );
  const selected = [...community.records.current, ...community.completed].find(
    (r) => r.key === details,
  );
  const progressOf = (r: CommunityRecord) =>
    r.joinedAt &&
    isPersonal(r.metric) &&
    r.completed === undefined &&
    (!fitness.loaded || !!fitness.error)
      ? undefined
      : r.progress;
  const progressText = (r: CommunityRecord) => {
    const progress = progressOf(r);
    return progress === undefined
      ? "Progress unavailable"
      : `${amount(r, progress, units)} / ${amount(r, r.target, units)}`;
  };
  const emblem = (r: CommunityRecord, size: number) => (
    <View
      style={{
        width: size + 18,
        height: size + 18,
        borderRadius: size,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.lime,
        backgroundColor: colors.elevated,
      }}
    >
      <Icon size={size} name={icons[r.code] ?? "target"} color={colors.lime} />
    </View>
  );
  const card = (r: CommunityRecord, feature = false) => (
    <Surface
      key={r.key}
      style={
        feature
          ? {
              padding: 17,
              borderTopWidth: 3,
              borderTopColor: colors.lime,
              backgroundColor: colors.elevated,
            }
          : { padding: 10 }
      }
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${r.name} challenge`}
        onPress={() => setDetails(r.key)}
        style={({ pressed }) => [
          {
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            minHeight: 48,
          },
          pressed && { opacity: 0.7 },
        ]}
      >
        {emblem(r, feature ? 36 : 20)}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Label
            style={{
              fontFamily: tokens.font.display,
              fontSize: feature ? 26 : 16,
              lineHeight: feature ? 31 : 22,
            }}
          >
            {r.name}
          </Label>
          <Label style={{ color: colors.secondary, fontSize: 12 }}>
            {r.completed !== undefined
              ? `Badge earned · ${new Date(r.completed).toLocaleDateString()}`
              : r.joinedAt
                ? `Ends ${shortDate(r.endsAt)} · ${endsAt(r.endsAt)}`
                : r.joinable
                  ? amount(r, r.target, units)
                  : `Starts ${shortDate(r.startsAt)} · ${endsAt(r.startsAt)}`}
          </Label>
        </View>
        <Icon name="chevron" size={15} color={colors.secondary} />
      </Pressable>
      {feature && (
        <Label
          style={{ color: colors.secondary, fontSize: 13 }}
          numberOfLines={2}
        >
          {r.description}
        </Label>
      )}
      {r.joinedAt && r.completed === undefined && (
        <>
          <Label style={{ fontSize: 13, color: colors.lime }}>
            {progressText(r)}
            {progressOf(r) !== undefined
              ? ` · ${Math.min(100, Math.floor((r.progress / r.target) * 100))}%`
              : ""}
          </Label>
          {progressOf(r) !== undefined && (
            <ProgressTrack
              fraction={r.progress / r.target}
              label={`${r.name} progress`}
            />
          )}
        </>
      )}
    </Surface>
  );

  return (
    <>
      {!community.actor && (
        <CompactAction
          label="Sign in to join challenges"
          onPress={() => router.push("/account")}
        />
      )}
      {!community.online && (
        <Notice
          title={
            community.error
              ? "Offline · showing saved challenges."
              : "Showing last synced challenges."
          }
        />
      )}
      {!community.online && (
        <CompactAction
          label="Refresh challenges"
          onPress={() => void community.refresh()}
        />
      )}
      {!!active.length && (
        <>
          <SectionTitle title="My challenges" />
          {active.map((r) => card(r))}
        </>
      )}
      {featured && (
        <>
          <SectionTitle title="Featured challenge" />
          {card(featured, true)}
        </>
      )}
      <SectionTitle title="Discover challenges" />
      {discover.length > 1 ? (
        discover.slice(1).map((r) => card(r))
      ) : (
        <Notice icon="target" title="No additional challenges this period" />
      )}
      {!!upcoming.length && (
        <>
          <SectionTitle title="Upcoming" />
          {upcoming.map((r) => card(r))}
        </>
      )}
      {community.actor && (
        <>
          <SectionTitle title="Completed" />
          {community.completed.length ? (
            community.completed.map((r) => card(r))
          ) : (
            <Notice
              icon="trophy"
              title="Your earned challenge badges will appear here"
            />
          )}
        </>
      )}
      {!!selected && (
        <Modal
          animationType={reduced || reducedBySystem ? "none" : "slide"}
          onRequestClose={() => setDetails(undefined)}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: colors.ink }}>
            <Page
              compact
              title={selected.name}
              action={
                <IconAction
                  icon="close"
                  label="Close challenge details"
                  onPress={() => setDetails(undefined)}
                />
              }
            >
              <Surface
                style={{
                  alignItems: "flex-start",
                  borderTopWidth: 3,
                  borderTopColor: colors.lime,
                }}
              >
                {emblem(selected, 44)}
                <Label
                  style={{
                    fontFamily: tokens.font.display,
                    fontSize: 26,
                    lineHeight: 32,
                  }}
                >
                  {amount(selected, selected.target, units)}
                </Label>
                <Label>{selected.description}</Label>
                <Label style={styles.muted}>
                  {new Date(selected.startsAt).toLocaleString()} –{" "}
                  {new Date(selected.endsAt).toLocaleString()}
                </Label>
              </Surface>
              <SectionTitle
                title={
                  isPersonal(selected.metric)
                    ? "Personal progress"
                    : "Verified territory progress"
                }
              />
              <Label>
                {selected.joinedAt
                  ? progressText(selected)
                  : selected.joinable
                    ? "Join to start tracking your progress."
                    : "This challenge is upcoming."}
              </Label>
              {selected.joinedAt && progressOf(selected) !== undefined && (
                <ProgressTrack
                  fraction={selected.progress / selected.target}
                  label="Challenge progress"
                />
              )}
              <Label style={styles.muted}>
                {isPersonal(selected.metric)
                  ? "Eligible measured activities saved on this device count after joining."
                  : "Only server-verified territory results count after joining."}{" "}
                Periods follow UTC and dates shown here are local.
              </Label>
              <Notice
                icon="trophy"
                title={
                  selected.completed !== undefined
                    ? "Completion badge earned"
                    : "Completion badge"
                }
                detail={
                  selected.completed !== undefined
                    ? new Date(selected.completed).toLocaleDateString()
                    : "Finish the challenge to earn this badge."
                }
              />
              {!selected.joinedAt && community.actor && selected.joinable && (
                <Button
                  label="Join challenge"
                  loading={joining === selected.key}
                  disabled={!!joining || !community.online}
                  onPress={() => void join(selected)}
                />
              )}
              {!!failure && (
                <Label accessibilityLiveRegion="polite">{failure}</Label>
              )}
            </Page>
          </SafeAreaView>
        </Modal>
      )}
      {!!award && (
        <Modal
          transparent
          animationType={reduced || reducedBySystem ? "none" : "fade"}
          onRequestClose={dismiss}
        >
          <View
            style={{
              flex: 1,
              padding: 24,
              justifyContent: "center",
              backgroundColor: "rgba(0,0,0,0.65)",
            }}
          >
            <View
              accessibilityViewIsModal
              style={{
                backgroundColor: colors.navy,
                borderColor: colors.line,
                borderWidth: 1,
                borderRadius: 12,
                padding: 22,
                gap: 12,
              }}
            >
              <Icon name="trophy" color={colors.lime} />
              <Label accessibilityRole="header" style={styles.subheading}>
                Congratulations
              </Label>
              <Label>
                {award.name} complete · {amount(award, award.target, units)}
              </Label>
              <Label style={styles.muted}>
                Your badge is available in Achievements.
              </Label>
              <Button label="Done" onPress={dismiss} />
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}
