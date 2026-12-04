import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { bytesToUtf8, hexToBytes, utf8ToBytes } from "@noble/ciphers/utils.js";
import { fromByteArray, toByteArray } from "base64-js";
import { z } from "zod";
import { activityOwner, activityMilestones } from "../fitness/model";
import type { Activity } from "../running/model";

export const backupPrefix = "FunRun-activity-backup-v1";
export const maxBackupBytes = 24 * 1024 * 1024;
const maxPlaintextBytes = Math.floor((maxBackupBytes - 512) * 0.75);
const version = 1;
const date = z.number().min(0).max(8.64e15);
const notice = z.enum([
  "requests",
  "accepted",
  "attacks",
  "reminders",
  "results",
  "achievements",
]);
const fitnessBadges = new Set(activityMilestones([]).map(({ id }) => id));
const sample = z.strictObject({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timestamp: date,
  accuracy: z.number().nonnegative().nullable(),
  altitude: z.number().nullable(),
  altitudeAccuracy: z.number().nullable(),
  speed: z.number().nullable(),
  mocked: z.boolean().optional(),
});
const segment = z
  .strictObject({
    start: date,
    end: date.optional(),
    points: z.array(sample).max(100000),
    gaps: z.array(date).max(100000).optional(),
  })
  .refine((s) => {
    if (s.end !== undefined && s.end < s.start) return false;
    if (
      s.points.some(
        (p, i) =>
          p.timestamp < s.start ||
          p.timestamp > (s.end ?? Infinity) ||
          (i > 0 && p.timestamp <= s.points[i - 1].timestamp),
      )
    )
      return false;
    if (!s.gaps?.length) return true;
    const times = new Set(s.points.map((p) => p.timestamp));
    return s.gaps.every((gap) => times.has(gap));
  });
const saved = z
  .strictObject({
    id: z.string().regex(/^[0-9]{10,16}$/),
    mode: z.enum(["Run", "Walk"]),
    goal: z
      .strictObject({
        unit: z.enum(["km", "min"]),
        value: z.number().positive(),
      })
      .optional(),
    started: date,
    ended: date.optional(),
    name: z.string().max(240).optional(),
    segments: z.array(segment).min(1).max(4096),
  })
  .refine((a) => {
    if (a.ended !== undefined && a.ended < a.started) return false;
    let previous = a.started;
    for (const s of a.segments) {
      if (s.start < previous) return false;
      previous = s.end ?? s.points.at(-1)?.timestamp ?? s.start;
      if (previous > (a.ended ?? Infinity)) return false;
    }
    return true;
  });
const metadata = z.strictObject({
  disabledNotices: z.array(notice).max(6).optional(),
  personalBadgeDates: z
    .record(
      z.string().refine((id) => fitnessBadges.has(id)),
      date,
    )
    .optional(),
});
const payload = z
  .strictObject({
    version: z.literal(version),
    owner: z.uuid(),
    activities: z.array(saved).max(20000),
    metadata,
  })
  .refine(
    (p) => new Set(p.activities.map((a) => a.id)).size === p.activities.length,
  );
const envelope = z.strictObject({
  format: z.literal(backupPrefix),
  nonce: z.string().regex(/^[0-9a-f]{48}$/),
  ciphertext: z.string().min(24).max(maxBackupBytes),
});
export type BackupMetadata = z.infer<typeof metadata>;

function associatedData(owner: string) {
  return utf8ToBytes(`${backupPrefix}\n${owner}`);
}

export function encodeBackup(
  owner: string,
  activities: Activity[],
  preferences: BackupMetadata,
  recoveryKey: string,
  nonce: string,
) {
  const scope = activities.filter(
    (a) => a.status === "saved" && activityOwner(a) === owner,
  );
  const data = payload.safeParse({
    version,
    owner,
    activities: scope.map(
      ({ id, name, mode, goal, started, ended, segments }) => ({
        id,
        name,
        mode,
        goal,
        started,
        ended,
        segments: segments.map(({ start, end, gaps, points }) => ({
          start,
          end,
          gaps,
          points: points.map(
            ({
              latitude,
              longitude,
              timestamp,
              accuracy,
              altitude,
              altitudeAccuracy,
              speed,
              mocked,
            }) => ({
              latitude,
              longitude,
              timestamp,
              accuracy: accuracy ?? null,
              altitude: altitude ?? null,
              altitudeAccuracy: altitudeAccuracy ?? null,
              speed: speed ?? null,
              mocked,
            }),
          ),
        })),
      }),
    ),
    metadata: preferences,
  });
  if (!data.success)
    throw Error(
      "A saved activity has an unsupported format. No backup was written.",
    );
  const bytes = utf8ToBytes(JSON.stringify(data.data));
  if (bytes.length > maxPlaintextBytes)
    throw Error(
      "This history is too large for one backup. No backup was written.",
    );
  const key = hexToBytes(recoveryKey);
  try {
    const ciphertext = xchacha20poly1305(
      key,
      hexToBytes(nonce),
      associatedData(owner),
    ).encrypt(bytes);
    return {
      count: scope.length,
      file: JSON.stringify({
        format: backupPrefix,
        nonce,
        ciphertext: fromByteArray(ciphertext),
      }),
    };
  } finally {
    bytes.fill(0);
    key.fill(0);
  }
}

export function decodeBackup(file: string, code: string, owner: string) {
  if (file.length > maxBackupBytes)
    throw Error("The backup is too large to restore.");
  const recoveryKey = code.replace(/\s|-/g, "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(recoveryKey))
    throw Error("Enter the 64-character recovery code.");
  const key = hexToBytes(recoveryKey);
  let bytes: Uint8Array | undefined;
  try {
    const parsed = envelope.parse(JSON.parse(file));
    const canonical = toByteArray(parsed.ciphertext);
    if (fromByteArray(canonical) !== parsed.ciphertext) throw Error();
    bytes = xchacha20poly1305(
      key,
      hexToBytes(parsed.nonce),
      associatedData(owner),
    ).decrypt(canonical);
    const data = payload.parse(JSON.parse(bytesToUtf8(bytes)));
    if (data.owner !== owner) throw Error();
    return {
      metadata: data.metadata,
      activities: data.activities.map((a): Activity => ({
        ...a,
        owner,
        status: "saved",
        sync: "local",
        background: false,
        restored: true,
      })),
    };
  } catch {
    throw Error(
      "Could not verify this backup for the signed-in account. Check the file and recovery code.",
    );
  } finally {
    bytes?.fill(0);
    key.fill(0);
  }
}

export function allowlistedMetadata(
  inbox: string | null,
  dates: string | null,
): BackupMetadata {
  const read = (value: string | null): unknown => {
    try {
      return value ? JSON.parse(value) : undefined;
    } catch {
      return undefined;
    }
  };
  const notices = z
    .object({ disabled: z.array(notice).max(6) })
    .safeParse(read(inbox));
  const rawDates = z.record(z.string(), date).safeParse(read(dates));
  return {
    disabledNotices: notices.success ? notices.data.disabled : undefined,
    personalBadgeDates: rawDates.success
      ? Object.fromEntries(
          Object.entries(rawDates.data).filter(([id]) => fitnessBadges.has(id)),
        )
      : undefined,
  };
}
