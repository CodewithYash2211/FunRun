import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";
import { usePreferences } from "./fitness/preferences";
import { colors } from "./theme";

export const lightColors: typeof colors = {
  ink: "#F5F7F1",
  navy: "#FFFFFF",
  ice: "#102031",
  lime: "#315D11",
  coral: "#A52E26",
  aqua: "#006C5A",
  violet: "#563EAB",
  slate: "#516174",
  secondary: "#465768",
  line: "#CCD5CA",
  elevated: "#E8EEE4",
  muted: "#566654",
};
export const AppearanceContext = createContext(colors);
export const useColors = () => useContext(AppearanceContext);

export function AppearanceProvider({ children }: React.PropsWithChildren) {
  const { prefs } = usePreferences();
  const system = useColorScheme();
  const light =
    prefs.appearance === "Light" ||
    (prefs.appearance === "System" && system === "light");
  return (
    <AppearanceContext.Provider value={light ? lightColors : colors}>
      {children}
    </AppearanceContext.Provider>
  );
}
