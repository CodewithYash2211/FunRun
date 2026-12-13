import React from "react";
import { act, render } from "@testing-library/react-native";
import type {
  GameTerritory,
  GameplayReceipt,
  TerritoryGeometry,
} from "@funrun/shared";
import {
  addSamples,
  finish,
  meters,
  started,
  type Sample,
} from "../running/model";
import { submission, syncActivity } from "../conquest/submission";
import { ConquestProvider, useConquest } from "../conquest/context";
import {
  formatArea,
  insidePreview,
  territoryColors,
  territoryOutline,
} from "../conquest/geometry";
import { territoryPalette } from "../theme";

let mockActor: string | undefined;
jest.mock("../auth", () => ({
  useAuth: () => ({
    session: mockActor
      ? { user: { id: mockActor }, access_token: mockActor }
      : null,
  }),
}));
jest.mock("../session", () => ({ useSession: () => ({ demo: false }) }));
jest.mock("../running/storage", () => ({
  draft: async () => null,
  history: async () => [],
}));
jest.mock("../deletion", () => ({ wasDeletedOnDevice: () => false }));
jest.mock("../conquest/api", () => ({
  territoryApi: { home: async () => undefined },
}));

const point = (longitude: number, timestamp: number, accuracy = 4): Sample => ({
  latitude: 19,
  longitude,
  timestamp,
  accuracy,
  altitude: null,
  altitudeAccuracy: null,
  speed: null,
});
const start = 1_800_000_000_000;
const fixes = [
  point(73, start),
  point(73.0001, start + 4000, 60),
  point(73.0002, start + 8000),
];

test("attack and defense outlines preserve the viewer's ownership fill", () => {
  expect(territoryColors({ mine: true, state: "contested" })).toEqual({
    color: territoryPalette.owned,
    outline: territoryPalette.defense,
  });
  expect(territoryColors({ mine: false, state: "contested" })).toEqual({
    color: territoryPalette.rival,
    outline: territoryPalette.defense,
  });
  expect(territoryColors({ mine: false, state: "attempt" })).toEqual({
    color: territoryPalette.rival,
    outline: territoryPalette.attack,
  });
});

test("switching accounts clears the previous ownership view for the same territory", async () => {
  const item: GameTerritory = {
    id: "parcel",
    name: "Track",
    ownerName: "Athlete A",
    mine: true,
    areaM2: 100,
    basisM: 25,
    targetM: 25,
    captureKind: "trail",
    state: "owned",
    deadline: null,
    defenseM: null,
    myAttempt: false,
    lastEligibleM: null,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
      ],
    },
  };
  let current!: ReturnType<typeof useConquest>;
  function Probe() {
    current = useConquest();
    return null;
  }
  const app = (
    <ConquestProvider>
      <Probe />
    </ConquestProvider>
  );
  mockActor = "athlete-a";
  const view = render(app);
  await act(async () => current.rememberTerritories([item]));
  expect(current.visibleTerritories?.parcel.mine).toBe(true);

  mockActor = "athlete-b";
  await act(async () =>
    view.rerender(
      <ConquestProvider>
        <Probe />
      </ConquestProvider>,
    ),
  );
  expect(current.actor).toBe("athlete-b");
  expect(current.visibleTerritories).toBeUndefined();
  await act(async () =>
    current.rememberTerritories([{ ...item, mine: false }]),
  );
  expect(current.visibleTerritories?.parcel.mine).toBe(false);
  mockActor = undefined;
});

function completed() {
  const a = {
    ...started("Walk", start, false),
    gameplay: { actor: "runner-a" },
  };
  return finish(addSamples(a, fixes), start + 9000);
}

test("transmits recorded evidence including weak fixes, with no client distance or area", () => {
  const body = submission(completed());
  expect(Object.keys(body).sort()).toEqual([
    "p_activity_id",
    "p_challenge",
    "p_evidence",
    "p_kind",
  ]);
  expect(body.p_evidence[0].fixes[1]).toEqual([
    start + 4000,
    19,
    73.0001,
    60,
    false,
  ]);
});

test("offline retry preserves the same activity id and never posts a cached result or another profile's activity", async () => {
  const a = completed();
  const expected: GameplayReceipt = {
    status: "no_area",
    reason: "Already owned",
  };
  let receipt: GameplayReceipt | undefined;
  const load = async () => receipt;
  const persist = async (result: GameplayReceipt) => {
    receipt = result;
  };
  const send = jest
    .fn()
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce(expected);
  await expect(
    syncActivity(a, "runner-a", load, send, persist),
  ).rejects.toThrow("offline");
  expect(receipt).toBeUndefined();
  await expect(
    syncActivity(a, "runner-b", load, send, persist),
  ).resolves.toBeUndefined();
  await expect(
    syncActivity(a, "runner-a", load, send, persist),
  ).resolves.toEqual(expected);
  await expect(
    syncActivity(a, "runner-a", load, send, persist),
  ).resolves.toEqual(expected);
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
});

test("inside preview excludes holes, outside distance and disconnected pause endpoints", () => {
  const territory: TerritoryGeometry = {
    type: "Polygon",
    coordinates: [
      [
        [73.001, 18.999],
        [73.005, 18.999],
        [73.005, 19.001],
        [73.001, 19.001],
        [73.001, 18.999],
      ],
      [
        [73.003, 18.9995],
        [73.004, 18.9995],
        [73.004, 19.0005],
        [73.003, 19.0005],
        [73.003, 18.9995],
      ],
    ],
  };
  const a = point(73, start),
    b = point(73.006, start + 4000);
  expect(insidePreview([[a, b]], territory)).toBeCloseTo(meters(a, b) / 2, 4);
  expect(insidePreview([[a], [b]], territory)).toBe(0);
});
test("formats canonical area without changing measurement thresholds", () => {
  expect(formatArea(7211, "km", "en-US")).toBe("7,211 m²");
  expect(formatArea(10000, "km", "en-US")).toBe("1.00 ha");
  expect(formatArea(1250000, "km", "en-US")).toBe("1.25 km²");
  expect(formatArea(4046.8564224, "mi", "en-US")).toBe("1.00 ac");
  expect(formatArea(NaN)).toBe("Area unavailable");
});

test("only renders supplied territory boundaries", () => {
  expect(territoryOutline()).toBeUndefined();
  const actual = territoryOutline({
    type: "Polygon",
    coordinates: [
      [
        [0, 0],
        [2, 0],
        [2, 1],
        [0, 0],
      ],
    ],
  });
  expect(actual?.center).toEqual([1, 0.5]);
  expect(actual?.path).toMatch(/^M.*Z$/);
});
