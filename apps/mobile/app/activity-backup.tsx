import React, { useRef, useState } from "react";
import { Platform } from "react-native";
import { Redirect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColors } from "../src/appearance";
import { supabase, useAuth } from "../src/auth";
import { chooseBackupFile, saveBackupFile } from "../src/backup/files";
import { activityBackupAvailable } from "../src/backup/availability";
import {
  prepareBackup,
  restoreBackup,
  verifyBackup,
} from "../src/backup/service";
import { Notice, Surface } from "../src/consumer";
import { Field, IconAction } from "../src/fitness/ui";
import { holdActivityAction } from "../src/running/restart-guard";
import { draft } from "../src/running/storage";
import { useSession } from "../src/session";
import { Button, Label, Page } from "../src/ui";

export default function ActivityBackup() {
  if (!activityBackupAvailable)
    return (
      <Redirect
        href={{ pathname: "/settings", params: { category: "data" } }}
      />
    );
  return <ActivityBackupScreen />;
}

function ActivityBackupScreen() {
  const c = useColors();
  const { session } = useAuth();
  const { demo } = useSession();
  const owner = session?.user.id;
  const actor = useRef(owner);
  actor.current = owner;
  const [packet, setPacket] =
    useState<Awaited<ReturnType<typeof prepareBackup>>>();
  const [input, setInput] = useState<{ owner?: string; code: string }>();
  const [feedback, setFeedback] = useState<{
    owner?: string;
    message: string;
  }>();
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const current = packet?.owner === owner ? packet : undefined;
  const code = input?.owner === owner ? (input?.code ?? "") : "";
  const available =
    !!session &&
    !!supabase &&
    !demo &&
    (Platform.OS === "android" || Platform.OS === "web");
  const back = () =>
    router.canGoBack()
      ? router.back()
      : router.replace({ pathname: "/settings", params: { category: "data" } });
  const report = (message: string) => {
    if (actor.current === owner) setFeedback({ owner, message });
  };
  const withTransfer = async (action: () => Promise<void>) => {
    if (working.current || !available) return;
    const release = holdActivityAction();
    if (!release) return report("Wait for the app update to finish.");
    working.current = true;
    setBusy(true);
    report("");
    try {
      await action();
    } catch (error) {
      report(
        error instanceof Error
          ? error.message
          : "Could not complete the backup action.",
      );
    } finally {
      release();
      working.current = false;
      setBusy(false);
    }
  };
  const checkDraft = async () => {
    if (await draft())
      throw Error("Save or discard the current recording first.");
    if (actor.current !== owner) throw Error("The signed-in account changed.");
  };
  const openBackup = (restore: boolean) =>
    void withTransfer(async () => {
      if (!session) return;
      const file = await chooseBackupFile();
      if (file === undefined) return;
      await checkDraft();
      if (!restore) {
        const count = await verifyBackup(file, code, session);
        report(
          `Backup verified for this account. It contains ${count} saved ${count === 1 ? "activity" : "activities"}.`,
        );
        return;
      }
      const result = await restoreBackup(file, code, session);
      report(
        `Restored ${result.inserted} activities and kept ${result.skipped} existing records.${result.metadataSaved ? "" : " Local preferences could not be written. Retry to finish."}`,
      );
    });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Page
        compact
        title="Activity backup"
        action={
          <IconAction
            label="Back"
            icon="back"
            onPress={() => {
              if (!busy) back();
            }}
          />
        }
      >
        {!available ? (
          <Notice
            title="Activity transfer unavailable"
            detail="Use an online FunRun account on Android or in the browser. Guest history stays on its original device."
          />
        ) : (
          <>
            <Surface>
              <Label>
                Keep an encrypted copy of your saved activities, exact routes
                and local fitness data.
              </Label>
              <Label style={{ color: c.secondary }}>
                Choose where to save it. Keep the recovery code separately.
                Verify the file before removing an old installation.
              </Label>
              <Button
                label="Prepare encrypted backup"
                disabled={busy}
                onPress={() =>
                  void withTransfer(async () => {
                    if (!session) return;
                    await checkDraft();
                    const next = await prepareBackup(session);
                    if (actor.current === next.owner) setPacket(next);
                  })
                }
              />
              {current && (
                <>
                  <Label>
                    {current.count} saved{" "}
                    {current.count === 1 ? "activity" : "activities"}
                  </Label>
                  <Label selectable accessibilityLabel="Recovery code">
                    {current.recoveryKey.match(/.{1,8}/g)?.join(" ")}
                  </Label>
                  <Button
                    label="Save encrypted file"
                    disabled={busy}
                    onPress={() =>
                      void withTransfer(async () => {
                        if (await saveBackupFile(current.file))
                          report(
                            "Backup file saved. Keep the recovery code separately, then verify the file below.",
                          );
                      })
                    }
                  />
                  <Button
                    secondary
                    label="Clear backup from screen"
                    disabled={busy}
                    onPress={() => setPacket(undefined)}
                  />
                </>
              )}
            </Surface>
            <Surface>
              <Label>Verify or restore a backup for this account</Label>
              {Platform.OS === "android" && (
                <Label style={{ color: c.secondary }}>
                  Choose a local folder containing one FunRun backup.
                </Label>
              )}
              <Field
                placeholder="Recovery code"
                accessibilityLabel="Backup recovery code"
                value={code}
                onChangeText={(value) => setInput({ owner, code: value })}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                textContentType="none"
                importantForAutofill="no"
                maxLength={90}
              />
              <Button
                secondary
                label="Verify backup file"
                disabled={busy || !code.trim()}
                onPress={() => openBackup(false)}
              />
              <Button
                label="Restore saved activities"
                disabled={busy || !code.trim()}
                onPress={() => openBackup(true)}
              />
              <Label style={{ color: c.secondary }}>
                Restore keeps existing records. Imported activities count toward
                personal statistics, with competitive participation excluded.
              </Label>
            </Surface>
            {feedback?.owner === owner && !!feedback?.message && (
              <Label accessibilityLiveRegion="polite">{feedback.message}</Label>
            )}
          </>
        )}
      </Page>
    </SafeAreaView>
  );
}
