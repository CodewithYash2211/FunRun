import React, { useEffect, useState } from "react";
import { Switch, TextInput, View } from "react-native";
import { router } from "expo-router";
import type {
  ChallengeKind,
  GameTerritory,
  GameplayReceipt,
  TerritoryBounds,
} from "@funrun/shared";
import { Button, Label, useUiStyles } from "../ui";

import { useColors } from "../appearance";
import { useConquest } from "./context";
import { territoryApi } from "./api";
import { usePreferences } from "../fitness/preferences";
import { formatArea, formatDistance } from "./geometry";

export function useViewportTerritories(bounds: TerritoryBounds | undefined) {
  const { actor, token, revision, rememberTerritories } = useConquest();
  const [result, set] = useState<{ actor: string; items: GameTerritory[] }>();
  const [error, setError] = useState(false);
  const needsZoom =
    !!bounds && (bounds[2] - bounds[0] > 5 || bounds[3] - bounds[1] > 5);
  useEffect(() => {
    setError(false);
    if (!actor || !token || !bounds || needsZoom) {
      set(undefined);
      return;
    }
    let live = true;
    const timeout = setTimeout(() => {
      void territoryApi
        .viewport(token, bounds)
        .then((result) => {
          if (live) {
            set({ actor, items: result });
            rememberTerritories(result);
          }
        })
        .catch(() => {
          if (live) {
            set(undefined);
            setError(true);
          }
        });
    }, 280);
    return () => {
      live = false;
      clearTimeout(timeout);
    };
  }, [actor, bounds, needsZoom, token, revision, rememberTerritories]);
  return {
    items:
      token && bounds && !needsZoom && result?.actor === actor
        ? (result?.items ?? [])
        : [],
    error,
    needsZoom: !!token && needsZoom,
  };
}

export function CaptureSetting() {
  const styles = useUiStyles();
  const { actor, enabled, setEnabled } = useConquest();
  const [error, setError] = useState(false);
  if (!actor) return null;
  return (
    <>
      <View style={styles.row}>
        <Label style={{ flex: 1 }}>Territory capture</Label>
        <Switch
          accessibilityLabel="Territory capture"
          value={enabled}
          onValueChange={(value) => {
            setError(false);
            void setEnabled(value).catch(() => setError(true));
          }}
        />
      </View>
      <Label style={styles.muted}>
        Participating sends GPS evidence for validation. Captured boundaries are
        visible to other players. Stay on public paths.
      </Label>
      {error && <Label>Could not save territory preference.</Label>}
    </>
  );
}

export function ChallengeSetup() {
  const styles = useUiStyles();
  const game = useConquest();
  const selected = game.selected;
  if (!selected) return null;
  const { ticket } = selected;
  return (
    <>
      <Label style={styles.subheading}>
        {ticket.kind === "attack" ? "Attack" : "Defend"} · {ticket.name}
      </Label>
      <Label>
        {formatDistance(ticket.targetM)} inside the boundary in one activity.
      </Label>
      <Label style={styles.muted}>
        GPS evidence is submitted for this challenge. Keep to public paths.
      </Label>
      <Button
        secondary
        label="Continue without challenge"
        onPress={() => {
          game.clearSelection();
          if (ticket.kind === "attack")
            void game.cancel(selected.territoryId).catch(() => {});
        }}
      />
    </>
  );
}

export function ChallengeActions({ territory }: { territory: GameTerritory }) {
  const game = useConquest();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const kind: ChallengeKind | undefined =
    territory.mine && territory.state === "contested"
      ? "defense"
      : !territory.mine &&
          (territory.state === "owned" ||
            (territory.state === "attempt" && territory.myAttempt))
        ? "attack"
        : undefined;
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update challenge.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {kind && (
        <Button
          label={
            kind === "defense"
              ? "Defend territory"
              : territory.myAttempt
                ? "Continue attack"
                : "Attack territory"
          }
          loading={busy}
          onPress={() =>
            void run(async () => {
              await game.begin(territory.id, kind);
              router.navigate("/(tabs)/go");
            })
          }
        />
      )}
      {territory.myAttempt && territory.state === "attempt" && (
        <Button
          label="Cancel attack attempt"
          secondary
          disabled={busy}
          onPress={() => void run(() => game.cancel(territory.id))}
        />
      )}
      {!!error && <Label>{error}</Label>}
    </>
  );
}

export function TerritoryDetails({ territory }: { territory: GameTerritory }) {
  const styles = useUiStyles();
  const {
    prefs: { units },
  } = usePreferences();
  const { mine, state, name, ownerName, areaM2, targetM, defenseM, deadline } =
    territory;
  return (
    <>
      <Label style={styles.subheading}>{name}</Label>
      <Label>
        {mine ? "Owned by you" : ownerName} · {formatArea(areaM2, units)}
      </Label>
      <Label>
        {state === "contested"
          ? "Contested"
          : state === "attempt"
            ? "Attack attempt in progress"
            : "Owned"}
      </Label>
      <Label>Attack target {formatDistance(targetM)}</Label>
      {territory.lastEligibleM !== null && (
        <Label>
          Last activity · {formatDistance(territory.lastEligibleM)} eligible
        </Label>
      )}
      {state === "contested" && defenseM !== null && (
        <Label>Defense target {formatDistance(defenseM)}</Label>
      )}
      {deadline && state === "contested" && (
        <DefenseCountdown deadline={deadline} />
      )}
    </>
  );
}

