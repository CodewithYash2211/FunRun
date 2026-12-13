import React, { useEffect, useRef, useState } from "react";
import { TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase, useAuth, permissionKey } from "../src/auth";
import { Button, Label, Page } from "../src/ui";
import { BrandLogo } from "../src/BrandLogo";

import { useColors, useGlassColors } from "../src/appearance";
import Storage from "@react-native-async-storage/async-storage";
import { requestNotificationPermission } from "../src/notification-permission";
import { useSession } from "../src/session";
import {
  openOnboardingLocationSettings,
  requestOnboardingLocation,
  type LocationSettings,
} from "../src/onboarding-location";

const locationSettingsMessages: Record<LocationSettings, string> = {
  "services-disabled":
    "Location services are off. Turn them on in Settings, then try again.",
  "settings-required":
    "Allow location for FunRun in system settings, or skip for now.",
};

export default function Account() {
  const c = useColors();
  const gc = useGlassColors();
  const { session, loading, finishOnboarding, gate } = useAuth();
  const { complete } = useSession();
  const { register } = useLocalSearchParams<{ register?: string }>();
  const [mode, setMode] = useState<"login" | "register" | "verify">(
    register === "true" ? "register" : "login",
  );
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [code, setCode] = useState(""),
    [name, setName] = useState("");
  const [message, msg] = useState(""),
    [busy, setBusy] = useState(false),
    [consent, setConsent] = useState<"location" | "notifications" | null>(null);
  const actionPending = useRef(false);
  const [locationSettings, setLocationSettings] = useState<LocationSettings>();
  const id = session?.user.id;
  const consentKey = id ? permissionKey(id) : null;
  const [showPassword, setShowPassword] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  useEffect(() => {
    setConsent(null);
    setLocationSettings(undefined);
    setName("");
    if (id) {
      setPassword("");
      setCode("");
    }
  }, [id]);
  useEffect(() => {
    if (!id || !supabase) return;
    let live = true;
    setProfileLoading(true);
    void Promise.resolve(
      supabase
        .from("profiles")
        .select("display_name")
        .eq("id", id)
        .maybeSingle(),
    )
      .then(async ({ data, error }) => {
        if (live) {
          if (error)
            msg(
              "Profile is unavailable. Check the database migration and try again.",
            );
          else {
            setName(data?.display_name ?? "");
            if (
              data?.display_name &&
              (await Storage.getItem(permissionKey(id)).catch(() => null)) !==
                "done" &&
              live
            )
              setConsent("location");
          }
        }
      })
      .catch(() => {
        if (live)
          msg("Could not load your profile. Try reopening this screen.");
      })
      .finally(() => {
        if (live) setProfileLoading(false);
      });
    return () => {
      live = false;
    };
  }, [id]);
  const run = async (action: () => Promise<void>) => {
    if (actionPending.current) return;
    actionPending.current = true;
    setBusy(true);
    msg("");
    try {
      await action();
    } catch {
      msg(
        "Could not complete that action. Check your connection and try again.",
      );
    } finally {
      actionPending.current = false;
      setBusy(false);
    }
  };
  const record = async () => {
    if (!supabase) return;
    const address = email.trim();
    if (mode === "verify") {
      const { error } = await supabase.auth.verifyOtp({
        email: address,
        token: code.trim(),
        type: "signup",
      });
      if (error)
        msg(
          "The confirmation code is invalid or expired. Use the newest email.",
        );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || !password) {
      msg("Enter your email and password.");
      return;
    }
    if (mode === "register") {
      if (password.length < 6) {
        msg("Use at least 6 characters for your password.");
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
      });
      if (
        error &&
        error.code !== "user_already_exists" &&
        error.code !== "email_exists"
      ) {
        msg(
          error.status === 429
            ? "Wait before trying again."
            : "Could not register. Check your details and try again.",
        );
        return;
      }
      if (!data?.session) {
        setMode("verify");
        msg(
          "Check your email for the confirmation code. If you received a link instead, confirm it and then sign in.",
        );
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: address,
        password,
      });
      if (error)
        msg(
          error.status === 429
            ? "Wait before trying again."
            : "Could not sign in. Check your password and confirm your email.",
        );
    }
  };
  const save = async () => {
    if (!id || !supabase) return;
    const display_name = name.trim();
    if (display_name.length < 2 || display_name.length > 40) {
      msg("Use a display name between 2 and 40 characters.");
      return;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      msg("Could not read your profile. Check the migration.");
      return;
    }
    const result = data
      ? await supabase.from("profiles").update({ display_name }).eq("id", id)
      : await supabase.from("profiles").insert({ id, display_name });
    if (result.error) {
      msg("Could not save your profile. Check the migration and try again.");
      return;
    }
    if (
      !consentKey ||
      (await Storage.getItem(consentKey).catch(() => null)) !== "done"
    )
      setConsent("location");
    else msg("Profile saved.");
  };
  const back = () => router.replace("/(tabs)");
  const completeConsent = async (notifications: string) => {
    if (!id) return;
    await finishOnboarding(id, notifications);
    complete();
    setConsent(null);
    back();
  };
  const allowLocation = async () => {
    setLocationSettings(undefined);
    const result = await requestOnboardingLocation();
    switch (result) {
      case "granted":
        await completeConsent("later");
        break;
      case "services-disabled":
      case "settings-required":
        setLocationSettings(result);
        break;
      case "browser-denied":
        msg(
          "Location is blocked. Allow it in your browser's site settings, or skip for now.",
        );
        break;
      case "denied":
        msg("Location permission was declined. Try again or skip for now.");
        break;
      case "unavailable":
        msg("Could not check location permission. Try again or skip for now.");
        break;
    }
  };
  const input = {
    color: c.ice,
    borderBottomWidth: 1,
    borderColor: gc.glassBorder,
    padding: 12,
  };
  const detail =
    message ||
    (consent === "location" && locationSettings
      ? locationSettingsMessages[locationSettings]
      : "");
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Page
        eyebrow="ACCOUNT"
        header={<BrandLogo width={126} />}
        title={
          consent
            ? consent === "location"
              ? "Find your location"
              : "Notification preferences"
            : id
              ? "Your profile"
              : mode === "login"
                ? "Sign in"
                : mode === "register"
                  ? "Create account"
                  : "Confirm email"
        }
      >
        {loading || (id && profileLoading) ? (
          <Label>Checking session…</Label>
        ) : !supabase ? (
          <Label>Account service is not configured.</Label>
        ) : consent === "location" ? (
          <>
            <Label>
              Allow location to center the map and check GPS. You can decide
              later.
            </Label>
            <Button
              label="Allow location"
              loading={busy}
              onPress={() => void run(allowLocation)}
            />
            {locationSettings && (
              <Button
                label="Open Settings"
                secondary
                disabled={busy}
                onPress={() =>
                  void run(async () => {
                    try {
                      await openOnboardingLocationSettings(locationSettings);
                    } catch {
                      msg("Open your device settings to manage location.");
                    }
                  })
                }
              />
            )}
            <Button
              label="Skip location"
              secondary
              disabled={busy}
              onPress={() => {
                if (actionPending.current) return;
                msg("");
                setConsent("notifications");
              }}
            />
          </>
        ) : consent === "notifications" ? (
          <>
            <Label>
              Choose whether FunRun may show notifications. Reminder delivery is
              not enabled by this permission alone.
            </Label>
            <Button
              label="Allow notifications"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  const status = await requestNotificationPermission();
                  if (status === "granted") await completeConsent("enabled");
                  else
                    msg(
                      status === "unavailable"
                        ? "Notifications are unavailable here. You can continue without them."
                        : "Notifications were declined. You can continue without them.",
                    );
                })
              }
            />
            <Button
              label="Skip notifications"
              secondary
              disabled={busy}
              onPress={() => void run(() => completeConsent("later"))}
            />
          </>
        ) : id ? (
          <>
            <TextInput
              accessibilityLabel="Display name"
              placeholder="Display name"
              placeholderTextColor={c.secondary}
              style={input}
              value={name}
              onChangeText={setName}
              maxLength={40}
            />
            <Button
              label="Save profile"
              loading={busy}
              onPress={() => void run(save)}
            />
            <Button
              secondary
              label="Sign out"
              disabled={busy}
              onPress={() =>
                void run(async () => {
                  const { error } = (await supabase?.auth.signOut()) ?? {
                    error: null,
                  };
                  if (error) msg("Could not sign out. Try again.");
                  else {
                    setName("");
                    setPassword("");
                    setMode("login");
                  }
                })
              }
            />
          </>
        ) : (
          <>
            <TextInput
              accessibilityLabel="Email"
              placeholder="Email"
              placeholderTextColor={c.secondary}
              style={input}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              editable={mode !== "verify" && !busy}
            />
            {mode === "verify" ? (
              <TextInput
                accessibilityLabel="Confirmation code"
                placeholder="Confirmation code"
                placeholderTextColor={c.secondary}
                style={input}
                keyboardType="number-pad"
                value={code}
                onChangeText={setCode}
              />
            ) : (
              <TextInput
                accessibilityLabel="Password"
                placeholder="Password"
                placeholderTextColor={c.secondary}
                style={input}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
            )}
            {mode !== "verify" && (
              <Button
                secondary
                label={showPassword ? "Hide password" : "Show password"}
                onPress={() => setShowPassword((v) => !v)}
              />
            )}
            <Button
              label={
                mode === "login"
                  ? "Sign in"
                  : mode === "register"
                    ? "Register"
                    : "Confirm email"
              }
              loading={busy}
              onPress={() => void run(record)}
            />
            {mode === "verify" && (
              <Button
                secondary
                disabled={busy}
                label="Resend confirmation"
                onPress={() =>
                  void run(async () => {
                    if (!supabase) return;
                    const { error } = await supabase.auth.resend({
                      type: "signup",
                      email: email.trim(),
                    });
                    msg(
                      error
                        ? "Could not resend yet. Wait before trying again."
                        : "Check your inbox for the latest confirmation email.",
                    );
                  })
                }
              />
            )}
            <View>
              <Button
                secondary
                disabled={busy}
                label={
                  mode === "login" ? "Create an account" : "Back to sign in"
                }
                onPress={() => {
                  msg("");
                  setCode("");
                  setMode(mode === "login" ? "register" : "login");
                }}
              />
            </View>
          </>
        )}
        {!!detail && <Label accessibilityLiveRegion="polite">{detail}</Label>}
        {gate === "open" && !consent && !busy && (
          <Button secondary label="Continue to FunRun" onPress={back} />
        )}
        {gate !== "open" && !id && (
          <Button
            secondary
            label="Back to welcome"
            onPress={() => router.replace("/welcome")}
          />
        )}
      </Page>
    </SafeAreaView>
  );
}
