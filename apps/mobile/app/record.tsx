import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  BackHandler,
  Platform,
  Switch,
  TextInput,
  View,
  Share,
  Linking,
  AppState,
} from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { ZoomIn, ReduceMotion } from "react-native-reanimated";
import { Button, Heading, Label, Page, useUiStyles } from "../src/ui";

import { useColors } from "../src/appearance";
import RunningMap from "../src/maps/RunningMap";
import { shareCard } from "../src/running/activity-share";
import { ExportButton } from "../src/running/export-button";
import { StoryCard } from "../src/running/StoryCard";
import { useConquest } from "../src/conquest/context";
import { CaptureSummary, ChallengeSetup } from "../src/conquest/ui";
import {
  formatDistance,
  insidePreview,
  type TerritoryOverlay,
} from "../src/conquest/geometry";
import { change, draft, history, writeSaved } from "../src/running/storage";
import { holdActivityAction } from "../src/running/restart-guard";
import { useAuth } from "../src/auth";
import { useSession } from "../src/session";
import { usePreferences } from "../src/fitness/preferences";
import {
  activityOwner,
  canReadActivity,
  distanceLabel,
  metersPerUnit,
  paceLabel,
} from "../src/fitness/model";
import {
  setupReadiness,
  waitForRecordingFix,
  type ReadinessStatus,
} from "../src/running/readiness";
import { useSocial } from "../src/social/context";
import { CaptureCelebration } from "../src/conquest/CaptureCelebration";
import { Field } from "../src/fitness/ui";
import {
  collect,
  enable,
  finalPosition,
  watchReadiness,
  stop,
  running,
} from "../src/running/gps";
import {
  clock,
  addSamples,
  save,
  finish,
  pause,
  resume,
  started,
  statistics,
  type Activity,
  type Mode,
  type Goal,
} from "../src/running/model";

function waitForForeground(signal: AbortSignal) {
  if (
    AppState.currentState !== "background" &&
    AppState.currentState !== "inactive"
  )
    return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer);
      subscription.remove();
      signal.removeEventListener("abort", cancel);
      if (error) reject(error);
      else resolve();
    };
    const cancel = () => finish();
    const timer = setTimeout(
      () => finish(Error("Return to FunRun to start recording.")),
      8000,
    );
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") finish();
    });
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
  });
}

