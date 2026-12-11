import React, { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Notice, Row, Surface, ProgressTrack } from "../src/consumer";
import {
  goalDefinitions,
  goalKinds,
  goalProgress,
  type FitnessGoal,
  type FitnessGoalKind,
} from "../src/fitness/goals";
import { loadGoals, saveGoal } from "../src/fitness/goal-storage";
import {
  distanceLabel,
  metersPerUnit,
  type Fact,
  type Units,
} from "../src/fitness/model";
import { useFitness } from "../src/fitness/use-fitness";
import { usePreferences } from "../src/fitness/preferences";
import { Field, IconAction } from "../src/fitness/ui";
import { clock } from "../src/running/model";
import { useSession } from "../src/session";
import { Button, Label, Page } from "../src/ui";

function Goals({
  owner,
  facts,
  units,
}: {
  owner: string | null;
  facts: Fact[];
  units: Units;
}) {
  const [goals, setGoals] = useState<FitnessGoal[]>();
  const [editor, edit] = useState<FitnessGoalKind>();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    setError("");
    try {
      setGoals(await loadGoals(owner));
    } catch {
      setError("Could not open private goals.");
    }
  }, [owner]);
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const display = (kind: FitnessGoalKind, value: number) => {
    const unit = goalDefinitions[kind].unit;
    return unit === "distance"
      ? distanceLabel(value, units)
      : unit === "time"
        ? clock(value)
        : String(value);
  };
  const scale = (kind: FitnessGoalKind) =>
    goalDefinitions[kind].unit === "distance"
      ? metersPerUnit(units)
      : goalDefinitions[kind].unit === "time"
        ? 60
        : 1;
  const persist = async (goal: FitnessGoal) => {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await saveGoal(owner, goal);
      setGoals((prior) => [
        ...(prior ?? []).filter((entry) => entry.kind !== goal.kind),
        goal,
      ]);
      edit(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the goal.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Label>
        Private targets based on your saved activities on this device.
      </Label>
      {error && <Label accessibilityRole="alert">{error}</Label>}
      {!goals ? (
        error ? (
          <Button label="Retry" onPress={refresh} />
        ) : (
          <Label>Loading goals…</Label>
        )
      ) : (
        goalKinds.map((kind) => {
          const { label, unit } = goalDefinitions[kind];
          const goal = goals.find((g) => g.kind === kind);
          const progress = goal?.enabled
            ? goalProgress(goal, facts)
            : undefined;
          const suffix =
            unit === "distance"
              ? units
              : unit === "time"
                ? "minutes"
                : undefined;
          return (
            <Surface key={kind}>
              <Row
                title={label}
                value={
                  progress
                    ? `${display(kind, progress.value)} / ${display(kind, progress.target)}`
                    : goal
                      ? "Disabled"
                      : "No target"
                }
              />
              {progress && (
                <ProgressTrack
                  fraction={progress.fraction}
                  label={label + " progress"}
                />
              )}
              {editor === kind ? (
                <>
                  <Field
                    accessibilityLabel={`${label} target${suffix ? " in " + suffix : ""}`}
                    placeholder={suffix ? `Target in ${suffix}` : "Target"}
                    keyboardType={
                      unit === "count" ? "number-pad" : "decimal-pad"
                    }
                    value={input}
                    maxLength={16}
                    onChangeText={setInput}
                  />
                  <Button
                    label="Save goal"
                    loading={busy}
                    onPress={() => {
                      const value = input.trim().replace(",", ".");
                      if (!/^\d+(?:\.\d+)?$/.test(value)) {
                        setError("Enter a positive numeric target.");
                        return;
                      }
                      const unchanged =
                        goal &&
                        value ===
                          String(
                            Number((goal.target / scale(kind)).toFixed(6)),
                          );
                      void persist({
                        kind,
                        target: unchanged
                          ? goal.target
                          : Number(value) * scale(kind),
                        enabled: true,
                      });
                    }}
                  />
                  <Button
                    label="Cancel"
                    secondary
                    onPress={() => {
                      edit(undefined);
                      setError("");
                    }}
                  />
                </>
              ) : (
                <Button
                  label={
                    goal
                      ? `Edit ${label.toLowerCase()}`
                      : `Set ${label.toLowerCase()}`
                  }
                  secondary
                  disabled={busy}
                  onPress={() => {
                    setError("");
                    edit(kind);
                    setInput(
                      goal
                        ? String(Number((goal.target / scale(kind)).toFixed(6)))
                        : "",
                    );
                  }}
                />
              )}
              {goal?.enabled && (
                <Button
                  label={`Disable ${label.toLowerCase()}`}
                  secondary
                  disabled={busy}
                  onPress={() => void persist({ ...goal, enabled: false })}
                />
              )}
            </Surface>
          );
        })
      )}
    </>
  );
}

export default function FitnessGoals() {
  const { owner, facts, loaded, error } = useFitness();
  const { demo } = useSession();
  const {
    prefs: { units },
  } = usePreferences();
  return (
    <Page
      title="Personal goals"
      compact
      action={
        <IconAction
          label="Back to Stats"
          icon="back"
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace({
                  pathname: "/(tabs)/you",
                  params: { section: "Stats" },
                })
          }
        />
      }
    >
      {demo ? (
        <Notice title="Personal goals are unavailable in practice" />
      ) : error ? (
        <Notice title="Could not read saved activities" />
      ) : !loaded ? (
        <Label>Loading fitness data…</Label>
      ) : (
        <Goals
          key={owner === null ? "guest" : "user." + owner}
          owner={owner}
          facts={facts}
          units={units}
        />
      )}
    </Page>
  );
}
