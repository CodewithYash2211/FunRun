import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, Label, Page } from "../../src/ui";
import { useSession } from "../../src/session";
import { useConquest } from "../../src/conquest/context";
import { TerritoryCollection } from "../../src/conquest/TerritoryCollection";
import { Notice, SectionTitle, Segmented, Surface } from "../../src/consumer";
import { CompactAction } from "../../src/fitness/ui";
import { useFitness } from "../../src/fitness/use-fitness";
import { usePreferences } from "../../src/fitness/preferences";
import { useProfile } from "../../src/fitness/use-profile";
import { ActivityRow, Avatar, IconAction, Metric } from "../../src/fitness/ui";
import { Analytics } from "../../src/fitness/Analytics";
import { distanceLabel, totals } from "../../src/fitness/model";
import { clock } from "../../src/running/model";
import { useAchievements, Badge } from "../../src/fitness/achievements";
import { useSocial } from "../../src/social/context";

export default function You() {
  const { demo } = useSession();
  const profile = useProfile();
  const { owner, facts, loaded, error, incomplete } = useFitness();
  const {
    prefs: { units },
  } = usePreferences();
  const { home } = useConquest();
  const { social } = useSocial();
  const achievements = useAchievements(facts);
  const earned = achievements
    .filter((a) => a.date)
    .sort((a, b) => (b.date ?? 0) - (a.date ?? 0));
  const [tab, setTab] = useState<"Activities" | "Stats" | "Territories">(
    "Activities",
  );
  const { section } = useLocalSearchParams<{ section?: string }>();
  useEffect(() => {
    if (section === "Stats") {
      setTab("Stats");
      router.setParams({ section: undefined });
    }
  }, [section]);
  const all = totals(facts);
  return (
    <Page
      title="You"
      compact
      glass
      action={
        <IconAction
          label="Settings"
          icon="settings"
          onPress={() => router.push("/settings")}
        />
      }
    >
      <Surface raised style={{ padding: 13 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar
            athlete={owner ?? undefined}
            name={social?.profile.name ?? profile?.name}
            size={62}
          />
          <View style={{ flex: 1 }}>
            <Label style={{ fontSize: 22 }}>
              {demo
                ? "Practice athlete"
                : (social?.profile.name ??
                  profile?.name ??
                  (owner ? "Your athlete profile" : "Guest athlete"))}
            </Label>
            {social?.profile.username && (
              <Label>@{social.profile.username}</Label>
            )}
            {social?.profile.bio ? <Label>{social.profile.bio}</Label> : null}
            {profile?.created ? (
              <Label>
                Member since{" "}
                {new Date(profile.created).toLocaleDateString(undefined, {
                  month: "long",
                  year: "numeric",
                })}
              </Label>
            ) : null}
          </View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {loaded && !error && (!incomplete || facts.length > 0) && (
            <>
              <Metric value={String(all.count)} label="Activities" />
              <Metric
                value={distanceLabel(all.distance, units)}
                label="Distance"
              />
              <Metric value={clock(all.moving)} label="Moving time" />
            </>
          )}
        </View>
        {(error || incomplete) && (
          <Label>
            {error
              ? "Activity totals are unavailable."
              : "Some saved activities couldn’t be read. Totals may be incomplete."}
          </Label>
        )}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {social && (
            <CompactAction
              label={
                String(
                  social.friends.filter((f) => f.state === "accepted").length,
                ) + " friends"
              }
              onPress={() => router.navigate("/(tabs)/crew")}
            />
          )}
          {owner && !demo && (
            <CompactAction
              label="Edit profile"
              onPress={() => router.push("/edit-profile")}
            />
          )}
          {!owner && !demo && (
            <CompactAction
              label="Sign in"
              onPress={() => router.push("/account")}
            />
          )}
        </View>
      </Surface>
      <Segmented
        options={["Activities", "Stats", "Territories"]}
        value={tab}
        onChange={setTab}
      />
      {tab === "Activities" && (
        <>
          {facts.slice(0, 6).map((item) => (
            <ActivityRow key={item.a.id} item={item} units={units} />
          ))}
          {loaded && !error && !incomplete && !facts.length && (
            <Label>No saved activities for this profile on this device.</Label>
          )}
          <Button
            secondary
            label="View activity history"
            onPress={() => router.push("/local-history")}
          />
        </>
      )}
      {tab === "Stats" &&
        (error || (incomplete && !facts.length) ? (
          <Notice icon="info" title="Local statistics are unavailable" />
        ) : (
          <Analytics
            facts={facts}
            units={units}
            largest={social?.competitive.largest ?? undefined}
            goalsAvailable={!demo}
          />
        ))}
      {tab === "Territories" &&
        (home ? (
          <TerritoryCollection home={home} />
        ) : (
          <Notice
            icon="explore"
            title={
              owner
                ? "Territory results unavailable"
                : "Sign in to claim territory"
            }
          />
        ))}
      {tab === "Activities" && (
        <>
          <SectionTitle
            title="Achievements"
            action={
              <CompactAction
                label="View achievements"
                onPress={() => router.push("/achievements")}
              />
            }
          />
          {earned.slice(0, 2).map((badge) => (
            <Badge badge={badge} key={badge.id} />
          ))}
          {!earned.length && (
            <Notice
              icon="trophy"
              title="Save an activity to start earning badges"
            />
          )}
        </>
      )}
    </Page>
  );
}
