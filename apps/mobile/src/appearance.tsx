import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import { usePreferences } from "./fitness/preferences";
import { colors, glass } from "./theme";

export const lightColors: typeof colors = {
  ink: "#121818",
  navy: "#E5EFEF",
  ice: "#8BCDE1",
  lime: "#C7FF4A",
  coral: "#FF6B57",
  aqua: "#35E0C8",
  violet: "#7A5CFF",
  slate: "#556268",
  secondary: "#555E60",
  line: "#C8D4D4",
  elevated: "#D6E2E2",
  muted: "#7A8385",
};

export const AppearanceContext = createContext(colors);
export const useColors = () => useContext(AppearanceContext);

export function useGlassColors() {
  const c = useColors();
  const isLight = c.ink === "#121818";
  const base = isLight ? "255,255,255" : "13,27,42";
  return {
    glassPrimary: `rgba(${base},${glass.primary})`,
    glassElevated: `rgba(${base},${glass.elevated})`,
    glassDock: `rgba(${base},${glass.dock})`,
    glassBorder: isLight
      ? "rgba(255,255,255,0.35)"
      : "rgba(255,255,255,0.08)",
    glassAccent: isLight
      ? "rgba(139,205,225,0.18)"
      : "rgba(139,205,225,0.10)",
    glassSpecular: glass.specular.highlight,
  };
}

export function AppearanceProvider({ children }: React.PropsWithChildren) {
  const { prefs } = usePreferences();
  const system = useColorScheme();
  const light =
    prefs.appearance === "Light" ||
    (prefs.appearance === "System" && system === "light");
  const value = light ? lightColors : { ...colors, secondary: "#BCC2C8" };
  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}
