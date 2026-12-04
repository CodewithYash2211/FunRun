import React, { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Label, Page } from "../src/ui";

import { useColors } from "../src/appearance";
import { useFitness } from "../src/fitness/use-fitness";
import { usePreferences } from "../src/fitness/preferences";
import { ExportButton } from "../src/running/export-button";
import { ActivityRow, Field, Section, Tabs } from "../src/fitness/ui";

export default function LocalHistory() {
  const colors = useColors();
  const { legacy } = useLocalSearchParams<{ legacy?: string }>();
  const archive = legacy === "yes";
  const { facts, loaded, error, owner } = useFitness(archive);
  const {
    prefs: { units },
  } = usePreferences();
  const [type, setType] = useState<"All" | "Run" | "Walk">("All");
  const [sort, setSort] = useState<"Newest" | "Oldest" | "Distance">("Newest");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(15);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const filtered = facts.filter(
    ({ a }) =>
      (type === "All" || a.mode === type) &&
      (a.name || "Outdoor " + a.mode.toLowerCase())
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort === "Oldest") filtered.reverse();
  if (sort === "Distance") filtered.sort((a, b) => b.m.distance - a.m.distance);
  let group = "";
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.ink }}>
      <Page title={archive ? "Device archive" : "Activity history"} compact>
        {archive && (
          <Label>
            These older activities were saved before account ownership was
            recorded. They stay separate from your profile and statistics.
          </Label>
        )}
        {archive && owner !== null ? (
          <Label>The device archive is available from the guest history.</Label>
        ) : (
          <>
            <Field
              placeholder="Search activities"
              accessibilityLabel="Search activities"
              value={query}
              onChangeText={setQuery}
            />
            <Tabs
              values={["All", "Run", "Walk"]}
              value={type}
              onChange={setType}
            />
            <Tabs
              values={["Newest", "Oldest", "Distance"]}
              value={sort}
              onChange={setSort}
            />
            {error ? (
              <Label>Could not load activities.</Label>
            ) : !loaded ? (
              <Label>Loading activities…</Label>
            ) : exportNotice ? (
              <Label>{exportNotice}</Label>
            ) : !filtered.length ? (
              <Label>
                {facts.length
                  ? "No activities match these filters."
                  : "Your saved activities will appear here."}
              </Label>
            ) : (
              filtered.slice(0, limit).map((item) => {
                const month = new Date(item.a.started).toLocaleDateString(
                  undefined,
                  { month: "long", year: "numeric" },
                );
                const heading = sort !== "Distance" && month !== group;
                group = month;
                return heading ? (
                  <Section key={item.a.id} title={month}>
                    <ActivityRow
                      item={item}
                      units={units}
                      archive={archive}
                      action={
                        <ExportButton
                          activity={item.a}
                          compact
                          onStatus={setExportNotice}
                        />
                      }
                    />
                  </Section>
                ) : (
                  <ActivityRow
                    key={item.a.id}
                    item={item}
                    units={units}
                    archive={archive}
                    action={
                      <ExportButton
                        activity={item.a}
                        compact
                        onStatus={setExportNotice}
                      />
                    }
                  />
                );
              })
            )}
            {filtered.length > limit && (
              <Button
                label="Show more"
                secondary
                onPress={() => setLimit(limit + 15)}
              />
            )}
            {!archive && owner === null && (
              <Button
                label="Open device archive"
                secondary
                onPress={() =>
                  router.push({
                    pathname: "/local-history",
                    params: { legacy: "yes" },
                  })
                }
              />
            )}
          </>
        )}
        <Button
          label="Back"
          secondary
          onPress={() =>
            router.canGoBack() ? router.back() : router.navigate("/(tabs)/you")
          }
        />
      </Page>
    </SafeAreaView>
  );
}
