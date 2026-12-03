import "react-native-gesture-handler";
import React, { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import "../src/running/gps";
import { router, Stack, useRootNavigationState } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk/700Bold";
import { Manrope_500Medium } from "@expo-google-fonts/manrope/500Medium";
import { Manrope_700Bold } from "@expo-google-fonts/manrope/700Bold";
import { AuthProvider, useAuth } from "../src/auth";
import { SessionProvider } from "../src/session";

import { AppearanceProvider, lightColors, useColors } from "../src/appearance";
import { Splash } from "../src/Splash";
import { ConquestProvider } from "../src/conquest/context";
import { PreferencesProvider } from "../src/fitness/preferences";
import { SocialProvider } from "../src/social/context";
import { pendingDeletion } from "../src/deletion";
import { useAppUpdateChecks } from "../src/app-updates";

function ResumeDeletionOnLaunch() {
  const key = useRootNavigationState()?.key;
  useEffect(() => {
    if (!key) return;
    let live = true;
    void pendingDeletion()
      .then((value) => {
        if (live && value) router.replace("/delete-account");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key]);
  return null;
}

function StartupSplash({ fontsReady }: { fontsReady: boolean }) {
  const { gate } = useAuth();
  const ready = fontsReady && gate !== "loading";
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    if (ready) setInitialized(true);
  }, [ready]);
  return initialized || ready ? null : <Splash />;
}

export default function Root() {
  return (
    <PreferencesProvider>
      <AppearanceProvider>
        <AppShell />
      </AppearanceProvider>
    </PreferencesProvider>
  );
}
function AppShell() {
  useAppUpdateChecks();
  const colors = useColors();
  const [loaded, error] = useFonts({
    SpaceGrotesk_700Bold,
    Manrope_500Medium,
    Manrope_700Bold,
  });
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.ink }}>
      <View
        style={[
          { flex: 1 },
          Platform.OS === "web" && {
            width: "100%",
            maxWidth: 480,
            alignSelf: "center",
          },
        ]}
      >
        <SafeAreaProvider>
          <AuthProvider>
            <SessionProvider>
              <ConquestProvider>
                <SocialProvider>
                  <StatusBar
                    style={colors === lightColors ? "dark" : "light"}
                  />
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: colors.ink },
                      animation: "none",
                    }}
                  />
                  <ResumeDeletionOnLaunch />
                  <StartupSplash fontsReady={loaded || !!error} />
                </SocialProvider>
              </ConquestProvider>
            </SessionProvider>
          </AuthProvider>
        </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
}