export default function RecordActivity() {
  const c = useColors();
  const styles = useUiStyles();
  const game = useConquest();
  const social = useSocial();
  const { session, loading } = useAuth();
  const { pulse, reduced } = useSession();
  const { prefs, ready: preferencesReady } = usePreferences();
  const focused = useIsFocused();
  const owner = session?.user.id ?? null;
  const { saved, archive } = useLocalSearchParams<{
    saved?: string;
    archive?: string;
  }>();
  const fromArchive = archive === "yes";
  const [stored, set] = useState<Activity | null>(null),
    [mode, setMode] = useState<Mode>("Run"),
    [backgroundChoice, setBackground] = useState<boolean>();
  const background =
    Platform.OS !== "web" && (backgroundChoice ?? prefs.background);
  const a =
    stored &&
    !loading &&
    (!saved || stored.id === saved) &&
    (canReadActivity(stored, owner, fromArchive) ||
      (!saved && owner === null && activityOwner(stored) === undefined))
      ? stored
      : null;
  const [count, setCount] = useState<number | null>(null);
  const [startStatus, setStartStatus] = useState("");
  const [deleteSaved, setDeleteSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const countdownController = useRef<AbortController>(null);
  const checkingPermissions = useRef(false);
  const [foreground, setForeground] = useState(
    AppState.currentState !== "background" &&
      AppState.currentState !== "inactive",
  );
  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => {
      setForeground(state !== "background" && state !== "inactive");
      if (state === "background" && !checkingPermissions.current)
        countdownController.current?.abort();
    });
    return () => {
      listener.remove();
      countdownController.current?.abort();
    };
  }, [owner]);
  useEffect(() => {
    if (!focused) countdownController.current?.abort();
  }, [focused]);
  const [unit, setUnit] = useState<Goal["unit"] | null>(null),
    [target, setTarget] = useState(""),
    [name, setName] = useState("");
  const [gpsStatus, setGpsStatus] = useState<ReadinessStatus>({
    state: "searching",
  });
  const gps = useMemo(() => setupReadiness(watchReadiness, setGpsStatus), []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    [showMap, map] = useState(false),
    [loaded, setLoaded] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!focused || !foreground || !loaded || !!a || !!saved || loading) return;
    gps.start();
    return () => gps.stop();
  }, [focused, foreground, loaded, !!a, !!saved, loading, gps, owner]);
  const lock = useRef(false);
  const card = useRef<View>(null);
  const [withRoute, route] = useState(false);
  useEffect(() => {
    if (loading) return;
    let live = true;
    setLoaded(false);
    setError("");
    (async () => {
      if (saved) {
        const item = (await history()).find(
          (v) => v.id === saved && canReadActivity(v, owner, fromArchive),
        );
        if (live) {
          set(item ?? null);
          if (!item) setError("Activity was not found.");
        }
        return;
      }
      const item = await draft();
      if (!live) return;
      if (
        item &&
        !canReadActivity(item, owner) &&
        !(owner === null && activityOwner(item) === undefined)
      ) {
        set(null);
        setError(
          "A recording from a different profile is still on this device. Switch profiles to continue it.",
        );
        return;
      }
      // A relaunched foreground session has no live watcher. Do not count its interruption.
      if (item?.status === "recording" && !(await running(item.background))) {
        set(
          await change((d) =>
            d?.id === item.id
              ? pause(
                  d,
                  d.segments.at(-1)?.points.at(-1)?.timestamp ??
                    d.segments.at(-1)!.start,
                )
              : d,
          ),
        );
      } else set(item);
    })()
      .catch(() => {
        if (live) setError("Could not open local activities.");
      })
      .finally(() => {
        if (live) setLoaded(true);
      });
    return () => {
      live = false;
    };
  }, [saved, owner, fromArchive, loading]);
  useEffect(() => {
    if (a?.status !== "recording") return;
    let live = true;
    const timer = setInterval(() => {
      void draft()
        .then((value) => {
          if (live && value?.id === a.id) set(value);
        })
        .catch(() => {
          if (live) setError("Could not read the recording buffer.");
        });
    }, 1000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [a?.id, a?.status]);
  const perform = async (action: () => Promise<void>) => {
    if (lock.current) return;
    const release = holdActivityAction();
    if (!release) {
      setError("FunRun is preparing an app update. Try again shortly.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Activity action failed. Try again.",
      );
    } finally {
      release();
      lock.current = false;
      setBusy(false);
    }
  };
  const exit = () => router.dismissTo("/(tabs)/go");
  const authorizeStart = async (
    backgroundRecording: boolean,
    signal: AbortSignal,
  ) => {
    if (Platform.OS === "web") return;
    checkingPermissions.current = true;
    setStartStatus("Checking location permissions…");
    try {
      await enable(backgroundRecording);
      if (!signal.aborted) await waitForForeground(signal);
    } finally {
      checkingPermissions.current = false;
    }
  };
  const begin = async () => {
    const value = Number(target);
    if (unit && (!Number.isFinite(value) || value <= 0))
      throw Error("Enter a positive goal or choose No goal.");
    const controller = new AbortController();
    const { signal } = controller;
    countdownController.current = controller;
    try {
      await authorizeStart(background, signal);
      setStartStatus("Getting GPS signal...");
      const ready = await waitForRecordingFix(
        gps,
        prefs.countdown,
        signal,
        (tick) => {
          if (!signal.aborted) {
            setCount(tick);
            pulse();
          }
        },
        () => setStartStatus("Getting GPS signal..."),
      );
      if (!ready || signal.aborted) return;
      setStartStatus("Starting recording…");
      let created = false;
      const session = await change((existing) => {
        if (signal.aborted) return existing;
        if (existing)
          throw Error("Finish the existing recording before starting another.");
        const fix = gps.fresh(ready.cutoff);
        if (!fix)
          throw Error(
            "GPS became unavailable before recording could start. Try again.",
          );
        const initial = started(
          mode,
          fix.timestamp,
          background,
          unit
            ? {
                unit,
                value:
                  unit === "km"
                    ? (value * metersPerUnit(prefs.units)) / 1000
                    : value,
              }
            : undefined,
        );
        initial.owner = owner;
        if (game.actor && (game.selected || game.enabled)) {
          initial.gameplay = {
            actor: game.actor,
            challenge: game.selected?.ticket,
          };
        }
        created = true;
        return addSamples(initial, [fix]);
      });
      if (!session || !created) return;
      const cancelStart = async () => {
        await change((d) => (d?.id === session.id ? null : d));
      };
      if (signal.aborted) {
        await cancelStart();
        return;
      }
      try {
        await collect(session.id, session.background, () =>
          setError(
            "GPS or local storage interrupted. Try pausing and resuming.",
          ),
        );
      } catch {
        await stop().catch(() => {});
        if (signal.aborted) {
          await cancelStart();
          return;
        }
        set(
          await change((d) =>
            d?.id === session.id ? pause(d, Date.now()) : d,
          ),
        );
        throw Error("GPS could not start. Check permissions and resume.");
      }
      if (signal.aborted) {
        await stop().catch(() => {});
        await cancelStart();
        return;
      }
      game.clearSelection();
      set(session);
    } catch (e) {
      if (!signal.aborted) throw e;
    } finally {
      countdownController.current = null;
      setCount(null);
      setStartStatus("");
    }
  };
  const cancelCountdown = () => {
    countdownController.current?.abort();
    setError("Recording start cancelled.");
  };
  const transition = (action: (d: Activity) => Activity | null) =>
    change((d) => (d && a?.id === d.id ? action(d) : d));
  const discard = () => setConfirm(true);
  const deleteDraft = () =>
    void perform(async () => {
      await stop();
      await transition(() => null);
      setConfirm(false);
      set(null);
      exit();
    });
  const dialog = (
    <Modal
      visible={confirm}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (!busy) setConfirm(false);
      }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "#000A",
          padding: 24,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={{
            backgroundColor: c.navy,
            padding: 24,
            width: "100%",
            maxWidth: 420,
            borderRadius: 20,
          }}
        >
          <Heading>Discard this activity?</Heading>
          <Label>Your current recording will be permanently deleted.</Label>
          {a?.gameplay && a.status === "finishing" && (
            <Label>
              Any territory result already submitted remains with your account.
            </Label>
          )}
          {!!error && (
            <Label accessibilityLiveRegion="polite" style={{ color: c.coral }}>
              {error}
            </Label>
          )}
          <Button
            secondary
            label="Keep activity"
            disabled={busy}
            onPress={() => setConfirm(false)}
          />
          <Button
            label="Discard activity"
            loading={busy}
            onPress={deleteDraft}
          />
        </View>
      </View>
    </Modal>
  );
  const result = a ? statistics(a) : null;
  const ticket = a?.gameplay?.challenge;
  const overlay: TerritoryOverlay[] | undefined = ticket
    ? [
        {
          id: ticket.id,
          geometry: ticket.geometry,
          state: ticket.kind === "defense" ? "contested" : "attempt",
          mine: ticket.kind === "defense",
        },
      ]
    : undefined;
  const eligible = useMemo(
    () =>
      a && ticket
        ? insidePreview(statistics(a).lines, ticket.geometry)
        : undefined,
    [a, ticket],
  );
  const receipt = a ? game.receipt(a) : undefined;
  useEffect(() => {
    if (a && (a.status === "finishing" || a.status === "saved"))
      void game.submit(a);
  }, [a, game.submit]);
  useEffect(() => {
    if (
      Platform.OS !== "android" ||
      (a?.status !== "recording" && a?.status !== "paused")
    )
      return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => true,
    );
    return () => subscription.remove();
  }, [a?.status]);
  const active = a?.status === "recording" || a?.status === "paused";
  const summary = a?.status === "finishing" || a?.status === "saved";
  const currentFix = a?.segments.at(-1)?.points.at(-1);
  const quality = !currentFix
    ? (a?.segments.length ?? 0) > 1
      ? "Waiting for GPS fix after resume"
      : "Waiting for first activity sample"
    : Date.now() - currentFix.timestamp > 15000
      ? "Last usable fix · check signal"
      : "GPS fix · " + Math.round(currentFix.accuracy ?? 0) + " m";
  const toggle = () =>
    void perform(async () => {
      if (!a) return;
      const requested = Date.now();
      if (a.status === "recording") {
        // Close the measured window at the tap. Keeping the collector warm
        // lets the next window receive fixes immediately after Resume.
        set(await transition((d) => pause(d, requested)));
      } else {
        const attached = await running(a.background);
        if (!attached) {
          await enable(a.background);
          await stop();
        }
        const resumed = await transition((d) => resume(d, requested));
        if (!resumed || resumed.status !== "recording") return;
        set(resumed);
        if (attached) return;
        try {
          await collect(a.id, a.background, () => setError("GPS interrupted."));
        } catch {
          await stop().catch(() => {});
          set(await transition((d) => pause(d, Date.now())));
          throw Error(
            "Could not resume GPS. Check location settings and try Resume again.",
          );
        }
      }
    });
  const end = () =>
    void perform(async () => {
      const cutoff = Date.now();
      const fix =
        a?.status === "recording" ? await finalPosition(cutoff) : undefined;
      set(
        await transition((d) => finish(fix ? addSamples(d, [fix]) : d, cutoff)),
      );
      await stop();
    });
  const saveEdit = () =>
    void perform(async () => {
      if (!a || a.status !== "saved") return;
      const updated = { ...a, name: name.trim() || undefined };
      await writeSaved(a.id, (record) => {
        if (!canReadActivity(record, owner, fromArchive))
          throw Error("Activity is unavailable.");
        return { ...record, name: updated.name };
      });
      set(updated);
      setEditing(false);
    });
  const removeSaved = () =>
    void perform(async () => {
      if (!a || a.status !== "saved") return;
      if (social.social?.sharedIds.includes(a.id))
        throw Error("Remove the shared summary before deleting this activity.");
      await writeSaved(a.id, (record) => {
        if (!canReadActivity(record, owner, fromArchive))
          throw Error("Activity is unavailable.");
        return null;
      });
      setDeleteSaved(false);
      router.dismissTo("/local-history");
    });
  if (count !== null && !active)
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: c.ink,
          justifyContent: "center",
          padding: 28,
        }}
      >
        <Stack.Screen options={{ gestureEnabled: false }} />
        <Modal
          animationType="none"
          transparent={false}
          visible
          onRequestClose={cancelCountdown}
        >
          <SafeAreaView
            style={{
              flex: 1,
              backgroundColor: c.ink,
              justifyContent: "center",
              padding: 28,
            }}
          >
            <Animated.View
              key={count}
              entering={ZoomIn.duration(180).reduceMotion(
                reduced ? ReduceMotion.Always : ReduceMotion.System,
              )}
            >
              <Label
                accessibilityLiveRegion="polite"
                style={{
                  fontFamily: "SpaceGrotesk_700Bold",
                  color: c.lime,
                  textAlign: "center",
                  fontSize: 110,
                  lineHeight: 135,
                }}
              >
                {count === 0 ? "GO!" : count}
              </Label>
            </Animated.View>
            {(count === 0 || gpsStatus.state !== "ready") && (
              <Label
                accessibilityLiveRegion="polite"
                style={{ textAlign: "center" }}
              >
                {count === 0 ? startStatus : "Waiting for GPS signal..."}
              </Label>
            )}
            <Button
              label="Cancel countdown"
              secondary
              onPress={cancelCountdown}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    );
  if (active && a && result)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <View
          style={{
            flex: 1,
            paddingHorizontal: 24,
            paddingVertical: 16,
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
            }}
          >
            <View style={{ flex: 1 }}>
              <Label
                style={{ color: a.status === "paused" ? c.secondary : c.lime }}
              >
                {a.status === "paused" ? "Paused" : "Recording"} · Outdoor{" "}
                {a.mode.toLowerCase()}
              </Label>
              <Label style={{ fontSize: 13, color: c.secondary }}>
                {a.status === "paused" ? "Route paused" : quality}
              </Label>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => map(!showMap)}
              style={{
                minHeight: 48,
                justifyContent: "center",
                paddingHorizontal: 8,
              }}
            >
              <Label>{showMap ? "Show statistics" : "Show map"}</Label>
            </Pressable>
          </View>
          {!!error && (
            <Label accessibilityLiveRegion="polite" style={{ color: c.coral }}>
              {error}
            </Label>
          )}
          {ticket && eligible !== undefined && (
            <Label>
              {ticket.name} · {formatDistance(eligible)} of{" "}
              {formatDistance(ticket.targetM)} inside · GPS estimate
            </Label>
          )}
          {showMap ? (
            <View style={{ flex: 1, minHeight: 120 }}>
              <RunningMap
                lines={result.lines}
                position={currentFix}
                territories={overlay}
              />
            </View>
          ) : (
            <View style={{ flex: 1, justifyContent: "center", gap: 12 }}>
              <Label
                style={{
                  ...styles.metric,
                  fontSize: 72,
                  lineHeight: 84,
                  color: c.ice,
                }}
              >
                {(result.distance / metersPerUnit(prefs.units)).toFixed(2)}{" "}
                <Label style={{ fontSize: 21 }}>{prefs.units}</Label>
              </Label>
              <Label>
                {clock(result.elapsed)} elapsed · {clock(result.moving)} moving
              </Label>
              <Label>
                Avg. pace ·{" "}
                {paceLabel(
                  result.distance >= 25 && result.moving >= 5
                    ? result.pace
                    : null,
                  prefs.units,
                )}
              </Label>
              {a.goal && (
                <Label style={{ color: c.secondary }}>
                  Goal:{" "}
                  {a.goal.unit === "km"
                    ? (result.distance / metersPerUnit(prefs.units)).toFixed(2)
                    : Math.floor(result.moving / 60)}{" "}
                  /{" "}
                  {a.goal.unit === "km"
                    ? Number(
                        (
                          (a.goal.value * 1000) /
                          metersPerUnit(prefs.units)
                        ).toFixed(2),
                      )
                    : a.goal.value}{" "}
                  {a.goal.unit === "km" ? prefs.units : a.goal.unit}
                </Label>
              )}
            </View>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-around",
              gap: 12,
            }}
          >
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={discard}
              style={{ minHeight: 48, justifyContent: "center" }}
            >
              <Label style={{ color: c.secondary }}>Discard activity</Label>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={toggle}
              style={({ pressed }) => ({
                width: 92,
                height: 92,
                borderRadius: 46,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: c.lime,
                opacity: pressed || busy ? 0.7 : 1,
              })}
            >
              <Label style={{ color: c.ink, fontWeight: "700" }}>
                {a.status === "paused" ? "Resume" : "Pause"}
              </Label>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={end}
              style={{
                minHeight: 48,
                justifyContent: "center",
                paddingHorizontal: 10,
              }}
            >
              <Label>Finish</Label>
            </Pressable>
          </View>
        </View>
        {dialog}
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Stack.Screen options={{ gestureEnabled: !active }} />
      <Page
        compact={summary}
        eyebrow={
          a?.mode === "Walk" || (!a && mode === "Walk")
            ? "OUTDOOR WALK"
            : "OUTDOOR RUN"
        }
        title={
          !loaded
            ? "Loading activity"
            : active
              ? a?.status === "paused"
                ? "Paused"
                : "Recording"
              : summary
                ? a?.name || "Activity summary"
                : "Free activity"
        }
      >
        {!!error && (
          <Label accessibilityLiveRegion="polite" style={{ color: c.coral }}>
            {error}
          </Label>
        )}
        {loaded && !a && !saved && (
          <>
            <View style={{ height: 220 }}>
              <RunningMap position={gpsStatus.position} />
            </View>
            <View style={{ flexDirection: "row", gap: 12 }}>
              {(["Run", "Walk"] as const).map((v) => (
                <Button
                  key={v}
                  label={v}
                  secondary={mode !== v}
                  onPress={() => setMode(v)}
                />
              ))}
            </View>
            <Label accessibilityLiveRegion="polite">
              {startStatus ||
                (gpsStatus.state === "ready"
                  ? `GPS ready · ${Math.round(gpsStatus.position?.accuracy ?? 0)} m accuracy`
                  : gpsStatus.state === "weak"
                    ? "Waiting for a stronger GPS signal · move outdoors"
                    : (gpsStatus.message ?? "Getting GPS signal..."))}
              . Location records your route on this device.
            </Label>
            {(gpsStatus.state === "unavailable" ||
              gpsStatus.state === "weak") && (
              <Button
                secondary
                label="Check GPS"
                loading={busy}
                onPress={() =>
                  void perform(async () => {
                    const controller = new AbortController();
                    countdownController.current = controller;
                    try {
                      await authorizeStart(false, controller.signal);
                      setStartStatus("Getting GPS signal...");
                      await gps.wait(controller.signal);
                    } catch (e) {
                      if (!controller.signal.aborted) throw e;
                    } finally {
                      countdownController.current = null;
                      setStartStatus("");
                    }
                  })
                }
              />
            )}
            {!!error && Platform.OS !== "web" && (
              <Button
                secondary
                label="Open system settings"
                onPress={() =>
                  void Linking.openSettings().catch(() =>
                    setError("Open location permissions in system settings."),
                  )
                }
              />
            )}
            {Platform.OS !== "web" && (
              <View style={styles.row}>
                <Label>Screen-off recording</Label>
                <Switch
                  accessibilityLabel="Screen-off recording"
                  value={background}
                  onValueChange={setBackground}
                />
              </View>
            )}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {([null, "km", "min"] as const).map((v) => (
                <Button
                  key={v ?? "none"}
                  secondary={v !== unit}
                  label={
                    v === "km"
                      ? "Distance"
                      : v === "min"
                        ? "Duration"
                        : "No goal"
                  }
                  onPress={() => setUnit(v)}
                />
              ))}
            </View>
            {unit && (
              <TextInput
                accessibilityLabel="Goal value"
                placeholder={unit === "km" ? prefs.units : unit}
                placeholderTextColor={c.secondary}
                keyboardType="decimal-pad"
                value={target}
                onChangeText={setTarget}
                style={{
                  color: c.ice,
                  padding: 12,
                  borderBottomWidth: 1,
                  borderColor: c.line,
                }}
              />
            )}
            <ChallengeSetup />
            <Button
              loading={busy}
              disabled={!preferencesReady || loading}
              label={mode === "Run" ? "Start Run" : "Start Walk"}
              onPress={() => void perform(begin)}
            />
            {Platform.OS === "web" && (
              <Label>Keep this tab open and visible while recording.</Label>
            )}
          </>
        )}
        {a && result && (
          <>
            <Label style={styles.metric}>
              {distanceLabel(result.distance, prefs.units)}
            </Label>
            <Label>
              {clock(result.moving)} moving ·{" "}
              {paceLabel(result.pace, prefs.units)} average
            </Label>
            <Label>
              {clock(result.elapsed)} elapsed
              {result.gain !== null
                ? " · " + Math.round(result.gain) + " m gain"
                : ""}
            </Label>
            {summary && (
              <View style={{ height: 196 }}>
                <RunningMap
                  lines={result.lines.filter((line) => line.length > 1)}
                  position={result.lines.at(-1)?.at(-1)}
                  historical
                  territories={
                    receipt?.status === "claimed"
                      ? [receipt.territory]
                      : overlay
                  }
                />
              </View>
            )}
            {summary && (
              <>
                {a.gameplay?.actor && a.gameplay.actor === game.actor && (
                  <>
                    <CaptureCelebration
                      actor={game.actor}
                      activityId={a.id}
                      receipt={receipt}
                      distance={result.distance}
                      units={prefs.units}
                    />
                    <CaptureSummary receipt={receipt} />
                  </>
                )}
                <Label>{new Date(a.started).toLocaleString()}</Label>
                {result.splits.map((split, i) => (
                  <Label key={i}>
                    Km {i + 1} · {clock(split)}
                  </Label>
                ))}
                {!result.splits.length && (
                  <Label>No full-kilometer splits</Label>
                )}
              </>
            )}
            {a.status === "finishing" && (
              <>
                <TextInput
                  accessibilityLabel="Activity name"
                  placeholder="Activity name (optional)"
                  placeholderTextColor={c.secondary}
                  value={name}
                  onChangeText={setName}
                  maxLength={80}
                  style={{
                    color: c.ice,
                    padding: 12,
                    borderBottomWidth: 1,
                    borderColor: c.line,
                  }}
                />
                <Button
                  loading={busy}
                  label="Save activity"
                  onPress={() =>
                    void perform(async () => {
                      await stop();
                      set(await transition((d) => save(d, name)));
                    })
                  }
                />
              </>
            )}
            {a.status === "saved" && (
              <>
                {editing ? (
                  <>
                    <Field
                      value={name}
                      onChangeText={setName}
                      accessibilityLabel="Activity name"
                      maxLength={80}
                    />
                    <Button
                      label="Save name"
                      onPress={saveEdit}
                      loading={busy}
                    />
                    <Button
                      label="Cancel editing"
                      secondary
                      onPress={() => setEditing(false)}
                    />
                  </>
                ) : (
                  <Button
                    label="Edit activity name"
                    secondary
                    onPress={() => {
                      setName(a.name ?? "");
                      setEditing(true);
                    }}
                  />
                )}
                <StoryCard
                  ref={card}
                  mode={a.mode}
                  result={result}
                  withRoute={withRoute}
                  units={prefs.units}
                />
                <View style={styles.row}>
                  <Label>Include exact route in card</Label>
                  <Switch
                    accessibilityLabel="Include exact route in card"
                    value={withRoute}
                    onValueChange={route}
                  />
                </View>
                <Button
                  secondary
                  disabled={busy || Platform.OS === "web"}
                  label="Share story image"
                  onPress={() =>
                    void perform(async () => {
                      if (card.current) await shareCard(card.current);
                    })
                  }
                />
                <Button
                  label="Share statistics"
                  onPress={() =>
                    void perform(async () => {
                      await Share.share({
                        message: `FunRun · ${a.mode}\n${distanceLabel(result.distance, prefs.units)} · ${clock(result.moving)} moving · ${paceLabel(result.pace, prefs.units)}`,
                      });
                    })
                  }
                />
                <Label>
                  GPX export includes your exact recorded coordinates and
                  timestamps. It shares a file with apps you choose.
                </Label>
                <ExportButton activity={a} onStatus={setExportNotice} />
                {exportNotice && <Label>{exportNotice}</Label>}
                {!fromArchive && social.social && (
                  <>
                    <Label>
                      {social.social.sharedIds.includes(a.id)
                        ? "Visible to friends · summary only"
                        : "Only me"}
                    </Label>
                    <Button
                      label={
                        social.social.sharedIds.includes(a.id)
                          ? "Remove friends’ access"
                          : "Share summary with friends"
                      }
                      secondary
                      disabled={busy}
                      onPress={() =>
                        void perform(async () => {
                          await social.share(
                            { a, m: result },
                            !social.social?.sharedIds.includes(a.id),
                          );
                        })
                      }
                    />
                  </>
                )}
                <Button
                  label="Delete local activity"
                  secondary
                  disabled={busy}
                  onPress={() => setDeleteSaved(true)}
                />
              </>
            )}
            {a.status !== "saved" && (
              <Button
                secondary
                disabled={busy}
                label="Discard activity"
                onPress={discard}
              />
            )}
          </>
        )}
        {!active && (
          <Button
            secondary
            label={saved ? "Back" : "Back to GO"}
            onPress={saved && router.canGoBack() ? () => router.back() : exit}
          />
        )}
      </Page>
      {dialog}
      <Modal
        transparent
        visible={deleteSaved}
        onRequestClose={() => setDeleteSaved(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            padding: 20,
            backgroundColor: "rgba(0,0,0,.7)",
          }}
        >
          <View style={{ backgroundColor: c.navy, padding: 18 }}>
            <Heading>Delete local activity?</Heading>
            <Label>
              This removes the saved activity from this device. Confirmed
              territory ownership is retained.
            </Label>
            {!!error && <Label>{error}</Label>}
            <Button
              label="Keep activity"
              secondary
              disabled={busy}
              onPress={() => setDeleteSaved(false)}
            />
            <Button
              label="Delete activity"
              loading={busy}
              onPress={removeSaved}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
