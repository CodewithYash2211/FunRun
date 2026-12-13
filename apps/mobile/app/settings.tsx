import React, { useEffect, useState } from "react";
import { Linking, Platform, Share, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useReducedMotion } from "react-native-reanimated";
import Constants from "expo-constants";
import * as Location from "expo-location";
import { Button, Label, Page, type IconName } from "../src/ui";
import { Row, Segmented, Surface } from "../src/consumer";

import { useColors, useGlassColors } from "../src/appearance";
import { useSession } from "../src/session";
import { supabase, useAuth } from "../src/auth";
import { CaptureSetting } from "../src/conquest/ui";
import { activityBackupAvailable } from "../src/backup/availability";
import { useSocial } from "../src/social/context";
import {
  notificationOptions,
  useInbox,
  type NoticeType,
} from "../src/social/inbox";
import { usePreferences } from "../src/fitness/preferences";
import { Field, IconAction } from "../src/fitness/ui";
import { useFitness } from "../src/fitness/use-fitness";
import { mapStyles, type MapStyle } from "../src/maps/styles";
import { requestDeletion } from "../src/deletion";
import { AppUpdatesSettings } from "../src/AppUpdatesSettings";

const categories: { key: string; title: string; icon: IconName }[] = [
  { key: "account", title: "Account & Security", icon: "you" },
  { key: "appearance", title: "Appearance", icon: "sun" },
  { key: "units", title: "Units", icon: "target" },
  { key: "notifications", title: "Notifications", icon: "bell" },
  { key: "recording", title: "Recording", icon: "run" },
  { key: "maps", title: "Map preferences", icon: "layers" },
  { key: "privacy", title: "Privacy & safety", icon: "lock" },
  { key: "data", title: "Activity data", icon: "download" },
  { key: "updates", title: "App Updates", icon: "refresh" },
  { key: "about", title: "Support & about", icon: "info" },
];

