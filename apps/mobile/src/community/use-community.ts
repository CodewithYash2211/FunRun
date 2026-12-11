import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import Storage from "@react-native-async-storage/async-storage";
import { supabase, useAuth } from "../auth";
import { useSession } from "../session";
import { wasDeletedOnDevice } from "../deletion";
import type { Fact } from "../fitness/model";
import { useConquest } from "../conquest/context";
import {
  eligibleActivities,
  isPersonal,
  resolveChallenges,
  type CommunityHome,
  type Definition,
  type Receipts,
} from "./model";

const empty: Receipts = { awards: {}, seen: {} };
const receiptKey = (actor: string) => `funrun.community.v1.${actor}`;
const cacheKey = (scope: string) => `funrun.community-cache.v1.${scope}`;
const pendingWrites = new Map<string, Promise<Receipts>>();

function commitReceipts(actor: string, change: (prior: Receipts) => Receipts) {
  const task = (
    pendingWrites.get(actor)?.catch(() => empty) ?? Promise.resolve(empty)
  ).then(async () => {
    if (wasDeletedOnDevice(actor)) return empty;
    const raw = await Storage.getItem(receiptKey(actor));
    const prior = raw ? (JSON.parse(raw) as Receipts) : empty;
    const next = change(prior);
    if (next !== prior && !wasDeletedOnDevice(actor))
      await Storage.setItem(receiptKey(actor), JSON.stringify(next));
    return next;
  });
  pendingWrites.set(actor, task);
  void task
    .finally(() => {
      if (pendingWrites.get(actor) === task) pendingWrites.delete(actor);
    })
    .catch(() => {});
  return task;
}

export function useCommunity(facts: Fact[], fitnessReady: boolean) {
  const { session, loading } = useAuth();
  const { receipt } = useConquest();
  const { demo } = useSession();
  const actor = !demo ? session?.user.id : undefined;
  const token = actor ? session?.access_token : undefined;
  const scope = demo || loading ? undefined : (actor ?? "guest");
  const [data, setData] = useState<{
    scope: string;
    home: CommunityHome;
    cached: boolean;
  }>();
  const [unavailable, setUnavailable] = useState<string>();
  const [receipts, setReceipts] = useState<{
    actor: string;
    value: Receipts;
  }>();
  const current = useRef(scope);
  current.current = scope;
  const activeRequest = useRef<{ scope: string; task: Promise<boolean> }>(
    undefined,
  );
  const refresh = useCallback(async () => {
    if (!scope || !supabase) return false;
    if (activeRequest.current?.scope === scope)
      return activeRequest.current.task;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 12000);
    const request = supabase
      .rpc("funrun_community_home")
      .abortSignal(abort.signal);
    if (token) request.setHeader("Authorization", `Bearer ${token}`);
    const task = Promise.resolve(request)
      .then(({ data: payload, error }) => {
        if (
          error ||
          !Array.isArray(payload?.catalog) ||
          !Array.isArray(payload?.joined)
        )
          throw Error("Challenge service unavailable");
        if (
          current.current === scope &&
          !(actor && wasDeletedOnDevice(actor))
        ) {
          const home = {
            ...payload,
            joined: actor ? payload.joined : [],
          } as CommunityHome;
          setData({ scope, home, cached: false });
          setUnavailable(undefined);
          void Storage.setItem(cacheKey(scope), JSON.stringify(home)).catch(
            () => {},
          );
        }
        return true;
      })
      .catch(() => {
        if (current.current === scope) setUnavailable(scope);
        return false;
      })
      .finally(() => {
        clearTimeout(timer);
        if (activeRequest.current?.task === task)
          activeRequest.current = undefined;
      });
    activeRequest.current = { scope, task };
    return task;
  }, [scope, actor, token]);

  useFocusEffect(
    useCallback(() => {
      if (!scope) return;
      let live = true;
      void Storage.getItem(cacheKey(scope))
        .then((raw) => {
          if (!live || !raw) return;
          const home = JSON.parse(raw) as CommunityHome;
          setData((previous) =>
            previous?.scope === scope
              ? previous
              : { scope, home, cached: true },
          );
        })
        .catch(() => {});
      if (actor)
        void commitReceipts(actor, (previous) => previous)
          .then((value) => {
            if (live) setReceipts({ actor, value });
          })
          .catch(() => {
            if (live) setReceipts({ actor, value: empty });
          });
      void refresh();
      const timer = setInterval(() => void refresh(), 60000);
      const visibility = AppState.addEventListener("change", (value) => {
        if (value === "active") void refresh();
      });
      return () => {
        live = false;
        clearInterval(timer);
        visibility.remove();
      };
    }, [scope, actor, refresh]),
  );

  const home = data?.scope === scope ? data?.home : undefined;
  const saved = receipts?.actor === actor && receipts ? receipts.value : empty;
  const activities = useMemo(
    () =>
      actor && fitnessReady
        ? eligibleActivities(facts, actor, Date.now(), receipt)
        : [],
    [facts, actor, fitnessReady, receipt],
  );
  const records = useMemo(
    () =>
      home ? resolveChallenges(home, activities, saved.awards) : undefined,
    [home, activities, saved.awards],
  );
  const joined = records?.joined;
  useEffect(() => {
    if (!actor || !joined || receipts?.actor !== actor) return;
    const fresh = joined.filter(
      (r) =>
        isPersonal(r.metric) &&
        r.completed !== undefined &&
        saved.awards[r.key] === undefined,
    );
    if (!fresh.length) return;
    let live = true;
    void commitReceipts(actor, (previous) => {
      const awards = { ...previous.awards };
      for (const r of fresh) awards[r.key] ??= r.completed!;
      return { ...previous, awards };
    })
      .then((value) => {
        if (live) setReceipts({ actor, value });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [actor, joined, receipts?.actor, saved.awards]);

  const completed = (joined ?? [])
    .filter((r) => r.completed !== undefined)
    .sort((a, b) => b.completed! - a.completed!);
  const achievement =
    receipts?.actor === actor
      ? completed.find((r) => !saved.seen[r.key])
      : undefined;
  return {
    actor,
    demo,
    home,
    records,
    completed,
    achievement,
    refresh,
    error: !!scope && (!supabase || unavailable === scope),
    online: !!home && data?.cached === false && unavailable !== scope,
    dismiss: async (key: string) => {
      if (!actor) return;
      const value = await commitReceipts(actor, (previous) => ({
        ...previous,
        seen: { ...previous.seen, [key]: true },
      }));
      if (current.current === actor) setReceipts({ actor, value });
    },
    join: async (definition: Definition) => {
      if (!scope || !token || !supabase)
        throw Error("Sign in to join challenges.");
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 12000);
      const response = await Promise.resolve(
        supabase
          .rpc("funrun_join_community", {
            p_code: definition.code,
            p_starts_at: definition.startsAt,
          })
          .setHeader("Authorization", `Bearer ${token}`)
          .abortSignal(abort.signal),
      ).finally(() => clearTimeout(timer));
      if (response.error) {
        if (response.error.code === "22023") {
          void refresh();
          throw Error("This period has changed. Refresh the challenge list.");
        }
        throw Error("Could not join right now. Try again when connected.");
      }
      if (!(await refresh()))
        throw Error("Join saved. Refresh to see your challenge.");
    },
  };
}
