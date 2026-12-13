import React, { useMemo, useRef, useState } from "react";
import { Platform, Switch, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useColors, useGlassColors } from "../src/appearance";
import { Notice, Row, Segmented, Surface } from "../src/consumer";
import { useConquest } from "../src/conquest/context";
import { usePreferences } from "../src/fitness/preferences";
import { activityMilestones } from "../src/fitness/model";
import { CompactAction, Field, IconAction } from "../src/fitness/ui";
import { useFitness } from "../src/fitness/use-fitness";
import { shareCard } from "../src/running/activity-share";
import { drawableRouteLines, statistics } from "../src/running/model";
import { StoryCanvas } from "../src/running/StoryCanvas";
import { storyFonts } from "../src/running/story-fonts";
import {
  newStoryOptions,
  storyBackground,
  storyTemplates,
  type StoryOptions,
  type StoryStat,
  type StoryTemplate,
} from "../src/running/story-layout";
import { Button, Label, Page } from "../src/ui";

const tools = ["Photo", "Text", "Stats", "Route"] as const;
const statLabels: Record<StoryStat, string> = {
  distance: "Distance",
  moving: "Moving time",
  pace: "Average pace",
  elevation: "Elevation gain",
  date: "Activity date",
  route: "Include exact GPS route",
  territory: "Confirmed territory area",
  achievement: "Earned achievement",
};

