import { z } from "zod";

export { default as brand } from "../brand.json" with { type: "json" };
export const defaultRules = Object.freeze({
  claimDistanceM: 5000,
  attackDistanceM: 10000,
  defenseDistanceM: 5000,
  defenseWindowHours: 24,
  decayEnabled: false,
});
export const healthSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("funrun-api"),
  version: z.literal("v1"),
});
export type HealthResponse = z.infer<typeof healthSchema>;
export type ValidationStatus =
  "queued" | "processing" | "accepted" | "pending_review" | "rejected";
export type TerritoryStatus =
  "neutral" | "owned" | "rival" | "shielded" | "unavailable";
export interface Territory {
  id: string;
  name: string;
  status: TerritoryStatus;
  challengeDistanceM: number;
}
/** Only an authenticated server event may authorize production capture feedback. */
export interface OwnershipConfirmed {
  eventId: string;
  territoryId: string;
  version: number;
  activityId: string;
  confirmedAt: string;
}

export type {
  CaptureKind,
  ChallengeKind,
  ChallengeTicket,
  EvidenceStatus,
  GameHome,
  GameplayReceipt,
  GameTerritory,
  RecordingWindow,
  TerritoryBounds,
  TerritoryGeometry,
} from "./conquest.js";
