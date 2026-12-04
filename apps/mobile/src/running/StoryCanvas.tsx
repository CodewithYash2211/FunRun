import React, { forwardRef } from "react";
import { View } from "react-native";
import Svg, {
  Defs,
  FeColorMatrix,
  Filter,
  G,
  Image,
  Line,
  LinearGradient,
  Path,
  Polyline,
  Rect,
  Stop,
  Text as SvgText,
  TSpan,
} from "react-native-svg";
import type { GameplayReceipt } from "@funrun/shared";
import { formatArea } from "../conquest/geometry";
import type { Achievement } from "../fitness/achievements";
import { metersPerUnit, paceLabel, type Units } from "../fitness/model";
import { wordmarkLimePath, wordmarkWhitePath } from "../splash-art";
import type { Mode, statistics } from "./model";
import {
  storyRoutePaths,
  type StoryOptions,
  type StoryTemplate,
} from "./story-layout";

const sans = "Manrope_500Medium";
const strong = "Manrope_700Bold";
const diary = "FunRunDiary";
const club = "FunRunClub";
const width = 288;
const storyStyles = {
  "Morning Diary": {
    y: 366,
    title: diary,
    size: 78,
    hero: 90,
    gap: 41,
    shade: "#21190F",
  },
  "Run Club": {
    y: 132,
    title: club,
    size: 108,
    hero: 115,
    gap: 31,
    shade: "#111614",
  },
  "Clean Overlay": {
    y: 386,
    title: strong,
    size: 52,
    hero: 75,
    gap: 29,
    shade: "#16191A",
  },
  "After Hours": {
    y: 364,
    title: sans,
    size: 70,
    hero: 90,
    gap: 30,
    shade: "#101620",
  },
  "The Editorial": {
    y: 188,
    title: club,
    size: 128,
    hero: 156,
    gap: 41,
    shade: "#19241F",
  },
} satisfies Record<
  StoryTemplate,
  {
    y: number;
    title: string;
    size: number;
    hero: number;
    gap: number;
    shade: string;
  }
>;

function captionLines(value: string) {
  const text = Array.from(value.trim().replace(/\s+/g, " ")).slice(0, 50);
  if (text.length <= 26) return [text.join("")].filter(Boolean);
  const space = text.slice(0, 27).lastIndexOf(" ");
  const split = space > 12 ? space : 26;
  return [
    text.slice(0, split).join(""),
    text.slice(split).join("").trimStart(),
  ];
}

function captionSize(value: string, preferred: number) {
  const ems = Array.from(value).reduce(
    (width, char) => width + (/[^\u0020-\u007e]|[MW@]/u.test(char) ? 1 : 0.65),
    0,
  );
  return Math.min(preferred, width / Math.max(1, ems));
}

function movingTime(seconds: number) {
  const whole = Math.floor(seconds);
  if (whole < 3600)
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  return (
    Math.floor(whole / 3600) +
    ":" +
    String(Math.floor(whole / 60) % 60).padStart(2, "0") +
    ":" +
    String(whole % 60).padStart(2, "0")
  );
}

function croppedAxis(anchor: StoryOptions["photoAnchor"]) {
  const horizontal =
    anchor === "Left" ? "Min" : anchor === "Right" ? "Max" : "Mid";
  const vertical =
    anchor === "Top" ? "Min" : anchor === "Bottom" ? "Max" : "Mid";
  return `x${horizontal}Y${vertical} slice`;
}

