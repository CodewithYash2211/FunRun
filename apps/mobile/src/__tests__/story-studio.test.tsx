import { newStoryOptions, storyTemplates } from "../running/story-layout";

test("exact-route consent and private stickers reset on every story", () => {
  const draft = newStoryOptions();
  draft.show.route = true;
  draft.show.territory = true;
  draft.photo = "fixture-photo";
  const next = newStoryOptions();
  expect(next.show).toMatchObject({
    route: false,
    territory: false,
    achievement: false,
  });
  expect(next.photo).toBeUndefined();
});

test("the visual review contains only the three selected styles", () => {
  expect(storyTemplates).toEqual([
    "Morning Diary",
    "Run Club",
    "Clean Overlay",
  ]);
});
