import { drawableRouteLines, type Sample } from "./model";

export const storyTemplates = [
  "Morning Diary",
  "Run Club",
  "Clean Overlay",
  "After Hours",
  "The Editorial",
] as const;
export type StoryTemplate = (typeof storyTemplates)[number];
export type StoryStat =
  | "distance"
  | "moving"
  | "pace"
  | "elevation"
  | "date"
  | "route"
  | "territory"
  | "achievement";
export interface StoryOptions {
  caption: string;
  photo?: string;
  photoAnchor: "Left" | "Top" | "Center" | "Right" | "Bottom";
  photoCrop?: "Horizontal" | "Vertical";
  filter: "Natural" | "Warm" | "Monochrome";
  placement: "Default" | "Higher" | "Lower";
  ink: "Auto" | "White" | "Black";
  overlaySize: "Compact" | "Regular" | "Large";
  transparent: boolean;
  show: Record<StoryStat, boolean>;
}

export const newStoryOptions = (): StoryOptions => ({
  caption: "",
  photoAnchor: "Center",
  filter: "Natural",
  placement: "Default",
  ink: "Auto",
  overlaySize: "Regular",
  transparent: false,
  show: {
    distance: true,
    moving: true,
    pace: true,
    elevation: false,
    date: true,
    route: false,
    territory: false,
    achievement: false,
  },
});

export function storyBackground(
  template: StoryTemplate,
  transparent: boolean,
  supportsAlpha: boolean,
): "photo" | "paper" | "transparent" {
  if (template === "The Editorial") return "paper";
  if (template === "Clean Overlay" && supportsAlpha && transparent)
    return "transparent";
  return "photo";
}

export function storyRoutePaths(
  lines: Sample[][],
  consent: boolean,
  box: { x: number; y: number; width: number; height: number },
) {
  if (!consent) return [];
  const pieces = drawableRouteLines(lines);
  const origin = pieces[0]?.[0];
  if (!origin) return [];
  const cosine = Math.cos((origin.latitude * Math.PI) / 180);
  const shapes = pieces.map((part) =>
    part.map((p) => [p.longitude * cosine, -p.latitude]),
  );
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const part of shapes)
    for (const [x, y] of part) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  const ratio = Math.min(
    box.width / Math.max(right - left, 0.000001),
    box.height / Math.max(bottom - top, 0.000001),
  );
  return shapes.map((part) =>
    part
      .map(
        ([x, y]) =>
          `${(box.x + box.width / 2 + (x - (right + left) / 2) * ratio).toFixed(2)},${(box.y + box.height / 2 + (y - (bottom + top) / 2) * ratio).toFixed(2)}`,
      )
      .join(" "),
  );
}