interface CanvasProps {
  template: StoryTemplate;
  options: StoryOptions;
  background?: "photo" | "paper" | "transparent";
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
    background = "photo",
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
  const style = storyStyles[template];
  const isDiary = template === "Morning Diary";
  const isClub = template === "Run Club";
  const isOverlay = template === "Clean Overlay";
  const isNight = template === "After Hours";
  const isEditorial = template === "The Editorial";
  const darkInk =
    options.ink === "Black" || (options.ink === "Auto" && isEditorial);
  const ink = isOverlay
    ? darkInk
      ? "#171717"
      : "#FFFFFF"
    : darkInk
      ? "#19241F"
      : isDiary
        ? "#FFF4E4"
        : "#FFFDFC";
  const accent = isEditorial ? (darkInk ? "#455E48" : "#D6E6CE") : ink;
  const backing = darkInk ? "#F3F0E6" : style.shade;
  const date = new Date(started).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const activity = mode === "Walk" ? "Outdoor walk" : "Outdoor run";
  const distance = (result.distance / metersPerUnit(units)).toFixed(2);
  const metrics = [];
  if (options.show.moving)
    metrics.push({ label: "Moving time", value: movingTime(result.moving) });
  if (options.show.pace && result.pace !== null)
    metrics.push({ label: "Avg. pace", value: paceLabel(result.pace, units) });
  if (options.show.elevation && result.gain !== null)
    metrics.push({
      label: "Elevation gain",
      value:
        units === "mi"
          ? "+" + Math.round(result.gain / 0.3048) + " ft"
          : "+" + Math.round(result.gain) + " m",
    });
  const territory =
    options.show.territory && receipt?.status === "claimed"
      ? formatArea(receipt.territory.areaM2, units)
      : undefined;
  const achievement =
    options.show.achievement && badge?.date !== undefined
      ? badge.name
      : undefined;
  const caption = captionLines(options.caption);
  const scale = isOverlay
    ? { Compact: 0.83, Regular: 1, Large: 1.07 }[options.overlaySize]
    : 1;
  const sideRoute = storyRoutePaths(result.lines, options.show.route, {
    x: isOverlay ? 180 : 192,
    y: isEditorial ? 64 : 27,
    width: isOverlay ? 103 : 90,
    height: isEditorial ? 88 : style.hero - 24,
  });
  const hero =
    options.show.distance || sideRoute.length > 0
      ? style.hero
      : isEditorial
        ? 65
        : 25;
  const metricY = hero + style.gap;
  const captionY = metrics.length ? metricY + 40 : hero + 25;
  const detailY = captionY + caption.length * 16;
  const signatureY =
    detailY + (territory ? 17 : 0) + (achievement ? 17 : 0) + 12;
  const lastBaseline = signatureY + (isEditorial ? 0 : 11);
  const maxY = Math.floor(553 - lastBaseline * scale);
  const y =
    options.placement === "Higher"
      ? 107
      : options.placement === "Lower"
        ? maxY
        : Math.min(style.y, maxY - 44);
  const x = (360 - width * scale) / 2;
  const photo = background === "photo" ? options.photo : undefined;
  const shadeY = Math.max(0, y - 58);
  const shadeHeight = Math.min(640, y + lastBaseline * scale + 74) - shadeY;
  const heroWidth = sideRoute.length ? (isOverlay ? 165 : 181) : width - 7;
  const distanceSize = Math.min(
    style.size,
    (heroWidth - 30) /
      (distance.length *
        (style.title === club ? 0.47 : style.title === diary ? 0.49 : 0.59)),
  );
  const unitSize = isClub ? 23 : isEditorial ? 24 : 14;
  const metricWidth = width / 3;

