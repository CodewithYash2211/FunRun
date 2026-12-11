export type TerritoryGeometry =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] };

export type TerritoryBounds = [
  west: number,
  south: number,
  east: number,
  north: number,
];
export type CaptureKind = "trail" | "area" | "mixed";
export type ChallengeKind = "attack" | "defense";
export type EvidenceStatus =
  "valid" | "insufficient" | "suspicious" | "invalid";
export interface GameTerritory {
  id: string;
  name: string;
  ownerName: string;
  mine: boolean;
  areaM2: number;
  basisM: number;
  targetM: number;
  captureKind: CaptureKind;
  state: "owned" | "attempt" | "contested";
  deadline: string | null;
  defenseM: number | null;
  myAttempt: boolean;
  lastEligibleM: number | null;
  geometry?: TerritoryGeometry;
}

export interface ChallengeTicket {
  id: string;
  kind: ChallengeKind;
  name: string;
  targetM: number;
  deadline: string;
  geometry: TerritoryGeometry;
}

export type GameplayReceipt =
  | {
      status: "claimed";
      territory: GameTerritory;
      claimOutcome?: "captured" | "expanded";
      rivalAreaExcluded?: boolean;
    }
  | {
      status: "no_area";
      reason: string;
      claimOutcome?: "no_area" | "revisited" | "rival";
    }
  | {
      status: "rejected";
      reason: string;
      evidenceStatus?: Exclude<EvidenceStatus, "valid">;
    }
  | { status: "short"; eligibleM: number; reason: string }
  | { status: "contested"; eligibleM: number; deadline: string }
  | { status: "defended"; eligibleM: number };

export interface GameHome {
  territories: GameTerritory[];
  challenges: GameTerritory[];
  events: {
    id: number;
    kind:
      "claimed" | "challenge_set" | "contested" | "defended" | "transferred";
    name: string;
    at: string;
    incoming: boolean;
  }[];
  leaderboard: {
    avatarAthlete?: string | null;
    rank: number;
    name: string;
    count: number;
    areaM2: number;
    mine: boolean;
  }[];
  stats: { count: number; areaM2: number; attacks: number; defenses: number };
}

export interface RecordingWindow {
  start: number;
  end: number;
  fixes: [
    timestamp: number,
    latitude: number,
    longitude: number,
    accuracy: number | null,
    mocked: boolean,
  ][];
}
