import React, { useEffect, useState } from "react";
import { Linking, Platform, Share, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Constants from "expo-constants";
import * as Location from "expo-location";
import { Button, Label, Page } from "../src/ui";

import { useColors } from "../src/appearance";
import { useSession } from "../src/session";
import { supabase, useAuth } from "../src/auth";
import { CaptureSetting } from "../src/conquest/ui";
import { useSocial } from "../src/social/context";
import {
  notificationOptions,
  useInbox,
  type NoticeType,
} from "../src/social/inbox";
import { usePreferences } from "../src/fitness/preferences";
import { Field, Section, Tabs } from "../src/fitness/ui";
import { useFitness } from "../src/fitness/use-fitness";
import { mapStyles, type MapStyle } from "../src/maps/styles";
import { requestDeletion } from "../src/deletion";
import { AppUpdatesSettings } from "../src/AppUpdatesSettings";

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      <Label style={{ flex: 1 }}>{label}</Label>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
      />
    </View>
  );
}
export default function Settings() {
  const colors = useColors();
  const { session } = useAuth();
  const { haptics, setHaptics, reduced, setReduced, demo, setDemo } =
    useSession();
  const { prefs, update } = usePreferences();
  const { social, edit, friend } = useSocial();
  const inbox = useInbox();
  const { facts } = useFitness();
  const [password, setPassword] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [signOut, setSignOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [permission, setPermission] = useState<string>();
  const [deletionFor, setDeletionFor] = useState<string>();
  const token = session?.access_token;
  useEffect(() => {
    if (!token || demo) return;
    const controller = new AbortController();
    void requestDeletion("availability", {
      token,
      signal: controller.signal,
    }).then(({ state }) => {
      if (!controller.signal.aborted)
        setDeletionFor(state === "available" ? token : undefined);
    });
    return () => controller.abort();
  }, [demo, token]);
  useEffect(() => {
    if (Platform.OS === "web") return;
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
  }, []);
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
      <Page title="Settings" compact>
        {!!message && <Label accessibilityLiveRegion="polite">{message}</Label>}
        <Section title="Account & Security">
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
        </Section>
        <Section title="Appearance">
          <Tabs
            values={["Light", "Dark", "System"] as const}
            value={prefs.appearance}
            onChange={(appearance) => update({ appearance })}
          />
          <Toggle label="Reduce motion" value={reduced} onChange={setReduced} />
          <Toggle
            label="Haptic feedback"
            value={haptics}
            onChange={setHaptics}
          />
          <Label>Map appearance</Label>
          <Tabs
            values={Object.keys(mapStyles) as MapStyle[]}
            value={prefs.style}
            onChange={(style) => update({ style })}
          />
        </Section>
        <Section title="Units">
          <Tabs
            values={["km", "mi"]}
            value={prefs.units}
            onChange={(units) => update({ units })}
          />
        </Section>
        <Section title="Recording">
          <Label>Start countdown</Label>
          <Tabs
            values={["Off", "3 seconds", "5 seconds", "10 seconds"] as const}
            value={prefs.countdown === 0 ? "Off" : `${prefs.countdown} seconds`}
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
        </Section>
        <Section title="Inbox preferences">
          {(Object.keys(notificationOptions) as NoticeType[]).map((type) => (
            <Toggle
              key={type}
              value={!inbox.disabled.includes(type)}
              label={notificationOptions[type]}
              onChange={(on) => inbox.toggle(type, on)}
            />
          ))}
        </Section>
        <Section title="Privacy">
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
                    action(() => friend(b.id, "unblock"), "Athlete unblocked.")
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
        </Section>
        <Section title="Activity data">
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
        </Section>
        <AppUpdatesSettings />
        <Section title="About FunRun">
          <Label>Run Anywhere. Claim Your Ground. Defend What's Yours.</Label>
          <Label>Version {Constants.expoConfig?.version ?? "0.1.0"}</Label>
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
        </Section>
        <Button
          label="Back to You"
          secondary
          onPress={() => router.dismissTo("/(tabs)/you")}
        />
      </Page>
    </SafeAreaView>
  );
}
