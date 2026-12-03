import React, { createContext, useContext, useEffect, useState } from "react";
import Storage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { GameProvider } from "./demo/context";
import { ReducedMotionConfig, ReduceMotion } from "react-native-reanimated";
interface Session {
  demo: boolean;
  setDemo: (v: boolean) => void;
  haptics: boolean;
  setHaptics: (v: boolean) => void;
  reduced: boolean;
  setReduced: (v: boolean) => void;
  first: boolean;
  complete: () => void;
  pulse: () => void;
}
const Context = createContext<Session | null>(null);
export const demoAllowed = () =>
  __DEV__ && process.env.EXPO_PUBLIC_DEMO_ENABLED === "true";
export function SessionProvider({ children }: React.PropsWithChildren) {
  const [demo, update] = useState(false),
    [haptics, h] = useState(true),
    [reduced, r] = useState(false),
    [first, f] = useState(false);
  useEffect(() => {
    let live = true;
    Storage.multiGet(["funrun.guide", "funrun.haptics", "funrun.motion"])
      .then((rows) => {
        if (live) {
          const v = Object.fromEntries(rows);
          f(v["funrun.guide"] !== "yes");
          h(v["funrun.haptics"] !== "false");
          r(v["funrun.motion"] === "true");
        }
      })
      .catch(() => {
        if (live) f(true);
      });
    return () => {
      live = false;
    };
  }, []);
  const save = (k: string, v: string) => {
    void Storage.setItem("funrun." + k, v).catch(() => {});
  };
  return (
    <Context.Provider
      value={{
        demo,
        setDemo: (v) => update(v && demoAllowed()),
        haptics,
        setHaptics: (v) => {
          h(v);
          save("haptics", String(v));
        },
        reduced,
        setReduced: (v) => {
          r(v);
          save("motion", String(v));
        },
        first,
        complete: () => {
          f(false);
          save("guide", "yes");
        },
        pulse: () => {
          if (haptics) void Haptics.selectionAsync().catch(() => {});
        },
      }}
    >
      {reduced && <ReducedMotionConfig mode={ReduceMotion.Always} />}
      <GameProvider enabled={demo}>{children}</GameProvider>
    </Context.Provider>
  );
}
export function useSession() {
  const v = useContext(Context);
  if (!v) throw Error("SessionProvider missing");
  return v;
}
export const useReduceMotion = () => useContext(Context)?.reduced ?? false;
