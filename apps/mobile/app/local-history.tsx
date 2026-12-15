import React, { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Label, Page } from "../src/ui";

import { useColors } from "../src/appearance";
import { useFitness } from "../src/fitness/use-fitness";
import { usePreferences } from "../src/fitness/preferences";
import { ActivityRow, Field, Section, Tabs } from "../src/fitness/ui";
import {
  filterActivities,
  validHistoryRange,
  type HistorySort,
} from "../src/fitness/activity-history";

export default function LocalHistory() {
  const colors = useColors();
  const { legacy, date } = useLocalSearchParams<{
    legacy?: string;
    date?: string;
  }>();
  const archive = legacy === "yes";
  const { facts, loaded, error, incomplete, owner } = useFitness(archive);
  const {
    prefs: { units },
  } = usePreferences();
  const [type, setType] = useState<"All" | "Run" | "Walk">("All");
  const [sort, setSort] = useState<HistorySort>("Newest");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(15);
  const [dates, setDates] = useState({ from: "", through: "" });
  const [applied, setApplied] = useState(dates);
  const [showDates, setShowDates] = useState(false);
  const [dateError, setDateError] = useState(false);
  useEffect(() => {
    if (!date || !validHistoryRange(date, date)) return;
    const next = { from: date, through: date };
    setDates(next);
    setApplied(next);
    setLimit(15);
    setShowDates(true);
  }, [date]);
  const filtered = filterActivities(facts, {
    ...applied,
    mode: type,
    sort,
    query,
  });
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
              values={["Newest", "Oldest", "Distance", "Duration"]}
              value={sort}
              onChange={setSort}
            />
            <Button
              label={showDates ? "Hide date filters" : "Date range"}
              secondary
              onPress={() => setShowDates(!showDates)}
            />
            {showDates && (
              <>
                <Field
                  value={dates.from}
                  onChangeText={(from) => setDates({ ...dates, from })}
                  accessibilityLabel="From date"
                  placeholder="From YYYY-MM-DD"
                  autoCapitalize="none"
                  maxLength={10}
                />
                <Field
                  value={dates.through}
                  onChangeText={(through) => setDates({ ...dates, through })}
                  accessibilityLabel="Through date"
                  placeholder="Through YYYY-MM-DD"
                  autoCapitalize="none"
                  maxLength={10}
                />
                {dateError && (
                  <Label>Enter valid dates in order using YYYY-MM-DD.</Label>
                )}
                <Button
                  label="Apply dates"
                  secondary
                  onPress={() => {
                    if (!validHistoryRange(dates.from, dates.through)) {
                      setDateError(true);
                      return;
                    }
                    setDateError(false);
                    setApplied(dates);
                    setLimit(15);
                  }}
                />
                <Button
                  label="Clear dates"
                  secondary
                  onPress={() => {
                    const empty = { from: "", through: "" };
                    setDates(empty);
                    setApplied(empty);
                    setDateError(false);
                    setLimit(15);
                    router.setParams({ date: undefined });
                  }}
                />
              </>
            )}
            {incomplete && (
              <Label>Some saved activities couldn’t be read. Their records are still on this device.</Label>
            )}
            {error ? (
              <Label>Could not load activities.</Label>
            ) : !loaded ? (
              <Label>Loading activities…</Label>
            ) : !filtered.length && incomplete && !facts.length ? null : !filtered.length ? (
              <Label>
                {facts.length
                  ? "No activities match these filters."
                  : archive
                    ? "There are no older unassigned activities in this archive."
                    : "No activities were saved for this profile on this device."}
              </Label>
            ) : (
              filtered.slice(0, limit).map((item) => {
                const month = new Date(item.a.started).toLocaleDateString(
                  undefined,
                  { month: "long", year: "numeric" },
                );
                const heading =
                  (sort === "Newest" || sort === "Oldest") && month !== group;
                group = month;
                return heading ? (
                  <Section key={item.a.id} title={month}>
                    <ActivityRow item={item} units={units} archive={archive} />
                  </Section>
                ) : (
                  <ActivityRow
                    key={item.a.id}
                    item={item}
                    units={units}
                    archive={archive}
                  />
                );
              })
            )}
            {loaded && !archive && !error && !incomplete && owner && !facts.length && (
              <Label>
                Open history on the device and account that recorded the activity.
                Guest recordings are in guest history. Older recordings without
                an account are in the guest device archive.
              </Label>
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
