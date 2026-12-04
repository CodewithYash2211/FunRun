import type {
  ChallengeTicket,
  GameplayReceipt,
  RecordingWindow,
} from "@funrun/shared";
import type { Activity } from "../running/model";

export interface Participation {
  actor: string;
  challenge?: ChallengeTicket;
}

export function submission(activity: Activity) {
  const challenge = activity.gameplay?.challenge;
  const evidence: RecordingWindow[] = activity.segments.map((segment) => ({
    start: Math.trunc(segment.start),
    end: Math.trunc(segment.end ?? segment.start),
    fixes: (segment.rawSamples ?? []).map((fix) => [
      Math.trunc(fix.timestamp),
      fix.latitude,
      fix.longitude,
      Number.isFinite(fix.accuracy) ? fix.accuracy : null,
      fix.mocked === true,
    ]),
  }));
  return {
    p_activity_id: activity.id,
    p_kind: challenge?.kind ?? "claim",
    p_challenge: challenge?.id ?? null,
    p_evidence: evidence,
  };
}

export async function syncActivity(
  activity: Activity,
  actor: string,
  load: () => Promise<GameplayReceipt | undefined>,
  send: (data: ReturnType<typeof submission>) => Promise<GameplayReceipt>,
  persist: (receipt: GameplayReceipt) => Promise<void>,
) {
  if (
    activity.restored ||
    activity.gameplay?.actor !== actor ||
    (activity.status !== "finishing" && activity.status !== "saved")
  )
    return undefined;
  const known = await load();
  if (known) return known;
  const receipt = await send(submission(activity));
  await persist(receipt);
  return receipt;
}
