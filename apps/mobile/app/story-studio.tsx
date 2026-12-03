import React, { useMemo, useRef, useState } from "react";
import { Platform, Switch, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useColors } from "../src/appearance";
import { Notice, Row, SectionTitle, Segmented, Surface } from "../src/consumer";
import { useConquest } from "../src/conquest/context";
import { usePreferences } from "../src/fitness/preferences";
import { activityMilestones } from "../src/fitness/model";
import { CompactAction, Field, IconAction } from "../src/fitness/ui";
import { useFitness } from "../src/fitness/use-fitness";
import { shareCard } from "../src/running/activity-share";
import { statistics } from "../src/running/model";
import { StoryCanvas } from "../src/running/StoryCanvas";
import {
  availableStoryTemplates,
  newStoryOptions,
  storyRoutePaths,
  type StoryOptions,
  type StoryStat,
  type StoryTemplate,
} from "../src/running/story-layout";
import { Button, Label, Page } from "../src/ui";

const tools = [
  "Templates",
  "Photo",
  "Text",
  "Stats",
  "Filters",
  "Stickers",
] as const;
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
  const [template, choose] = useState<StoryTemplate>("Street Running");
  const [tool, open] = useState<(typeof tools)[number]>("Templates");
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
  const [busy, setBusy] = useState(false);
  const [message, msg] = useState("");
  const working = useRef(false);
  const canvas = useRef<View>(null);
  const templates = availableStoryTemplates(receipt, badge);
  const activeTemplate = templates.includes(template) ? template : templates[0];
  const supportsPhoto =
    activeTemplate === "Street Running" ||
    activeTemplate === "Morning Miles" ||
    activeTemplate === "Editorial";
  const routeAvailable = useMemo(
    () =>
      !!result &&
      !!storyRoutePaths(result.lines, true, { x: 0, y: 0, width: 1, height: 1 })
        .length,
    [result],
  );
  const set = (values: Partial<StoryOptions>) =>
    edit({ owner, id, options: { ...options, ...values } });
  const setStat = (stat: StoryStat, on: boolean) =>
    set({ show: { ...options.show, [stat]: on } });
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
        allowsEditing: Platform.OS !== "web",
        aspect: [9, 16],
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
      const ratio = Math.min(1, 1920 / Math.max(asset.width, asset.height));
      const image = await ImageManipulator.manipulate(asset.uri)
        .resize({
          width: Math.max(1, Math.round(asset.width * ratio)),
          height: Math.max(1, Math.round(asset.height * ratio)),
        })
        .renderAsync();
      const file = await image.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.89,
        base64: Platform.OS === "web",
      });
      if (Platform.OS === "web" && !file.base64)
        throw Error("Could not prepare this photo for export.");
      set({
        photo:
          Platform.OS === "web"
            ? "data:image/jpeg;base64," + file.base64
            : file.uri,
      });
    });
  const renderToggle = (stat: StoryStat) => (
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
            <View
              style={{
                alignSelf: "center",
                width: "100%",
                maxWidth: 310,
                borderRadius: 12,
                overflow: "hidden",
                borderColor: c.line,
                borderWidth: 1,
              }}
            >
              <StoryCanvas
                ref={canvas}
                template={activeTemplate}
                options={options}
                mode={activity.mode}
                started={activity.started}
                result={result}
                units={units}
                receipt={receipt}
                badge={badge}
              />
            </View>
            <Segmented options={tools} value={tool} onChange={open} />
            {tool === "Templates" && (
              <Surface>
                <SectionTitle title="Templates" />
                {templates.map((name) => (
                  <Row
                    key={name}
                    title={name}
                    value={name === activeTemplate ? "Selected" : undefined}
                    onPress={() => choose(name)}
                  />
                ))}
              </Surface>
            )}
            {tool === "Photo" && (
              <Surface>
                {supportsPhoto ? (
                  <>
                    <Button
                      label={options.photo ? "Replace photo" : "Choose photo"}
                      onPress={pickPhoto}
                      loading={busy}
                      secondary
                    />
                    {!!options.photo && (
                      <>
                        <CompactAction
                          label="Remove photo"
                          onPress={() => set({ photo: undefined })}
                        />
                        <Label>Photo framing</Label>
                        <Segmented
                          options={["Fit", "Fill"]}
                          value={options.photoSize}
                          onChange={(photoSize) => set({ photoSize })}
                        />
                        <Segmented
                          options={["Top", "Center", "Bottom"]}
                          value={options.photoAnchor}
                          onChange={(photoAnchor) => set({ photoAnchor })}
                        />
                      </>
                    )}
                  </>
                ) : (
                  <Label>
                    Choose Street Running, Morning Miles, or Editorial to add a
                    photo.
                  </Label>
                )}
              </Surface>
            )}
            {tool === "Text" && (
              <Surface>
                <Field
                  accessibilityLabel="Personal caption"
                  placeholder="Personal caption"
                  value={options.caption}
                  maxLength={50}
                  onChangeText={(caption) => set({ caption })}
                />
                <Label>Type style</Label>
                <Segmented
                  options={["Template", "Athletic", "Editorial"]}
                  value={options.type}
                  onChange={(type) => set({ type })}
                />
                <Label>Metric alignment</Label>
                <Segmented
                  options={["Template", "Left", "Center"]}
                  value={options.alignment}
                  onChange={(alignment) => set({ alignment })}
                />
                <Label>Metric color</Label>
                <Segmented
                  options={["Template", "White", "Navy"]}
                  value={options.ink}
                  onChange={(ink) => set({ ink })}
                />
              </Surface>
            )}
            {tool === "Stats" && (
              <Surface>
                {(["distance", "moving", "pace", "elevation", "date"] as const)
                  .filter(
                    (stat) => stat !== "elevation" || result.gain !== null,
                  )
                  .filter((stat) => stat !== "pace" || result.pace !== null)
                  .map(renderToggle)}
                <Label>Distance size</Label>
                <Segmented
                  options={["Full", "Compact"]}
                  value={options.size}
                  onChange={(size) => set({ size })}
                />
                <Label>Distance position</Label>
                <Segmented
                  options={["Higher", "Original", "Lower"]}
                  value={options.placement}
                  onChange={(placement) => set({ placement })}
                />
              </Surface>
            )}
            {tool === "Filters" && (
              <Surface>
                {options.photo && supportsPhoto ? (
                  <Segmented
                    options={["Original", "Warm", "Cool"]}
                    value={options.filter}
                    onChange={(filter) => set({ filter })}
                  />
                ) : (
                  <Label>Add a photo to apply a filter.</Label>
                )}
              </Surface>
            )}
            {tool === "Stickers" && (
              <Surface>
                {routeAvailable ? (
                  <>
                    {renderToggle("route")}
                    <Label style={{ color: c.secondary, fontSize: 12 }}>
                      Exact route geometry may reveal private locations.
                    </Label>
                  </>
                ) : (
                  <Label>No drawable GPS route for this activity.</Label>
                )}
                {options.show.route && (
                  <>
                    <Label>Route position</Label>
                    <Segmented
                      options={["Center", "Lower"]}
                      value={options.routePlacement}
                      onChange={(routePlacement) => set({ routePlacement })}
                    />
                    <Label>Route size</Label>
                    <Segmented
                      options={["Full", "Compact"]}
                      value={options.routeSize}
                      onChange={(routeSize) => set({ routeSize })}
                    />
                  </>
                )}
                {receipt?.status === "claimed" && renderToggle("territory")}
                {badge?.date !== undefined && renderToggle("achievement")}
              </Surface>
            )}
            {!!message && (
              <Label accessibilityLiveRegion="polite">{message}</Label>
            )}
            <Button
              label={
                Platform.OS === "web" ? "Save story PNG" : "Share story image"
              }
              loading={busy}
              onPress={() =>
                void perform(async () => {
                  if (!canvas.current)
                    throw Error("The story is still loading.");
                  await shareCard(canvas.current);
                })
              }
            />
            <CompactAction
              secondary
              label="Reset composition"
              onPress={() => {
                choose("Street Running");
                edit({ owner, id, options: newStoryOptions() });
              }}
            />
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