  return (
    <View
      ref={ref}
      collapsable={false}
      accessibilityLabel={template + " story canvas"}
      style={{
        width: "100%",
        aspectRatio: 9 / 16,
        backgroundColor:
          background === "transparent"
            ? darkInk
              ? "#E0E2DD"
              : "#363D3A"
            : backing,
        overflow: "hidden",
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 640"
        preserveAspectRatio="xMidYMid meet"
      >
        {background !== "transparent" && (
          <Rect width={360} height={640} fill={backing} />
        )}
        {!!photo && (
          <>
            <Defs>
              <LinearGradient
                id="storyReadability"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop offset="0%" stopColor={backing} stopOpacity={0} />
                <Stop
                  offset="27%"
                  stopColor={backing}
                  stopOpacity={isOverlay ? 0.76 : 0.83}
                />
                <Stop
                  offset="74%"
                  stopColor={backing}
                  stopOpacity={isOverlay ? 0.76 : 0.83}
                />
                <Stop offset="100%" stopColor={backing} stopOpacity={0} />
              </LinearGradient>
              <Filter id="storyMono" x="0%" y="0%" width="100%" height="100%">
                <FeColorMatrix type="saturate" values={0} />
              </Filter>
            </Defs>
            <Image
              key={photo}
              width={360}
              height={640}
              href={{ uri: photo }}
              preserveAspectRatio={croppedAxis(options.photoAnchor)}
              filter={
                options.filter === "Monochrome" ? "url(#storyMono)" : undefined
              }
              onLoad={onPhotoLoad}
            />
            {options.filter === "Warm" && (
              <Rect width={360} height={640} fill="#A46A35" opacity={0.17} />
            )}
            {isNight && (
              <Rect width={360} height={640} fill="#101C30" opacity={0.22} />
            )}
            <Rect
              y={shadeY}
              width={360}
              height={shadeHeight}
              fill="url(#storyReadability)"
            />
          </>
        )}
        <G transform={`translate(${x} ${y}) scale(${scale})`}>
          {isEditorial && (
            <>
              <G transform="translate(0 1) scale(0.073)">
                <Path d={wordmarkWhitePath} fill={accent} fillRule="evenodd" />
                <Path d={wordmarkLimePath} fill={accent} fillRule="evenodd" />
              </G>
              <Line
                x1={0}
                x2={width}
                y1={30}
                y2={30}
                stroke={accent}
                opacity={0.6}
                strokeWidth={0.7}
              />
            </>
          )}
          <SvgText
            x={0}
            y={isEditorial ? 57 : 13}
            fill={accent}
            fontFamily={isEditorial ? diary : strong}
            fontSize={isEditorial ? 26 : isClub ? 12 : 11}
            letterSpacing={isEditorial ? 0 : isDiary ? 0.35 : 1.25}
          >
            {isDiary || isEditorial ? activity : activity.toUpperCase()}
          </SvgText>
          {options.show.date && (
            <SvgText
              x={width}
              y={13}
              textAnchor="end"
              fill={ink}
              fontFamily={sans}
              fontSize={isDiary ? 13 : isEditorial ? 11 : 10}
              letterSpacing={0.3}
            >
              {date}
            </SvgText>
          )}
          {options.show.distance && (
            <SvgText
              x={isClub || isEditorial ? -2 : 0}
              y={hero}
              fill={ink}
              fontFamily={style.title}
              fontSize={distanceSize}
            >
              {distance}
              <TSpan
                dx={8}
                fontFamily={isClub ? club : strong}
                fontSize={unitSize}
                letterSpacing={isClub ? 1 : 0.6}
              >
                {units.toUpperCase()}
              </TSpan>
            </SvgText>
          )}
          {isEditorial && (
            <Line
              x1={0}
              x2={width}
              y1={hero + 14}
              y2={hero + 14}
              stroke={accent}
              opacity={0.6}
              strokeWidth={0.7}
            />
          )}
          {metrics.map((entry, index) => (
            <G
              key={entry.label}
              transform={`translate(${index * metricWidth} 0)`}
            >
              <SvgText
                y={metricY}
                fill={ink}
                fontFamily={strong}
                fontSize={Math.min(
                  isClub || isEditorial ? 20 : 17,
                  134 / entry.value.length,
                )}
              >
                {entry.value}
              </SvgText>
              <SvgText
                y={metricY + 15}
                fill={ink}
                opacity={0.9}
                fontFamily={sans}
                fontSize={10}
                letterSpacing={0.15}
              >
                {entry.label}
              </SvgText>
            </G>
          ))}
          {caption.map((line, index) => (
            <SvgText
              key={index}
              y={captionY + index * 16}
              fill={ink}
              fontFamily={isDiary || isEditorial ? diary : sans}
              fontSize={captionSize(line, isDiary || isEditorial ? 17 : 13)}
            >
              {line}
            </SvgText>
          ))}
          {!!territory && (
            <SvgText y={detailY} fill={ink} fontFamily={sans} fontSize={10}>
              {"Territory · " + territory}
            </SvgText>
          )}
          {!!achievement && (
            <SvgText
              y={detailY + (territory ? 17 : 0)}
              fill={ink}
              fontFamily={sans}
              fontSize={10}
            >
              {achievement}
            </SvgText>
          )}
          {!isEditorial && (
            <G transform={`translate(0 ${signatureY}) scale(0.055)`}>
              <Path d={wordmarkWhitePath} fill={accent} fillRule="evenodd" />
              <Path d={wordmarkLimePath} fill={accent} fillRule="evenodd" />
            </G>
          )}
          {sideRoute.map((points, index) => (
            <Polyline
              key={index}
              points={points}
              stroke={accent}
              strokeWidth={isOverlay ? 1.9 : 1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </G>
      </Svg>
    </View>
  );
});
