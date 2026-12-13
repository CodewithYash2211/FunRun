import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import { usePreferences } from "./fitness/preferences";
import { colors, glass } from "./theme";

export const lightColors: typeof colors = {
  ink: "#ECF5FB",
  navy: "#F6FAFD",
  ice: "#142C3D",
  lime: "#1B6089",
  onAccent: "#FFFFFF",
  coral: "#A3352F",
  aqua: "#176C6B",
  violet: "#805720",
  slate: "#475C69",
  secondary: "#435969",
  line: "#B9CFDD",
  elevated: "#DFEEF8",
  muted: "#506674",
};

export const AppearanceContext = createContext(colors);
export const useColors = () => useContext(AppearanceContext);
export const useLightAppearance = () => useColors() === lightColors;

export function useGlassColors() {
  const isLight = useLightAppearance();
  const base = isLight ? "255,255,255" : "49,53,58";
  return {
    glassPrimary: `rgba(${base},${glass.primary})`,
    glassElevated: `rgba(${base},${glass.elevated})`,
    glassDock: `rgba(${base},${glass.dock})`,
    glassBorder: isLight ? "rgba(79,123,148,0.22)" : "rgba(236,245,253,0.16)",
    glassAccent: isLight ? "rgba(91,159,214,0.23)" : "rgba(171,211,240,0.20)",
  };
}

export function AppearanceProvider({ children }: React.PropsWithChildren) {
  const { prefs } = usePreferences();
  const system = useColorScheme();
  const light =
    prefs.appearance === "Light" ||
    (prefs.appearance === "System" && system === "light");
  const value = light ? lightColors : colors;
  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}
