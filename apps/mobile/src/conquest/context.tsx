import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import type {
  ChallengeKind,
  ChallengeTicket,
  GameHome,
  GameplayReceipt,
  GameTerritory,
} from "@funrun/shared";
import { useAuth } from "../auth";
import { useSession } from "../session";
import { draft, history } from "../running/storage";
import type { Activity } from "../running/model";
import { territoryApi } from "./api";
import { syncActivity } from "./submission";
import { wasDeletedOnDevice } from "../deletion";

type Selection = { territoryId: string; ticket: ChallengeTicket };
const preference = (id: string) => "funrun.capture.v1." + id;
const receiptKey = (id: string, activity: string) =>
  "funrun.claim.v1." + id + "." + activity;

function useConquestState(actor?: string, token?: string) {
  const [setting, setSetting] = useState<{ actor: string; enabled: boolean }>();
  const [selection, setSelection] = useState<{
    actor: string;
    value: Selection;
  }>();
  const [snapshot, setSnapshot] = useState<{
    actor: string;
    home?: GameHome;
    error?: string;
  }>();
  const [cached, setCached] = useState<Record<string, GameplayReceipt>>({});
  const [revision, revise] = useState(0);
  const [visible, setVisible] = useState<{
    actor: string;
    items: Record<string, GameTerritory>;
  }>();
  const rememberTerritories = useCallback(
    (items: GameTerritory[]) => {
      if (!actor || !items.length) return;
      setVisible((previous) => {
        const byId = previous?.actor === actor ? previous.items : {};
        return {
          actor,
          items: Object.fromEntries(
            [
              ...Object.entries(byId),
              ...items
                .filter((item) => item.geometry)
                .map((item) => [item.id, item] as const),
            ].slice(-150),
          ),
        };
      });
    },
    [actor],
  );
  const activeActor = useRef(actor);
  useEffect(() => {
    activeActor.current = actor;
    return () => {
      activeActor.current = undefined;
    };
  }, [actor]);
  const inFlight = useRef(new Map<string, Promise<void>>());
  const refreshing = useRef<{ token: string; work: Promise<boolean> }>(
    undefined,
  );

  useEffect(() => {
    if (!actor) return;
    let live = true;
    void Storage.getItem(preference(actor))
      .then((value) => {
        if (live) setSetting({ actor, enabled: value === "yes" });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [actor]);

  const refresh = useCallback(async () => {
    if (!actor || !token) return true;
    if (refreshing.current?.token === token) return refreshing.current.work;
    const work = territoryApi
      .home(token)
      .then((home) => {
        if (activeActor.current === actor) {
          setSnapshot({ actor, home });
          revise((value) => value + 1);
        }
        return true;
      })
      .catch((e: unknown) => {
        if (activeActor.current === actor)
          setSnapshot((old) => ({
            actor,
            home: old?.actor === actor ? old.home : undefined,
            error:
              e instanceof Error ? e.message : "Territory service unavailable.",
          }));
        return false;
      })
      .finally(() => {
        if (refreshing.current?.work === work) refreshing.current = undefined;
      });
    refreshing.current = { token, work };
    return work;
  }, [actor, token]);

  const submit = useCallback(
    async (activity: Activity) => {
      if (
        !token ||
        !actor ||
        activeActor.current !== actor ||
        activity.gameplay?.actor !== actor
      )
        return;
      const key = receiptKey(actor, activity.id);
      const running = inFlight.current.get(key);
      if (running) return running;
      let sent = false;
      const work = syncActivity(
        activity,
        actor,
        async () => {
          const value = await Storage.getItem(key);
          return value ? (JSON.parse(value) as GameplayReceipt) : undefined;
        },
        async (args) => {
          if (activeActor.current !== actor)
            throw Error("Signed-in profile changed");
          const result = await territoryApi.submit(token, args);
          sent = true;
          return result;
        },
        async (value) => {
          if (activeActor.current === actor && !wasDeletedOnDevice(actor))
            await Storage.setItem(key, JSON.stringify(value));
        },
      )
        .then((result) => {
          if (!result || activeActor.current !== actor) return;
          setCached((previous) =>
            previous[key] ? previous : { ...previous, [key]: result },
          );
          if (sent) {
            revise((value) => value + 1);
            void refresh();
          }
        })
        .catch(() => {
          // The persisted activity is the retry queue. Leave it pending.
        })
        .finally(() => {
          inFlight.current.delete(key);
        });
      inFlight.current.set(key, work);
      return work;
    },
    [actor, token, refresh],
  );

  useEffect(() => {
    if (!actor || !token) return;
    let live = true,
      checking = false;
    const check = async () => {
      if (!live || checking || AppState.currentState === "background") return;
      checking = true;
      try {
        const [current, saved] = await Promise.all([draft(), history()]);
        for (const activity of current ? [current, ...saved] : saved) {
          if (!live) break;
          await submit(activity);
        }
        if (live) void refresh();
      } catch {
        // Local history remains available and the next foreground check retries.
      } finally {
        checking = false;
      }
    };
    void check();
    const timer = setInterval(() => void check(), 30_000);
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    const online = () => void check();
    globalThis.addEventListener?.("online", online);
    return () => {
      live = false;
      clearInterval(timer);
      app.remove();
      globalThis.removeEventListener?.("online", online);
    };
  }, [actor, token, submit, refresh]);

  const receipt = useCallback(
    (activity: Activity) =>
      actor && activity.gameplay?.actor === actor
        ? cached[receiptKey(actor, activity.id)]
        : undefined,
    [actor, cached],
  );
  return {
    actor,
    token,
    revision,
    visibleTerritories: visible?.actor === actor ? visible?.items : undefined,
    rememberTerritories,
    refresh,
    submit,
    home: snapshot?.actor === actor ? snapshot?.home : undefined,
    error: snapshot?.actor === actor ? snapshot?.error : undefined,
    enabled: setting?.actor === actor && setting?.enabled === true,
    selected: selection?.actor === actor ? selection?.value : undefined,
    receipt,
    setEnabled: async (enabled: boolean) => {
      if (!actor) return;
      await Storage.setItem(preference(actor), enabled ? "yes" : "no");
      setSetting({ actor, enabled });
    },
    begin: async (id: string, kind: ChallengeKind) => {
      if (!actor || !token) return;
      const ticket = await territoryApi.begin(token, id, kind);
      setSelection({ actor, value: { territoryId: id, ticket } });
      revise((value) => value + 1);
      void refresh();
    },
    clearSelection: () => setSelection(undefined),
    cancel: async (id: string) => {
      if (!token) return;
      await territoryApi.cancel(token, id);
      setSelection((old) => (old?.value.territoryId === id ? undefined : old));
      revise((value) => value + 1);
      void refresh();
    },
    configure: async (
      territory: GameTerritory,
      name: string,
      distance: number,
    ) => {
      if (!token) throw Error("Sign in to configure territories.");
      const updated = await territoryApi.configure(
        token,
        territory.id,
        name,
        distance,
      );
      revise((value) => value + 1);
      void refresh();
      return updated;
    },
  };
}

const Conquest = createContext<ReturnType<typeof useConquestState> | null>(
  null,
);

export function ConquestProvider({ children }: React.PropsWithChildren) {
  const { session } = useAuth();
  const { demo } = useSession();
  const actor = demo ? undefined : session?.user.id;
  return (
    <AccountConquest
      key={actor ?? "guest"}
      actor={actor}
      token={actor ? session?.access_token : undefined}
    >
      {children}
    </AccountConquest>
  );
}

function AccountConquest({
  actor,
  token,
  children,
}: React.PropsWithChildren<{ actor?: string; token?: string }>) {
  return (
    <Conquest.Provider value={useConquestState(actor, token)}>
      {children}
    </Conquest.Provider>
  );
}

export function useConquest() {
  const context = useContext(Conquest);
  if (!context) throw Error("ConquestProvider missing");
  return context;
}
