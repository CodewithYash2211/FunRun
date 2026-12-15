import React from "react";
import { Pressable, ScrollView, View, StyleSheet } from "react-native";
import { router } from "expo-router";
import { BrandLogo } from "../../src/BrandLogo";
import { Icon, Label } from "../../src/ui";
import { tokens } from "../../src/theme";
import { useColors } from "../../src/appearance";
import { GlassSheen } from "../../src/GlassSheen";
import { Surface } from "../../src/consumer";
import { useConquest } from "../../src/conquest/context";
import { formatArea } from "../../src/conquest/geometry";
import { useProfile } from "../../src/fitness/use-profile";
import { useFitness } from "../../src/fitness/use-fitness";
import { usePreferences } from "../../src/fitness/preferences";
import {
  ActivityRow,
  Avatar,
  Bars,
  CompactAction,
  IconAction,
} from "../../src/fitness/ui";
import { distanceLabel, fitness } from "../../src/fitness/model";
import { useSocial } from "../../src/social/context";
import { clock } from "../../src/running/model";

export default function Home() {
  const c = useColors();
  const { facts, loaded, error, incomplete, owner } = useFitness();
  const {
    prefs: { units },
  } = usePreferences();
  const profile = useProfile();
  const { home, error: groundError } = useConquest();
  const { social } = useSocial();
  const name = social?.profile.name ?? profile?.name;
  const week = fitness(facts, "Week");
  const longest = week.selected.reduce(
    (max, { m }) => Math.max(max, m.distance),
    0,
  );
  const defense = home?.challenges.find(
    (t) => t.mine && t.state === "contested",
  );
  const available = loaded && !error && (!incomplete || facts.length > 0);
  const textStyle = { color: c.secondary, fontSize: 13, lineHeight: 19 };
  const headingStyle = styles.sectionTitle;

  const dashboard = (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.content}
    >
      <View>
        <View style={styles.heroTop}>
          <BrandLogo width={160} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <IconAction
              icon="bell"
              label="Notifications"
              onPress={() => router.push("/notifications")}
            />
            <Avatar
              athlete={owner ?? undefined}
              name={name}
              size={32}
              viewable={false}
              onFallbackPress={() => router.navigate("/(tabs)/you")}
            />
          </View>
        </View>
        <Label accessibilityRole="header" style={styles.greeting}>
          {name ? "Hi, " + name : "Welcome to FunRun"}
        </Label>
      </View>

      <Surface raised>
        <View style={styles.sectionHeader}>
          <Label accessibilityRole="header" style={headingStyle}>
            This week
          </Label>
          <Label style={textStyle}>{week.dateLabel}</Label>
        </View>
        <View>
          <Label
            accessibilityLabel={
              available
                ? "Distance " + distanceLabel(week.distance, units)
                : "Distance unavailable"
            }
            style={[styles.distance, { color: c.lime }]}
          >
            {available ? distanceLabel(week.distance, units) : "—"}
          </Label>
          <Label style={textStyle}>Total distance</Label>
        </View>
        {available ? (
          <Bars values={week.series} units={units} />
        ) : (
          <Label style={textStyle}>
            {error || incomplete
              ? "Activity totals couldn’t be loaded."
              : "Loading your activity…"}
          </Label>
        )}
        {available && incomplete && (
          <Label style={textStyle}>Some saved activities couldn’t be read.</Label>
        )}
        <View style={styles.metrics}>
          {[
            [
              "Moving time",
              week.moving >= 60
                ? clock(week.moving)
                : week.moving > 0
                  ? Math.floor(week.moving) + " sec"
                  : "0 min",
            ],
            ["Activities", String(week.count)],
            [
              "Current streak",
              week.currentStreak +
                (week.currentStreak === 1 ? " day" : " days"),
            ],
          ].map(([label, value]) => (
            <View key={label} style={styles.metric}>
              <Label style={styles.metricValue}>
                {available ? value : "—"}
              </Label>
              <Label style={textStyle}>{label}</Label>
            </View>
          ))}
        </View>
      </Surface>
      {available && !facts.length && (
        <View style={styles.firstRun}>
          <Label accessibilityRole="header" style={headingStyle}>
            Your first run starts here
          </Label>
          <Label style={textStyle}>Record an outdoor run or walk.</Label>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate("/(tabs)/go")}
            style={({ pressed }) => [
              styles.firstRunAction,
              { backgroundColor: c.action, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Label style={{ color: c.onAccent, fontFamily: tokens.font.strong }}>
              Start Run
            </Label>
            <Icon name="arrow" color={c.onAccent} size={16} />
          </Pressable>
        </View>
      )}

      {/* Insights */}
      {available && week.count > 0 && (
        <Surface>
          <View style={styles.sectionHeader}>
            <Label style={headingStyle}>Insights</Label>
            <CompactAction
              label="View Stats"
              onPress={() =>
                router.navigate({
                  pathname: "/(tabs)/you",
                  params: { section: "Stats" },
                })
              }
            />
          </View>
          <Label style={[textStyle, styles.sectionBody]}>
            {week.activeDays} active {week.activeDays === 1 ? "day" : "days"}{" "}
            this week
            {longest > 0
              ? " · Longest activity " + distanceLabel(longest, units)
              : ""}
          </Label>
        </Surface>
      )}

      {/* Territory */}
      <Surface>
        <View style={styles.sectionHeader}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="arena" color={c.lime} size={18} />
            <Label style={headingStyle}>Your ground</Label>
          </View>
          <CompactAction
            label="Explore"
            onPress={() => router.navigate("/(tabs)/explore")}
          />
        </View>
        {home ? (
          <>
            <Label style={[styles.territoryCount, { color: c.ice }]}>
              {home.stats.count}{" "}
              {home.stats.count === 1 ? "territory" : "territories"} ·{" "}
              {formatArea(home.stats.areaM2, units)}
            </Label>
            {!home.stats.count && (
              <Label style={[textStyle, styles.sectionBody]}>
                Enable capture in GO to claim unowned ground along a measured
                route.
              </Label>
            )}
            {!!groundError && (
              <Label style={[textStyle, styles.sectionBody]}>
                Showing your last loaded territory totals.
              </Label>
            )}
            {defense && (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.navigate("/(tabs)/arena")}
                style={{ marginTop: 8 }}
              >
                <Label
                  style={{ color: c.violet, fontFamily: tokens.font.strong }}
                >
                  Under attack · {defense.name}
                </Label>
              </Pressable>
            )}
          </>
        ) : (
          <Label style={[textStyle, styles.sectionBody]}>
            {owner
              ? groundError
                ? "Territory totals are currently unavailable."
                : "Loading territory totals…"
              : "Sign in to claim and defend territory."}
          </Label>
        )}
      </Surface>

      {/* Recent activities */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Label style={headingStyle}>Recent activities</Label>
          <CompactAction
            label="View All"
            onPress={() => router.push("/local-history")}
          />
        </View>
        {facts.slice(0, 3).map((item) => (
          <ActivityRow key={item.a.id} item={item} units={units} />
        ))}
        {available && !facts.length && (
          <Label style={[textStyle, styles.sectionBody]}>
            Saved runs and walks will appear here with route previews.
          </Label>
        )}
      </View>

      {/* Friends feed */}
      {!!social?.feed.length && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Label style={headingStyle}>Friends</Label>
            <CompactAction
              label="Open Crew"
              onPress={() => router.navigate("/(tabs)/crew")}
            />
          </View>
          {social.feed.slice(0, 2).map((item) => (
            <Label
              key={item.actor + ":" + item.id}
              style={[textStyle, { marginBottom: 4 }]}
            >
              {item.name} · {item.title} · {distanceLabel(item.distance, units)}
            </Label>
          ))}
        </View>
      )}
    </ScrollView>
  );
  return (
    <View style={{ flex: 1, backgroundColor: c.ink }}>
      <GlassSheen variant="ambient" />
      {dashboard}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 14,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  greeting: {
    fontFamily: tokens.font.display,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  metrics: {
    paddingTop: 4,
    flexDirection: "row",
    gap: 8,
  },
  metric: {
    flex: 1,
  },
  distance: {
    fontFamily: tokens.font.display,
    fontSize: 38,
    lineHeight: 43,
    fontVariant: ["tabular-nums"],
  },
  metricValue: {
    fontFamily: tokens.font.strong,
  },
  section: {
    gap: 4,
  },
  firstRun: {
    gap: 4,
  },
  firstRunAction: {
    alignSelf: "flex-start",
    minHeight: 44,
    marginTop: 4,
    paddingHorizontal: 14,
    borderRadius: tokens.radius.button,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontFamily: tokens.font.display,
    fontSize: 17,
    lineHeight: 23,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    columnGap: 8,
  },
  sectionBody: {
    lineHeight: 18,
  },
  territoryCount: {
    fontFamily: tokens.font.strong,
    fontSize: 14,
  },
});