export default function StoryStudio() {
  const c = useColors();
  const gc = useGlassColors();
  const { id, archive } = useLocalSearchParams<{
    id?: string;
    archive?: string;
  }>();
  const {
    prefs: { units },
  } = usePreferences();
  const { owner, facts, error, loaded } = useFitness(archive === "yes");
  const game = useConquest();
  const activity = facts.find((f) => f.a.id === id)?.a;
  const result = useMemo(
    () => (activity ? statistics(activity) : undefined),
    [activity],
  );
  const badge = useMemo(
    () =>
      activity && archive !== "yes"
        ? activityMilestones(facts).find((b) => b.date === activity.started)
        : undefined,
    [activity, archive, facts],
  );
  const receipt = activity ? game.receipt(activity) : undefined;
  const [fontsReady, fontError] = useFonts(storyFonts);
  const [template, choose] = useState<StoryTemplate>("Morning Diary");
  const [tool, open] = useState<(typeof tools)[number]>("Photo");
  const [draft, edit] = useState<{
    owner: string | null;
    id?: string;
    options: StoryOptions;
  }>(() => ({ owner, id, options: newStoryOptions() }));
  const options = useMemo(
    () =>
      draft.owner === owner && draft.id === id
        ? draft.options
        : newStoryOptions(),
    [draft, id, owner],
  );
  const [readyPhoto, setReadyPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [message, msg] = useState("");
  const working = useRef(false);
  const canvas = useRef<View>(null);
  const background = storyBackground(
    template,
    options.transparent,
    Platform.OS === "web",
  );
  const photo = background === "photo" ? options.photo : undefined;
  const canExport = background !== "photo" || (!!photo && readyPhoto === photo);
  const photoControls = background === "photo";
  const studioTools = photoControls
    ? tools
    : (["Text", "Stats", "Route"] as const);
  const activeTool = tool === "Photo" && !photoControls ? "Text" : tool;
  const routeAvailable =
    !!result && drawableRouteLines(result.lines).length > 0;
  const cropPositions =
    options.photoCrop === "Horizontal"
      ? (["Left", "Center", "Right"] as const)
      : (["Top", "Center", "Bottom"] as const);
  const set = (values: Partial<StoryOptions>) =>
    edit((current) => ({
      owner,
      id,
      options: {
        ...(current.owner === owner && current.id === id
          ? current.options
          : newStoryOptions()),
        ...values,
      },
    }));
  const setStat = (stat: StoryStat, on: boolean) =>
    set({ show: { ...options.show, [stat]: on } });
  const selectTemplate = (next: StoryTemplate) => {
    if (next === template) return;
    setReadyPhoto(undefined);
    choose(next);
  };
  const perform = async (action: () => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    msg("");
    try {
      await action();
    } catch (e) {
      msg(e instanceof Error ? e.message : "Could not prepare the story.");
    } finally {
      working.current = false;
      setBusy(false);
    }
  };
  const pickPhoto = () =>
    void perform(async () => {
      const selection = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 1,
      });
      const asset = selection.canceled ? undefined : selection.assets[0];
      if (!asset) return;
      if (
        asset.width <= 0 ||
        asset.height <= 0 ||
        (asset.type && asset.type !== "image")
      )
        throw Error("Choose a supported still photo.");
      const ratio = Math.min(1, 2400 / Math.max(asset.width, asset.height));
      const image = await ImageManipulator.manipulate(asset.uri)
        .resize({
          width: Math.max(1, Math.round(asset.width * ratio)),
          height: Math.max(1, Math.round(asset.height * ratio)),
        })
        .renderAsync();
      const file = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.92,
        base64: Platform.OS === "web",
      });
      if (Platform.OS === "web" && !file.base64)
        throw Error("Could not prepare this photo for export.");
      const aspect = asset.width / asset.height;
      set({
        photo:
          Platform.OS === "web"
            ? "data:image/jpeg;base64," + file.base64
            : file.uri,
        photoAnchor: "Center",
        photoCrop:
          Math.abs(aspect - 9 / 16) < 0.002
            ? undefined
            : aspect > 9 / 16
              ? "Horizontal"
              : "Vertical",
      });
    });
  const toggle = (stat: StoryStat) => (
    <Row
      key={stat}
      title={statLabels[stat]}
      trailing={
        <Switch
          accessibilityLabel={statLabels[stat]}
          value={options.show[stat]}
          trackColor={{ false: c.line, true: c.lime }}
          onValueChange={(value) => setStat(stat, value)}
        />
      }
    />
  );
  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/(tabs)/you");
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Page
        compact
        title="Story Studio"
        action={
          <IconAction label="Back to activity" icon="back" onPress={back} />
        }
      >
        {activity && result ? (
          <>
            <Surface>
              <Label>Featured template</Label>
              <Button
                label="Run Club"
                onPress={() => selectTemplate("Run Club")}
                secondary={template !== "Run Club"}
              />
              <Segmented
                options={storyTemplates.filter((name) => name !== "Run Club")}
                value={template}
                onChange={selectTemplate}
              />
            </Surface>
            {template === "Clean Overlay" && Platform.OS === "web" && (
              <Row
                title="Transparent PNG"
                trailing={
                  <Switch
                    accessibilityLabel="Transparent PNG"
                    value={options.transparent}
                    trackColor={{ false: c.line, true: c.lime }}
                    onValueChange={(transparent) => {
                      setReadyPhoto(undefined);
                      set({ transparent });
                    }}
                  />
                }
              />
            )}
            {photoControls && (
              <Button
                label={photo ? "Replace photo" : "Choose photo"}
                onPress={pickPhoto}
                disabled={busy}
                secondary={!!photo}
              />
            )}
            {photoControls && !photo ? (
              <Notice
                icon="photo"
                title="Start with a photo from your activity"
                detail="Choose a portrait photo for a full-screen story."
              />
            ) : fontError ? (
              <Notice
                title="Story fonts unavailable"
                detail="Reopen Story Studio to try again."
              />
            ) : !fontsReady ? (
              <Notice title="Loading story fonts" />
            ) : (
              <>
                <View
                  style={{
                    alignSelf: "center",
                    width: "100%",
                    maxWidth: 310,
                    borderRadius: 12,
                    overflow: "hidden",
                    borderColor: gc.glassBorder,
                    borderWidth: 1,
                  }}
                >
                  <StoryCanvas
                    key={template}
                    ref={canvas}
                    template={template}
                    options={options}
                    background={background}
                    mode={activity.mode}
                    started={activity.started}
                    result={result}
                    units={units}
                    receipt={receipt}
                    badge={badge}
                    onPhotoLoad={() => setReadyPhoto(photo)}
                  />
                </View>
                {photo && !canExport && (
                  <Notice
                    title="Preparing photo"
                    detail="If the preview stays blank, choose another photo."
                  />
                )}
                <Button
                  label={
                    Platform.OS === "web"
                      ? "Save story PNG"
                      : "Share story image"
                  }
                  loading={busy}
                  disabled={!canExport}
                  onPress={() =>
                    void perform(async () => {
                      if (!canvas.current || !canExport)
                        throw Error("The photo is still loading.");
                      await shareCard(canvas.current);
                    })
                  }
                />
                <Segmented
                  options={studioTools}
                  value={activeTool}
                  onChange={open}
                />
                {activeTool === "Photo" && (
                  <Surface>
                    {options.photoCrop && (
                      <>
                        <Label>Crop position</Label>
                        <Segmented
                          options={cropPositions}
                          value={options.photoAnchor}
                          onChange={(photoAnchor) => set({ photoAnchor })}
                        />
                      </>
                    )}
                    <Label>Photo treatment</Label>
                    <Segmented
                      options={["Natural", "Warm", "Monochrome"]}
                      value={options.filter}
                      onChange={(filter) => set({ filter })}
                    />
                    <CompactAction
                      label="Remove photo"
                      onPress={() => set({ photo: undefined })}
                    />
                  </Surface>
                )}
                {activeTool === "Text" && (
                  <Surface>
                    <Field
                      accessibilityLabel="Personal caption"
                      placeholder="Personal caption"
                      value={options.caption}
                      maxLength={50}
                      onChangeText={(caption) => set({ caption })}
                    />
                    <Label>Text color</Label>
                    <Segmented
                      options={["Auto", "White", "Black"]}
                      value={options.ink}
                      onChange={(ink) => set({ ink })}
                    />
                    <Label>
                      {template === "Clean Overlay"
                        ? "Overlay position"
                        : "Text position"}
                    </Label>
                    <Segmented
                      options={["Higher", "Default", "Lower"]}
                      value={options.placement}
                      onChange={(placement) => set({ placement })}
                    />
                    {template === "Clean Overlay" && (
                      <>
                        <Label>Overlay size</Label>
                        <Segmented
                          options={["Compact", "Regular", "Large"]}
                          value={options.overlaySize}
                          onChange={(overlaySize) => set({ overlaySize })}
                        />
                      </>
                    )}
                  </Surface>
                )}
                {activeTool === "Stats" && (
                  <Surface>
                    {toggle("distance")}
                    {toggle("moving")}
                    {result.pace !== null && toggle("pace")}
                    {result.gain !== null && toggle("elevation")}
                    {toggle("date")}
                    {receipt?.status === "claimed" && toggle("territory")}
                    {badge?.date !== undefined && toggle("achievement")}
                  </Surface>
                )}
                {activeTool === "Route" && (
                  <Surface>
                    {routeAvailable ? (
                      <>
                        {toggle("route")}
                        <Label style={{ color: c.secondary, fontSize: 12 }}>
                          Exact routes may reveal private locations.
                        </Label>
                      </>
                    ) : (
                      <Label>
                        No measured route to display for this activity.
                      </Label>
                    )}
                  </Surface>
                )}
                <CompactAction
                  secondary
                  label="Reset composition"
                  onPress={() => {
                    choose("Morning Diary");
                    edit({ owner, id, options: newStoryOptions() });
                  }}
                />
              </>
            )}
            {!!message && (
              <Label accessibilityLiveRegion="polite">{message}</Label>
            )}
          </>
        ) : (
          <Notice
            title={
              loaded || error
                ? "Saved activity unavailable"
                : "Loading activity"
            }
          />
        )}
      </Page>
    </SafeAreaView>
  );
}
