import React, { forwardRef } from "react";
import { View } from "react-native";
import Svg, {
  Circle,
  G,
  Image,
  Line,
  Path,
  Polyline,
  Rect,
  Text as SvgText,
} from "react-native-svg";
import type { GameplayReceipt } from "@funrun/shared";
import { formatArea, territoryOutline } from "../conquest/geometry";
import type { Achievement } from "../fitness/achievements";
import { metersPerUnit, paceLabel, type Units } from "../fitness/model";
import { wordmarkLimePath, wordmarkWhitePath } from "../splash-art";
import { clock, type Mode, type statistics } from "./model";
import {
  storyRoutePaths,
  type StoryOptions,
  type StoryTemplate,
} from "./story-layout";

type Box = { x: number; y: number; width: number; height: number };
type Direction = {
  paper: string;
  text: string;
  muted: string;
  accent: string;
  font: string;
  x: number;
  center?: boolean;
  metric: number;
  metricSize: number;
  minor: number;
  route: Box;
  photo?: Box;
};
const directions: Record<StoryTemplate, Direction> = {
  "Street Running": {
    paper: "#101721",
    text: "#F7F4E9",
    muted: "#C5C8CB",
    accent: "#CBF269",
    font: "sans-serif",
    x: 29,
    metric: 285,
    metricSize: 74,
    minor: 512,
    route: { x: 32, y: 348, width: 290, height: 121 },
    photo: { x: 0, y: 0, width: 360, height: 185 },
  },
  "Morning Miles": {
    paper: "#F2E5D6",
    text: "#402D23",
    muted: "#6C5142",
    accent: "#97513A",
    font: "serif",
    x: 180,
    center: true,
    metric: 388,
    metricSize: 70,
    minor: 531,
    route: { x: 102, y: 443, width: 156, height: 48 },
    photo: { x: 38, y: 69, width: 284, height: 226 },
  },
  Editorial: {
    paper: "#EAEBE4",
    text: "#1B221E",
    muted: "#474F48",
    accent: "#526144",
    font: "sans-serif",
    x: 27,
    metric: 183,
    metricSize: 72,
    minor: 511,
    route: { x: 81, y: 332, width: 230, height: 142 },
    photo: { x: 75, y: 265, width: 255, height: 208 },
  },
  "The Route": {
    paper: "#172B32",
    text: "#E9FAEF",
    muted: "#BCD4C4",
    accent: "#94EBBE",
    font: "monospace",
    x: 180,
    center: true,
    metric: 486,
    metricSize: 52,
    minor: 540,
    route: { x: 54, y: 169, width: 252, height: 230 },
  },
  "Ground Claimed": {
    paper: "#18261D",
    text: "#F0F5DC",
    muted: "#CCD7C2",
    accent: "#D5EF7C",
    font: "sans-serif",
    x: 30,
    metric: 451,
    metricSize: 54,
    minor: 514,
    route: { x: 225, y: 289, width: 87, height: 82 },
  },
  Milestone: {
    paper: "#232039",
    text: "#F4EAF8",
    muted: "#E1D1E3",
    accent: "#E0BDF7",
    font: "serif",
    x: 180,
    center: true,
    metric: 435,
    metricSize: 57,
    minor: 530,
    route: { x: 239, y: 361, width: 79, height: 61 },
  },
};

interface CanvasProps {
  template: StoryTemplate;
  options: StoryOptions;
  mode: Mode;
  started: number;
  result: ReturnType<typeof statistics>;
  units: Units;
  receipt?: GameplayReceipt;
  badge?: Achievement;
}

