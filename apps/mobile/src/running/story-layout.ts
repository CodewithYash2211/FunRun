import type { GameplayReceipt } from "@funrun/shared";
import type { Achievement } from "../fitness/achievements";
import { drawableRouteLines, type Sample } from "./model";

export const storyTemplates = [
  "Street Running",
  "Morning Miles",
  "Editorial",
  "The Route",
] as const;
export type StoryTemplate =
  (typeof storyTemplates)[number] | "Ground Claimed" | "Milestone";
export type StoryStat =
  | "distance"
  | "moving"
  | "pace"
  | "elevation"
  | "date"
  | "route"
  | "territory"
  | "achievement";
export type StoryPhoto = string | undefined;
export interface StoryOptions {
  caption: string;
  photo?: StoryPhoto;
  photoAnchor: "Top" | "Center" | "Bottom";
  photoSize: "Fit" | "Fill";
  filter: "Original" | "Warm" | "Cool";
  type: "Template" | "Athletic" | "Editorial";
  placement: "Original" | "Higher" | "Lower";
  size: "Full" | "Compact";
  alignment: "Template" | "Left" | "Center";
  ink: "Template" | "White" | "Navy";
  routePlacement: "Center" | "Lower";
  routeSize: "Full" | "Compact";
  show: Record<StoryStat, boolean>;
}

export const newStoryOptions = (): StoryOptions => ({
  caption: "",
  photoAnchor: "Center",
  photoSize: "Fill",
  filter: "Original",
  type: "Template",
  placement: "Original",
  size: "Full",
  alignment: "Template",
  ink: "Template",
  routePlacement: "Center",
  routeSize: "Full",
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

export function availableStoryTemplates(
  receipt?: GameplayReceipt,
  badge?: Achievement,
): readonly StoryTemplate[] {
  return [
    ...storyTemplates,
    ...(receipt?.status === "claimed" &&
    receipt.territory.geometry &&
    receipt.territory.areaM2 > 0
      ? ["Ground Claimed" as const]
      : []),
    ...(badge?.date !== undefined ? ["Milestone" as const] : []),
  ];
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
