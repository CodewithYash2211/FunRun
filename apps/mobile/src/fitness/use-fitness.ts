import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../auth";
import { readActivityHistory } from "../running/storage";
import { activityFacts, type Fact } from "./model";

export function useFitness(archive = false) {
  const { session, loading } = useAuth();
  const owner = session?.user.id ?? null;
  const key = String(owner) + ":" + archive;
  const [view, setView] = useState<{
    key: string;
    facts: Fact[];
    error?: boolean;
    incomplete?: boolean;
  }>();
  useFocusEffect(
    useCallback(() => {
      if (loading || (archive && owner !== null)) return;
      let live = true;
      void readActivityHistory()
        .then(({ activities, incomplete }) => {
          if (live)
            setView({
              key,
              facts: activityFacts(activities, owner, archive),
              incomplete,
            });
        })
        .catch(() => {
          if (live) setView({ key, facts: [], error: true });
        });
      return () => {
        live = false;
      };
    }, [owner, loading, key, archive]),
  );
  const current = !loading && view?.key === key ? view : undefined;
  return {
    owner,
    facts: current?.facts ?? [],
    loaded: !!current,
    error: current?.error ?? false,
    incomplete: current?.incomplete ?? false,
  };
}