export default function Settings() {
  const c = useColors();
  const gc = useGlassColors();
  const { category: parameter } = useLocalSearchParams<{ category?: string }>();
  const { prefs } = usePreferences();
  const { reduced } = useSession();
  const systemReduced = useReducedMotion();
  const category = categories.find((item) => item.key === parameter);
  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/(tabs)/you");
  if (category)
    return <SettingsCategory key={category.key} category={category} />;
  const values: Record<string, string> = {
    appearance: prefs.appearance,
    units: prefs.units,
    recording: prefs.countdown ? prefs.countdown + " sec" : "Off",
    maps: prefs.style,
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Stack.Screen
        options={{ animation: reduced || systemReduced ? "none" : "fade" }}
      />
      <Page
        title="Settings"
        compact
        action={<IconAction label="Back to You" icon="back" onPress={back} />}
      >
        {[
          categories.slice(0, 1),
          categories.slice(1, 6),
          categories.slice(6),
        ].map((group, index) => (
          <Surface key={index} style={{ padding: 5, gap: 0 }}>
            {group.map((item) => (
              <Row
                key={item.key}
                icon={item.icon}
                title={item.title}
                value={values[item.key]}
                onPress={() =>
                  router.push({
                    pathname: "/settings",
                    params: { category: item.key },
                  })
                }
              />
            ))}
          </Surface>
        ))}
      </Page>
    </SafeAreaView>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const c = useColors();
  const gc = useGlassColors();
  return (
    <Row
      title={label}
      trailing={
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={onChange}
          trackColor={{ false: c.line, true: c.lime }}
          thumbColor={gc.glassElevated}
        />
      }
    />
  );
}
function SettingsCategory({
  category,
}: {
  category: (typeof categories)[number];
}) {
  const colors = useColors();
  const { session } = useAuth();
  const { haptics, setHaptics, reduced, setReduced, demo, setDemo } =
    useSession();
  const { prefs, update } = usePreferences();
  const { social, edit, friend } = useSocial();
  const systemReduced = useReducedMotion();
  const [password, setPassword] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signOut, setSignOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [permission, setPermission] = useState<string>();
  const [deletionFor, setDeletionFor] = useState<string>();
  const token = session?.access_token;
  useEffect(() => {
    if (!token || demo || category.key !== "account") return;
    const controller = new AbortController();
    void requestDeletion("availability", {
      token,
      signal: controller.signal,
    }).then(({ state }) => {
      if (!controller.signal.aborted)
        setDeletionFor(state === "available" ? token : undefined);
    });
    return () => controller.abort();
  }, [category.key, demo, token]);
  useEffect(() => {
    if (Platform.OS === "web" || category.key !== "recording") return;
    void Promise.all([
      Location.getForegroundPermissionsAsync(),
      Location.getBackgroundPermissionsAsync(),
    ])
      .then(([a, b]) =>
        setPermission(
          `Location: ${a.granted ? (a.android?.accuracy === "coarse" || a.ios?.accuracy === "reduced" ? "approximate" : "allowed") : "unavailable"} · Background: ${b.granted ? "allowed" : "unavailable"}`,
        ),
      )
      .catch(() => {});
  }, [category.key]);
  function action(fn: () => Promise<unknown>, text: string) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    void fn()
      .then(() => setMessage(text))
      .catch((e) =>
        setMessage(
          e instanceof Error ? e.message : "Could not save this change.",
        ),
      )
      .finally(() => setBusy(false));
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ink }}>
      <Stack.Screen
        options={{ animation: reduced || systemReduced ? "none" : "fade" }}
      />
      <Page
        title={category.title}
        compact
        action={
          <IconAction
            label="Back to Settings"
            icon="back"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/settings")
            }
          />
        }
      >
        {!!message && <Label accessibilityLiveRegion="polite">{message}</Label>}
        {category.key === "account" && (
          <Surface>
            {session ? (
              <>
                {!!session.user.email && <Label>{session.user.email}</Label>}
                <Button
                  label="Edit profile"
                  secondary
                  onPress={() => router.push("/edit-profile")}
                />
                <Button
                  label="Account details"
                  secondary
                  onPress={() => router.push("/account")}
                />
                <Button
                  label={
                    passwordOpen ? "Hide password change" : "Change password"
                  }
                  secondary
                  onPress={() => setPasswordOpen(!passwordOpen)}
                />
                {passwordOpen && (
                  <>
                    <Field
                      accessibilityLabel="New password"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      autoComplete="new-password"
                    />
                    <Button
                      label="Update password"
                      disabled={password.length < 8}
                      loading={busy}
                      onPress={() =>
                        action(async () => {
                          if (!supabase)
                            throw Error("Account service unavailable.");
                          const { error } = await supabase.auth.updateUser({
                            password,
                          });
                          if (error) throw Error(error.message);
                          setPassword("");
                          setPasswordOpen(false);
                        }, "Password updated.")
                      }
                    />
                  </>
                )}
                {signOut ? (
                  <>
                    <Label>Sign out of this device?</Label>
                    <Button
                      label="Confirm sign out"
                      loading={busy}
                      onPress={() =>
                        action(async () => {
                          const { error } = await supabase!.auth.signOut({
                            scope: "local",
                          });
                          if (error) throw Error(error.message);
                          router.replace("/welcome");
                        }, "Signed out.")
                      }
                    />
                    <Button
                      label="Keep me signed in"
                      secondary
                      onPress={() => setSignOut(false)}
                    />
                  </>
                ) : (
                  <Button
                    label="Sign out"
                    secondary
                    onPress={() => setSignOut(true)}
                  />
                )}
                {!!token && deletionFor === token && !demo && (
                  <Button
                    label="Delete Account"
                    destructive
                    onPress={() =>
                      router.push({
                        pathname: "/delete-account",
                        params: { supported: "yes" },
                      })
                    }
                  />
                )}
              </>
            ) : (
              <Button
                label="Sign in"
                secondary
                onPress={() => router.push("/account")}
              />
            )}
          </Surface>
        )}
        {category.key === "appearance" && (
          <Surface>
            <Segmented
              options={["Light", "Dark", "System"] as const}
              value={prefs.appearance}
              onChange={(appearance) => update({ appearance })}
            />
            <Toggle
              label="Reduce motion"
              value={reduced}
              onChange={setReduced}
            />
            <Toggle
              label="Haptic feedback"
              value={haptics}
              onChange={setHaptics}
            />
          </Surface>
        )}
        {category.key === "units" && (
          <Surface>
            <Segmented
              options={["km", "mi"]}
              value={prefs.units}
              onChange={(units) => update({ units })}
            />
          </Surface>
        )}
        {category.key === "recording" && (
          <Surface>
            <Label>Start countdown</Label>
            <Segmented
              options={["Off", "3 seconds", "5 seconds", "10 seconds"] as const}
              value={
                prefs.countdown === 0 ? "Off" : `${prefs.countdown} seconds`
              }
              onChange={(v) =>
                update({
                  countdown:
                    v === "Off"
                      ? 0
                      : v === "3 seconds"
                        ? 3
                        : v === "5 seconds"
                          ? 5
                          : 10,
                })
              }
            />
            {!!permission && <Label>{permission}</Label>}
            {Platform.OS !== "web" && (
              <>
                <Toggle
                  label="Screen-off recording by default"
                  value={prefs.background}
                  onChange={(background) => update({ background })}
                />
                <Button
                  label="System permission settings"
                  secondary
                  onPress={() =>
                    void Linking.openSettings().catch(() =>
                      setMessage("Open FunRun in your phone’s Settings."),
                    )
                  }
                />
              </>
            )}
          </Surface>
        )}
        {category.key === "maps" && (
          <Surface>
            <Segmented
              options={Object.keys(mapStyles) as MapStyle[]}
              value={prefs.style}
              onChange={(style) => update({ style })}
            />
          </Surface>
        )}
        {category.key === "privacy" && (
          <Surface>
            <Label>
              Activities are private until you share a summary. Exact routes are
              excluded from shared images by default.
            </Label>
            {social && (
              <>
                <Toggle
                  label="Discoverable profile"
                  value={social.profile.discoverable}
                  onChange={(discoverable) =>
                    action(
                      () => edit({ ...social.profile, discoverable }),
                      "Privacy updated.",
                    )
                  }
                />
                <Toggle
                  label="Allow friend requests"
                  value={social.profile.requests}
                  onChange={(requests) =>
                    action(
                      () => edit({ ...social.profile, requests }),
                      "Privacy updated.",
                    )
                  }
                />
                {social.blocked.map((b) => (
                  <Button
                    key={b.id}
                    label={"Unblock " + b.name}
                    secondary
                    disabled={busy}
                    onPress={() =>
                      action(
                        () => friend(b.id, "unblock"),
                        "Athlete unblocked.",
                      )
                    }
                  />
                ))}
              </>
            )}
            <CaptureSetting />
            <Button
              label="Privacy and safety"
              secondary
              onPress={() => router.push("/flow/privacy-safety")}
            />
          </Surface>
        )}
        {category.key === "about" && (
          <Surface>
            <Label>Run Anywhere. Claim Your Ground. Defend What's Yours.</Label>
            <Label>
              Version{" "}
              {Constants.nativeAppVersion ??
                Constants.expoConfig?.version ??
                "1.0.2"}
            </Label>
            <Button
              label="How territory works"
              secondary
              onPress={() => router.push("/flow/battle-details")}
            />
            {demo && (
              <Button
                label="Exit practice"
                secondary
                onPress={() => setDemo(false)}
              />
            )}
            <Row
              title="GPS and location help"
              icon="info"
              onPress={() => router.push("/flow/privacy-safety")}
            />
          </Surface>
        )}
        {category.key === "notifications" && <InboxSettings />}
        {category.key === "data" && <ActivityData action={action} />}
        {category.key === "updates" && <AppUpdatesSettings />}
      </Page>
    </SafeAreaView>
  );
}

