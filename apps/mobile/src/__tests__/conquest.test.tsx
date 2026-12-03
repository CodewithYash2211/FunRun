import type { GameplayReceipt, TerritoryGeometry } from "@funrun/shared";
import {
  addSamples,
  finish,
  meters,
  started,
  type Sample,
} from "../running/model";
import { submission, syncActivity } from "../conquest/submission";
import { insidePreview } from "../conquest/geometry";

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
import { formatArea, territoryOutline } from "../conquest/geometry";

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