export const StoryCanvas = forwardRef<View, CanvasProps>(function StoryCanvas(
  { template, options, mode, started, result, units, receipt, badge },
  ref,
) {
  const d = directions[template];
  const { show } = options;
  const align =
    options.alignment === "Template"
      ? d.center
      : options.alignment === "Center";
  const x = align ? 180 : 30;
  const ink =
    options.ink === "White"
      ? "#FFFFFF"
      : options.ink === "Navy"
        ? "#142238"
        : d.text;
  const font =
    options.type === "Editorial"
      ? "serif"
      : options.type === "Athletic"
        ? "monospace"
        : d.font;
  const shift =
    options.placement === "Higher"
      ? -20
      : options.placement === "Lower"
        ? 20
        : 0;
  const format = new Date(started).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const distance = (result.distance / metersPerUnit(units)).toFixed(2);
  const claim = receipt?.status === "claimed" ? receipt.territory : undefined;
  const outline =
    template === "Ground Claimed"
      ? territoryOutline(claim?.geometry)
      : undefined;
  const routeWidth =
    d.route.width * (options.routeSize === "Compact" ? 0.72 : 1);
  const route = storyRoutePaths(result.lines, show.route, {
    ...d.route,
    width: routeWidth,
    x: d.route.x + (d.route.width - routeWidth) / 2,
    y: d.route.y + (options.routePlacement === "Lower" ? 24 : 0),
  });
  const stats = [
    show.moving && `${clock(result.moving)} moving`,
    show.pace && result.pace !== null && `${paceLabel(result.pace, units)} avg`,
    show.elevation &&
      result.gain !== null &&
      `+${Math.round(result.gain)} m gain`,
  ].filter(Boolean) as string[];
  const detail = [
    show.date && format,
    show.territory && claim && formatArea(claim.areaM2, units),
    show.achievement && badge?.date !== undefined && badge.name,
  ].filter(Boolean) as string[];
  const caption = options.caption.trim().replace(/\s+/g, " ").slice(0, 50);
  const center = align ? "middle" : "start";
  const photo = d.photo && options.photo;
  const accentMark = (
    <G translate="28,592" scale={0.064}>
      <Path d={wordmarkWhitePath} fill={d.text} fillRule="evenodd" />
      <Path d={wordmarkLimePath} fill={d.accent} fillRule="evenodd" />
    </G>
  );
  return (
    <View
      ref={ref}
      collapsable={false}
      accessibilityLabel={`${template} story canvas`}
      style={{
        aspectRatio: 9 / 16,
        width: "100%",
        backgroundColor: d.paper,
        overflow: "hidden",
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 640"
        preserveAspectRatio="xMidYMid meet"
      >
        <Rect width={360} height={640} fill={d.paper} />
        {template === "Street Running" && (
          <>
            <Path
              d="M-20 106 360 10v82L-20 196z M0 137 360 42v2L0 140z M0 161 360 66v2L0 163z"
              fill="#27303B"
            />
            <Path
              d="M26 328h300M26 480h300"
              fill="none"
              stroke="#425047"
              strokeWidth={1}
            />
            <Path d="M28 331h62l-9 5H28z" fill={d.accent} />
            {route.length === 0 && (
              <Path
                d="M27 454 195 350m-132 113 167-102m-126 102 167-102m-126 102 167-102m-126 102 144-88"
                stroke="#3C4950"
                strokeWidth={1.5}
                fill="none"
              />
            )}
          </>
        )}
        {template === "Morning Miles" && (
          <>
            <Rect
              x={36}
              y={67}
              width={288}
              height={230}
              fill="none"
              stroke={d.muted}
              strokeWidth={1}
            />
            {!photo && (
              <>
                <Rect x={38} y={69} width={284} height={226} fill="#D7AE96" />
                <Circle cx={180} cy={174} r={58} fill="#F3D6AF" />
                <Path
                  d="M38 229h284M38 240h284M38 256h284M38 274h284"
                  stroke="#AC7458"
                  strokeWidth={1}
                />
              </>
            )}
            <Line x1={143} x2={217} y1={484} y2={484} stroke={d.accent} />
          </>
        )}
        {template === "Editorial" && (
          <>
            <Path
              d="M27 73h306M27 238h306M27 267v205h34M75 265h255v208H75z"
              stroke={d.muted}
              fill="none"
            />
            {!photo && (
              <>
                <Path d="M76 266h252v205H76z" fill="#D8DDD1" />
                <Path
                  d="M88 350h228M88 395h228M88 440h228M122 282v172m54-172v172m54-172v172m54-172v172"
                  stroke="#ABB6A5"
                  opacity={0.65}
                  fill="none"
                />
              </>
            )}
            <Path d="M27 487h303" stroke={d.accent} strokeWidth={2} />
          </>
        )}
        {template === "The Route" && (
          <>
            <Circle
              cx={180}
              cy={284}
              r={128}
              stroke="#38564F"
              fill="none"
              strokeWidth={1}
            />
            <Circle
              cx={180}
              cy={284}
              r={106}
              stroke="#38564F"
              fill="none"
              strokeWidth={1}
              strokeDasharray={[2, 5]}
            />
            <Path
              d="M180 144v9m0 262v9M40 284h9m262 0h9"
              stroke={d.accent}
              strokeWidth={1}
            />
          </>
        )}
        {outline && (
          <G translate="73,140" scale={1.94}>
            <Path
              d={outline.path}
              fill={d.accent}
              fillOpacity={0.28}
              fillRule="evenodd"
              stroke={d.accent}
              strokeWidth={1.2}
            />
          </G>
        )}
        {template === "Milestone" && badge?.date !== undefined && (
          <>
            <Path
              d="M180 146l45 14v62c0 25-31 49-45 56-16-8-45-31-45-56v-62zM160 209l14 13 30-34"
              fill="none"
              stroke={d.accent}
              strokeWidth={3}
            />
            <SvgText
              x={180}
              y={322}
              textAnchor="middle"
              fill={d.accent}
              fontSize={19}
              fontFamily="serif"
            >
              {badge.name}
            </SvgText>
          </>
        )}
        {photo && d.photo && (
          <>
            <Image
              {...d.photo}
              href={{ uri: options.photo! }}
              preserveAspectRatio={`xMidY${options.photoAnchor === "Top" ? "Min" : options.photoAnchor === "Bottom" ? "Max" : "Mid"} ${options.photoSize === "Fit" ? "meet" : "slice"}`}
            />
            {options.filter !== "Original" && (
              <Rect
                {...d.photo}
                fill={options.filter === "Warm" ? "#C6845C" : "#476B96"}
                opacity={0.23}
              />
            )}
          </>
        )}
        <SvgText
          x={d.x}
          y={
            template === "Street Running"
              ? 221
              : template === "Morning Miles"
                ? 333
                : 112
          }
          textAnchor={d.center ? "middle" : "start"}
          fill={d.accent}
          fontFamily="monospace"
          fontWeight="700"
          fontSize={12}
          letterSpacing={2.5}
        >
          {template === "Ground Claimed"
            ? "GROUND CLAIMED"
            : template === "Milestone"
              ? "MILESTONE"
              : `OUTDOOR ${mode.toUpperCase()}`}
        </SvgText>
        {route.map((points, i) => (
          <Polyline
            key={i}
            points={points}
            fill="none"
            stroke={d.accent}
            strokeWidth={template === "The Route" ? 3.6 : 2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {show.distance && (
          <SvgText
            x={x}
            y={d.metric + shift}
            textAnchor={center}
            fill={ink}
            fontSize={Math.min(
              (options.size === "Compact" ? 0.76 : 1) * d.metricSize,
              (285 / Math.max(4, distance.length + units.length * 0.5)) * 1.57,
            )}
            fontFamily={font}
            fontWeight="800"
            letterSpacing={-2}
          >
            {distance}
          </SvgText>
        )}
        {show.distance && (
          <SvgText
            x={x}
            y={d.metric + shift + 23}
            textAnchor={center}
            fill={ink}
            fontSize={14}
            fontFamily="monospace"
            letterSpacing={2}
          >
            {units.toUpperCase()}
          </SvgText>
        )}
        {stats.length > 0 && (
          <SvgText
            x={x}
            y={d.minor}
            textAnchor={center}
            fill={d.text}
            fontFamily="sans-serif"
            fontSize={12.5}
            fontWeight="700"
          >
            {stats.join("  ·  ")}
          </SvgText>
        )}
        {detail.length > 0 && (
          <SvgText
            x={x}
            y={d.minor + 19}
            textAnchor={center}
            fill={d.muted}
            fontFamily="sans-serif"
            fontSize={10.5}
          >
            {detail.join("  ·  ")}
          </SvgText>
        )}
        {!!caption && (
          <SvgText
            x={x}
            y={571}
            textAnchor={center}
            fill={d.text}
            fontFamily={font}
            fontSize={11}
          >
            {caption}
          </SvgText>
        )}
        {accentMark}
      </Svg>
    </View>
  );
});
