import Storage from "@react-native-async-storage/async-storage";
import { uuid } from "expo-modules-core";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../auth";
import { wasDeletedOnDevice } from "../deletion";
import { history, insertRestored } from "../running/storage";
import { allowlistedMetadata, decodeBackup, encodeBackup } from "./format";

const inboxKey = (owner: string) => `funrun.inbox.v1.${owner}`;
const milestonesKey = (owner: string) => `funrun.achievements.v1.${owner}`;

async function verifiedOwner(session: Session) {
  if (!supabase) throw Error("Sign in online to use activity backups.");
  const { data, error } = await supabase.auth.getUser(session.access_token);
  const owner = session.user.id;
  if (error || data.user?.id !== owner)
    throw Error(
      "Could not verify your signed-in account. Sign in again and retry.",
    );
  const active = await supabase.auth.getSession();
  if (active.data.session?.user.id !== owner || wasDeletedOnDevice(owner))
    throw Error("The signed-in account changed. Try again.");
  return owner;
}

function randomHex() {
  // SDK 55's existing native CoreModule delegates UUID v4 to the OS-backed generator.
  return (uuid.v4() + uuid.v4()).replace(/-/g, "");
}

export async function prepareBackup(session: Session) {
  const owner = await verifiedOwner(session);
  const [activities, inbox, dates] = await Promise.all([
    history(),
    Storage.getItem(inboxKey(owner)),
    Storage.getItem(milestonesKey(owner)),
  ]);
  const recoveryKey = randomHex();
  const backup = encodeBackup(
    owner,
    activities,
    allowlistedMetadata(inbox, dates),
    recoveryKey,
    randomHex().slice(0, 48),
  );
  if (wasDeletedOnDevice(owner))
    throw Error("This account was removed from the device.");
  return { owner, recoveryKey, ...backup };
}

async function verifiedBackup(file: string, code: string, session: Session) {
  const owner = await verifiedOwner(session);
  return { owner, ...decodeBackup(file, code, owner) };
}

export async function verifyBackup(
  file: string,
  code: string,
  session: Session,
) {
  return (await verifiedBackup(file, code, session)).activities.length;
}

export async function restoreBackup(
  file: string,
  code: string,
  session: Session,
) {
  const { owner, activities, metadata } = await verifiedBackup(
    file,
    code,
    session,
  );
  if (wasDeletedOnDevice(owner))
    throw Error("This account was removed from the device.");
  const inserted = await insertRestored(activities);
  try {
    const inbox = inboxKey(owner);
    const milestones = milestonesKey(owner);
    const [[, existingInbox], [, existingDates]] = await Storage.multiGet([
      inbox,
      milestones,
    ]);
    const accepted = allowlistedMetadata(existingInbox, existingDates);
    const dates = {
      ...(metadata.personalBadgeDates ?? {}),
      ...(accepted.personalBadgeDates ?? {}),
    };
    const updates: [string, string][] = [];
    if (existingInbox === null && metadata.disabledNotices !== undefined)
      updates.push([
        inbox,
        JSON.stringify({ read: [], disabled: metadata.disabledNotices }),
      ]);
    if (metadata.personalBadgeDates && Object.keys(dates).length)
      updates.push([milestones, JSON.stringify(dates)]);
    if (updates.length && !wasDeletedOnDevice(owner))
      await Storage.multiSet(updates);
    return {
      inserted,
      skipped: activities.length - inserted,
      metadataSaved: true,
    };
  } catch {
    return {
      inserted,
      skipped: activities.length - inserted,
      metadataSaved: false,
    };
  }
}