function InboxSettings() {
  const inbox = useInbox();
  return (
    <Surface>
      {(Object.keys(notificationOptions) as NoticeType[]).map((type) => (
        <Toggle
          key={type}
          value={!inbox.disabled.includes(type)}
          label={notificationOptions[type]}
          onChange={(on) => inbox.toggle(type, on)}
        />
      ))}
    </Surface>
  );
}

function ActivityData({
  action,
}: {
  action: (fn: () => Promise<unknown>, text: string) => void;
}) {
  const { facts } = useFitness();
  return (
    <Surface>
      {activityBackupAvailable && (
        <Button
          label="Encrypted activity backup"
          onPress={() => router.push("/activity-backup")}
        />
      )}
      <Button
        label="Export activity statistics"
        secondary
        disabled={!facts.length}
        onPress={() =>
          action(async () => {
            const csv = [
              "Date,Type,Distance (m),Moving time (s),Elapsed time (s)",
              ...facts.map(({ a, m }) =>
                [
                  new Date(a.started).toISOString(),
                  a.mode,
                  m.distance,
                  m.moving,
                  m.elapsed,
                ].join(","),
              ),
            ].join("\n");
            await Share.share({
              message: csv,
              title: "FunRun activity statistics",
            });
          }, "")
        }
      />
      <Label>Statistics export contains dates and activity totals.</Label>
    </Surface>
  );
}
