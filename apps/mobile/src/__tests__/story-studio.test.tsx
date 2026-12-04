import {
  newStoryOptions,
  storyBackground,
  storyTemplates,
} from "../running/story-layout";

test("exact-route consent and private stickers reset on every story", () => {
  const draft = newStoryOptions();
  draft.show.route = true;
  draft.show.territory = true;
  draft.transparent = true;
  draft.photo = "fixture-photo";
  const next = newStoryOptions();
  expect(next.show).toMatchObject({
    route: false,
    territory: false,
    achievement: false,
  });
  expect(next.photo).toBeUndefined();
  expect(next.transparent).toBe(false);
});

test("the visual review contains all five approved styles", () => {
  expect(storyTemplates).toEqual([
    "Morning Diary",
    "Run Club",
    "Clean Overlay",
    "After Hours",
    "The Editorial",
  ]);
});

test("only Clean Overlay can drop its photo for a transparent export on a supported runtime", () => {
  expect(storyBackground("Clean Overlay", true, true)).toBe("transparent");
  expect(storyBackground("Clean Overlay", false, true)).toBe("photo");
  expect(storyBackground("Clean Overlay", true, false)).toBe("photo");
  expect(storyBackground("Run Club", true, true)).toBe("photo");
  expect(storyBackground("The Editorial", false, false)).toBe("paper");
});
