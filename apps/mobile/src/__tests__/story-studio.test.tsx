import {
  availableStoryTemplates,
  newStoryOptions,
} from "../running/story-layout";
import type { GameplayReceipt } from "@funrun/shared";

test("exact-route consent and private stickers reset on every story", () => {
  const draft = newStoryOptions();
  draft.show.route = true;
  draft.show.territory = true;
  expect(newStoryOptions().show).toMatchObject({
    route: false,
    territory: false,
    achievement: false,
  });
});

test("territory and milestone designs require verified results", () => {
  const badge = {
    id: "run",
    name: "First Run",
    detail: "First measured run",
    progress: 0.5,
  };
  expect(
    availableStoryTemplates({ status: "defended", eligibleM: 250 }, badge),
  ).toEqual(availableStoryTemplates());
  const claim: GameplayReceipt = {
    status: "claimed",
    territory: {
      id: "fixture",
      name: "Fixture",
      ownerName: "Fixture",
      mine: true,
      areaM2: 10,
      basisM: 10,
      targetM: 10,
      captureKind: "area",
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
    },
  };
  expect(
    availableStoryTemplates(claim, { ...badge, date: 1, progress: 1 }),
  ).toEqual(expect.arrayContaining(["Ground Claimed", "Milestone"]));
  expect(availableStoryTemplates()).toHaveLength(4);
});
