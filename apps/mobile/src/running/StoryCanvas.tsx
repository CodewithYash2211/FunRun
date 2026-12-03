import React, { forwardRef } from "react";
import { View } from "react-native";
import Svg, {
  Defs,
  FeColorMatrix,
  Filter,
  G,
  Image,
  LinearGradient,
  Path,
  Polyline,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import type { GameplayReceipt } from "@funrun/shared";
import { formatArea } from "../conquest/geometry";
import type { Achievement } from "../fitness/achievements";
import { metersPerUnit, paceLabel, type Units } from "../fitness/model";
import { wordmarkLimePath, wordmarkWhitePath } from "../splash-art";
import { clock, type Mode, type statistics } from "./model";
import {
  storyRoutePaths,
  type StoryOptions,
  type StoryTemplate,
} from "./story-layout";

const sans = "Manrope_500Medium";
const strong = "Manrope_700Bold";
const diary = "FunRunDiary";
const club = "FunRunClub";
type Metric = { label: string; value: string };

function captionLines(value: string) {
  const text = Array.from(value.trim().replace(/\s+/g, " ")).slice(0, 50);
  if (text.length <= 28) return [text.join("")];
  const space = text.slice(0, 29).lastIndexOf(" ");
  const split = space > 12 ? space : 28;
  return [
    text.slice(0, split).join(""),
    text.slice(split).join("").trimStart(),
  ];
}

interface CanvasProps {
  template: StoryTemplate;
  options: StoryOptions;
  mode: Mode;
  started: number;
  result: ReturnType<typeof statistics>;
  units: Units;
  receipt?: GameplayReceipt;
  badge?: Achievement;
  onPhotoLoad?: () => void;
}

export const StoryCanvas = forwardRef<View, CanvasProps>(function StoryCanvas(
  {
    template,
    options,
    mode,
    started,
    result,
    units,
    receipt,
    badge,
    onPhotoLoad,
  },
  ref,
) {
  const isDiary = template === "Morning Diary";
  const isClub = template === "Run Club";
  const isOverlay = template === "Clean Overlay";
  const horizontal =
    options.photoAnchor === "Left"
      ? "Min"
      : options.photoAnchor === "Right"
        ? "Max"
        : "Mid";
  const vertical =
    options.photoAnchor === "Top"
      ? "Min"
      : options.photoAnchor === "Bottom"
        ? "Max"
        : "Mid";
  const darkInk = options.ink === "Black";
  const ink = darkInk ? "#181919" : isDiary ? "#FFF4E4" : "#FFFDFC";
  const backing = darkInk ? "#FFF8EF" : isDiary ? "#21190F" : "#141617";
  const upperOverlay = options.placement === "Higher";
  const date = new Date(started).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const activity = mode === "Walk" ? "Outdoor walk" : "Outdoor run";
  const distance = (result.distance / metersPerUnit(units)).toFixed(2);
  const metrics: Metric[] = [];
  if (options.show.moving)
    metrics.push({ label: "Moving time", value: clock(result.moving) });
  if (options.show.pace && result.pace !== null)
    metrics.push({ label: "Avg. pace", value: paceLabel(result.pace, units) });
  if (options.show.elevation && result.gain !== null)
    metrics.push({
      label: "Elevation gain",
      value: "+" + Math.round(result.gain) + " m",
    });
  const detail = [
    options.show.territory &&
      receipt?.status === "claimed" &&
      formatArea(receipt.territory.areaM2, units),
    options.show.achievement && badge?.date !== undefined && badge.name,
  ]
    .filter(Boolean)
    .join(" · ");
  const caption = captionLines(options.caption).filter(Boolean);
  const overlayY = upperOverlay
    ? 122
    : options.placement === "Lower"
      ? 428
      : 382;
  const diaryY = upperOverlay ? 389 : options.placement === "Lower" ? 472 : 449;
  const clubY = upperOverlay ? 183 : options.placement === "Lower" ? 451 : 214;
  const diarySize = distance.length > 5 ? 51 : 62;
  const clubStatsY = options.placement === "Lower" ? 508 : 491;
  const clubCaptionY = options.placement === "Lower" ? 286 : 437;
  const route = storyRoutePaths(result.lines, options.show.route, {
    x: isOverlay ? 33 : 228,
    y: isOverlay
      ? overlayY + 2
      : isClub && options.placement !== "Lower"
        ? 247
        : 252,
    width: isOverlay ? 99 : 97,
    height: 70,
  });

  const metric = (
    entry: Metric,
    x: number,
    y: number,
    end = false,
    size = 18,
  ) => (
    <G key={entry.label}>
      <SvgText
        x={x}
        y={y}
        textAnchor={end ? "end" : "start"}
        fill={ink}
        fontFamily={strong}
        fontSize={size}
      >
        {entry.value}
      </SvgText>
      <SvgText
        x={x}
        y={y + 14}
        textAnchor={end ? "end" : "start"}
        fill={ink}
        fontFamily={sans}
        fontSize={10}
      >
        {entry.label}
      </SvgText>
    </G>
  );
  const signature = (x: number, y: number) => (
    <G translate={x + "," + y} scale={0.055}>
      <Path d={wordmarkWhitePath} fill={ink} fillRule="evenodd" />
      <Path d={wordmarkLimePath} fill={ink} fillRule="evenodd" />
    </G>
  );
  return (
    <View
      ref={ref}
      collapsable={false}
      accessibilityLabel={template + " story canvas"}
      style={{
        width: "100%",
        aspectRatio: 9 / 16,
        backgroundColor: backing,
        overflow: "hidden",
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 640"
        preserveAspectRatio="xMidYMid meet"
      >
        <Defs>
          <LinearGradient id="storyTopShade" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={backing} stopOpacity={0.68} />
            <Stop
              offset="43%"
              stopColor={backing}
              stopOpacity={isClub ? 0.44 : 0.22}
            />
            <Stop offset="100%" stopColor={backing} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient
            id="storyBottomShade"
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <Stop offset="0%" stopColor={backing} stopOpacity={0} />
            <Stop
              offset="67%"
              stopColor={backing}
              stopOpacity={isOverlay ? 0.52 : 0.59}
            />
            <Stop offset="100%" stopColor={backing} stopOpacity={0.82} />
          </LinearGradient>
          <Filter id="storyMono" x="0%" y="0%" width="100%" height="100%">
            <FeColorMatrix type="saturate" values={0} />
          </Filter>
        </Defs>
        {!!options.photo && (
          <Image
            key={options.photo}
            x={0}
            y={0}
            width={360}
            height={640}
            href={{ uri: options.photo }}
            preserveAspectRatio={`x${horizontal}Y${vertical} slice`}
            filter={
              options.filter === "Monochrome" ? "url(#storyMono)" : undefined
            }
            onLoad={onPhotoLoad}
          />
        )}
        {options.filter === "Warm" && (
          <Rect width={360} height={640} fill="#B17133" opacity={0.16} />
        )}
        <Rect
          width={360}
          height={isClub || upperOverlay ? 330 : 202}
          fill="url(#storyTopShade)"
        />
        {(!isOverlay || !upperOverlay || caption.length > 0 || !!detail) && (
          <Rect
            y={isDiary && upperOverlay ? 234 : 307}
            width={360}
            height={isDiary && upperOverlay ? 406 : 333}
            fill="url(#storyBottomShade)"
            opacity={isOverlay && upperOverlay ? 0.55 : 1}
          />
        )}
        {isDiary && (
          <>
            {options.show.date && (
              <SvgText
                x={31}
                y={107}
                fill={ink}
                fontFamily={strong}
                fontSize={11}
                letterSpacing={1.3}
              >
                {date.toUpperCase()}
              </SvgText>
            )}
            <SvgText
              x={29}
              y={diaryY - 29}
              fill={ink}
              fontFamily={diary}
              fontSize={31}
            >
              {activity}
            </SvgText>
            {options.show.distance && (
              <>
                <SvgText
                  x={28}
                  y={diaryY + 22}
                  fill={ink}
                  fontFamily={diary}
                  fontSize={diarySize}
                >
                  {distance}
                </SvgText>
                <SvgText
                  x={35 + distance.length * diarySize * 0.36}
                  y={diaryY + 21}
                  fill={ink}
                  fontFamily={strong}
                  fontSize={11}
                  letterSpacing={1.3}
                >
                  {units.toUpperCase()}
                </SvgText>
              </>
            )}
            {metrics
              .slice(0, 3)
              .map((entry, index) =>
                metric(entry, 327, diaryY - 13 + index * 33, true, 15),
              )}
            {caption.map((line, index) => (
              <SvgText
                key={index}
                x={32}
                y={516 + index * 17}
                fill={ink}
                fontFamily={diary}
                fontSize={17}
              >
                {line}
              </SvgText>
            ))}
            {signature(31, 543)}
          </>
        )}
        {isClub && (
          <>
            <SvgText
              x={34}
              y={clubY - 90}
              fill={ink}
              fontFamily={strong}
              fontSize={12}
              letterSpacing={2.4}
            >
              {activity.toUpperCase()}
            </SvgText>
            {options.show.distance && (
              <>
                <SvgText
                  x={25}
                  y={clubY}
                  fill={ink}
                  fontFamily={club}
                  fontSize={distance.length > 5 ? 76 : 95}
                  letterSpacing={-2.8}
                >
                  {distance}
                </SvgText>
                <SvgText
                  x={32}
                  y={clubY + 25}
                  fill={ink}
                  fontFamily={club}
                  fontSize={23}
                  letterSpacing={1.9}
                >
                  {units.toUpperCase()}
                </SvgText>
              </>
            )}
            {metrics.map((entry, index) =>
              metric(entry, 32 + index * 103, clubStatsY, false, 21),
            )}
            {caption.map((line, index) => (
              <SvgText
                key={index}
                x={32}
                y={clubCaptionY + index * 16}
                fill={ink}
                fontFamily={strong}
                fontSize={12}
              >
                {line}
              </SvgText>
            ))}
            {options.show.date && (
              <SvgText
                x={327}
                y={552}
                textAnchor="end"
                fill={ink}
                fontFamily={strong}
                fontSize={10}
                letterSpacing={1.1}
              >
                {date.toUpperCase()}
              </SvgText>
            )}
            {signature(32, 543)}
          </>
        )}
        {isOverlay && (
          <>
            {options.show.date && (
              <SvgText
                x={327}
                y={overlayY - 23}
                textAnchor="end"
                fill={ink}
                fontFamily={sans}
                fontSize={11}
                letterSpacing={0.9}
              >
                {date.toUpperCase()}
              </SvgText>
            )}
            {[
              ...(options.show.distance
                ? [{ label: "Distance", value: distance + " " + units }]
                : []),
              ...metrics,
            ].map((entry, index) =>
              metric(
                entry,
                327,
                overlayY + index * 35,
                true,
                index === 0 && options.show.distance ? 24 : 18,
              ),
            )}
            {caption.map((line, index) => (
              <SvgText
                key={index}
                x={34}
                y={513 + index * 17}
                fill={ink}
                fontFamily={sans}
                fontSize={12}
              >
                {line}
              </SvgText>
            ))}
            {signature(
              34,
              upperOverlay
                ? overlayY +
                    16 +
                    (metrics.length + (options.show.distance ? 1 : 0)) * 35
                : 543,
            )}
          </>
        )}
        {route.map((points, index) => (
          <Polyline
            key={index}
            points={points}
            stroke={ink}
            strokeWidth={isOverlay ? 2 : 2.3}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
        {!!detail && (
          <SvgText
            x={327}
            y={533}
            textAnchor="end"
            fill={ink}
            fontFamily={sans}
            fontSize={10}
          >
            {detail}
          </SvgText>
        )}
      </Svg>
    </View>
  );
});
