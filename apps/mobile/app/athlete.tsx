import React from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColors } from "../src/appearance";
import { Notice, SectionTitle, Surface } from "../src/consumer";
import { usePreferences } from "../src/fitness/preferences";
import { Avatar, IconAction } from "../src/fitness/ui";
import { useSocial } from "../src/social/context";
import { athleteLabel, SharedActivity } from "../src/social/presentation";
import { Label, Page } from "../src/ui";

export default function AthleteProfile() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { social } = useSocial();
  const {
    prefs: { units },
  } = usePreferences();
  const athlete = social?.friends.find((person) => person.id === id);
  const shared =
    athlete?.state === "accepted"
      ? (social?.feed.filter((entry) => entry.actor === athlete.id) ?? [])
      : [];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Page
        compact
        title={athlete?.name ?? "Athlete"}
        action={
          <IconAction
            label="Back"
            icon="back"
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace("/(tabs)/crew")
            }
          />
        }
      >
        {athlete ? (
          <>
            <Surface>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 14 }}
              >
                <Avatar athlete={athlete.id} name={athlete.name} size={68} />
                <View style={{ flex: 1 }}>
                  <Label>{athleteLabel(athlete.username)}</Label>
                  <Label style={{ color: c.lime }}>
                    {athlete.state === "accepted"
                      ? "Friend"
                      : athlete.state === "incoming"
                        ? "Incoming request"
                        : "Request sent"}
                  </Label>
                </View>
              </View>
              {!!athlete.bio && <Label>{athlete.bio}</Label>}
            </Surface>
            {athlete.state === "accepted" && (
              <>
                <SectionTitle title="Shared activities" />
                {shared.length ? (
                  shared.map((entry) => (
                    <SharedActivity
                      key={entry.id}
                      entry={entry}
                      units={units}
                    />
                  ))
                ) : (
                  <Notice icon="pulse" title="No shared activities" />
                )}
              </>
            )}
          </>
        ) : (
          <Notice
            title="Profile unavailable"
            detail="Open an athlete from your Crew connections."
          />
        )}
      </Page>
    </SafeAreaView>
  );
}