export function DefenseCountdown({
  deadline,
  label = "to defend",
}: {
  deadline: string;
  label?: string;
}) {
  const colors = useColors();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const minutes = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 60_000));
  return (
    <Label style={{ color: colors.violet }}>
      {minutes
        ? `${Math.floor(minutes / 60)}h ${minutes % 60}m ${label}`
        : "Time expired · awaiting server update"}
    </Label>
  );
}

export function ChallengeEditor({ territory }: { territory: GameTerritory }) {
  const colors = useColors();
  const { configure } = useConquest();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(territory.name);
  const [target, setTarget] = useState(String(Math.ceil(territory.targetM)));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (!territory.mine || territory.state !== "owned") return null;
  return (
    <>
      <Button
        label={open ? "Close challenge settings" : "Set attack challenge"}
        secondary
        onPress={() => setOpen(!open)}
      />
      {open && (
        <>
          <Label>Territory name</Label>
          <TextInput
            accessibilityLabel="Territory name"
            value={name}
            onChangeText={setName}
            maxLength={40}
            style={{
              color: colors.ice,
              borderBottomWidth: 1,
              borderColor: colors.line,
              padding: 10,
            }}
          />
          <Label>
            Attack target in meters · {Math.ceil(territory.basisM)}–
            {Math.floor(territory.basisM * 3)}
          </Label>
          <TextInput
            accessibilityLabel="Attack target in meters"
            value={target}
            onChangeText={setTarget}
            keyboardType="decimal-pad"
            style={{
              color: colors.ice,
              borderBottomWidth: 1,
              borderColor: colors.line,
              padding: 10,
            }}
          />
          <Button
            label="Save challenge"
            loading={busy}
            onPress={() => {
              setBusy(true);
              setMessage("");
              void configure(territory, name, Number(target))
                .then(() => {
                  setOpen(false);
                  setMessage("Challenge saved.");
                })
                .catch((e) =>
                  setMessage(
                    e instanceof Error
                      ? e.message
                      : "Could not save challenge.",
                  ),
                )
                .finally(() => setBusy(false));
            }}
          />
        </>
      )}
      {!!message && <Label accessibilityLiveRegion="polite">{message}</Label>}
    </>
  );
}

export function CaptureSummary({
  receipt,
}: {
  receipt: GameplayReceipt | undefined;
}) {
  const colors = useColors();
  const { home } = useConquest();
  const {
    prefs: { units },
  } = usePreferences();
  if (!receipt)
    return (
      <Label accessibilityLiveRegion="polite">
        Territory verification pending. FunRun retries when connected.
      </Label>
    );
  if (receipt.status === "claimed") {
    const t = receipt.territory;
    const current = home?.territories.find((item) => item.id === t.id);
    return (
      <>
        <Label style={{ color: colors.lime }}>
          {receipt.claimOutcome === "expanded"
            ? "Territory expanded"
            : "New territory captured"}{" "}
          · {formatArea(t.areaM2, units)}
        </Label>
        {receipt.rivalAreaExcluded && (
          <Label>Existing rival ground was excluded from this award.</Label>
        )}
        <Label>{current?.name ?? t.name}</Label>
        {current && <ChallengeEditor key={current.name} territory={current} />}
      </>
    );
  }
  if (receipt.status === "contested")
    return (
      <Label style={{ color: colors.violet }}>
        Attack confirmed · {formatDistance(receipt.eligibleM)} inside · 24-hour
        defense window opened.
      </Label>
    );
  if (receipt.status === "defended")
    return (
      <Label style={{ color: colors.lime }}>
        Defense confirmed · {formatDistance(receipt.eligibleM)} inside.
      </Label>
    );
  if (receipt.status === "no_area") {
    return (
      <Label accessibilityLiveRegion="polite">
        {receipt.claimOutcome === "revisited"
          ? "You revisited your territory. No new ground was added."
          : receipt.claimOutcome === "rival"
            ? "The claim overlapped rival territory. No unclaimed ground qualified."
            : "No new unclaimed territory on this route."}
      </Label>
    );
  }
  return (
    <Label>
      {receipt.status === "rejected" && !receipt.evidenceStatus
        ? "Territory claim rejected. "
        : ""}
      {receipt.reason}
      {receipt.status === "short"
        ? " · " + formatDistance(receipt.eligibleM) + " eligible"
        : ""}
    </Label>
  );
}
