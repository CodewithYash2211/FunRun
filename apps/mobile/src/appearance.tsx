import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import { usePreferences } from "./fitness/preferences";
import { colors, glassPalette } from "./theme";

export const lightColors: typeof colors = {
  ink: "#E5EFEF",
  navy: "#FAFCFC",
  ice: "#121818",
  lime: "#285B68",
  action: "#8BCDE1",
  onAccent: "#121818",
  coral: "#A3352F",
  aqua: "#176C6B",
  violet: "#805720",
  slate: "#555E60",
  secondary: "#555E60",
  line: "#A3B7BA",
  elevated: "#D8E8E9",
  muted: "#555E60",
};

export const AppearanceContext = createContext(colors);
export const useColors = () => useContext(AppearanceContext);
export const useLightAppearance = () => useColors() === lightColors;

export function useGlassColors() {
  const material = glassPalette[useLightAppearance() ? "light" : "dark"];
  return {
    glassPrimary: material.primary,
    glassRaised: material.raised,
    glassLens: material.lens,
    glassElevated: material.elevated,
    glassDock: material.dock,
    glassDialog: material.dialog,
    glassBorder: material.border,
    glassEdge: material.edge,
    glassAccent: material.selection,
    glassCardShadow: material.cardShadow,
    glassDockShadow: material.dockShadow,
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
