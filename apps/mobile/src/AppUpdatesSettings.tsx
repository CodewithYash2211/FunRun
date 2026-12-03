import React from "react";
import * as Updates from "expo-updates";
import { Section } from "./fitness/ui";
import { Button, Label } from "./ui";
import {
  appUpdatesEnabled,
  checkAppUpdate,
  installAppUpdate,
  useAppUpdates,
} from "./app-updates";

const messages = {
  idle: "Check for a new FunRun update.",
  checking: "Checking for updates…",
  current: "FunRun is up to date.",
  available: "An update is available.",
  "check-failed": "Could not check for updates. Try again when online.",
  installing: "Preparing the update…",
  recording: "Save or discard the current activity before restarting FunRun.",
  "install-failed": "Could not apply the update. Try again.",
  downloaded: "The update is ready. Restart to apply it.",
};

export function AppUpdatesSettings() {
  const { status, candidate } = useAppUpdates();
  const enabled = appUpdatesEnabled();
  return (
    <Section title="App Updates">
      {enabled ? (
        <>
          <Label>
            {Updates.channel ?? "Local"} ·{" "}
            {Updates.isEmbeddedLaunch ? "Bundled with app" : "OTA update"}
          </Label>
          <Label accessibilityLiveRegion="polite">{messages[status]}</Label>
          {candidate !== "cached" && (
            <Button
              label="Check for updates"
              secondary
              loading={status === "checking"}
              disabled={status === "installing"}
              onPress={() => void checkAppUpdate()}
            />
          )}
          {candidate !== "none" && (
            <Button
              label={
                candidate === "cached"
                  ? "Restart to apply"
                  : "Install and restart"
              }
              loading={status === "installing"}
              onPress={() => void installAppUpdate()}
            />
          )}
        </>
      ) : (
        <Label>App updates are unavailable in this version of FunRun.</Label>
      )}
    </Section>
  );
}
