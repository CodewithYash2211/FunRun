import React, { useRef } from "react";
import { Platform, Pressable, ScrollView, View, StyleSheet } from "react-native";
import { router, usePathname } from "expo-router";
import { BlurTargetView, BlurView } from "expo-blur";
import { BrandLogo } from "../../src/BrandLogo";
import { Icon, Label } from "../../src/ui";
import { tokens, glass } from "../../src/theme";
import { useColors, useGlassColors, useLightAppearance } from "../../src/appearance";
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
  const light = useLightAppearance();
  const backdrop = useRef<View>(null);
  const blur = usePathname() === "/" &&
    (Platform.OS !== "android" || Number(Platform.Version) >= 31);
  const Backdrop = blur ? BlurTargetView : View;
  const { facts, loaded, error, owner } = useFitness();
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
  const available = loaded && !error;
  const text = { fontSize: 12, color: c.secondary };
  const title = {
    fontFamily: tokens.font.display,
    fontSize: 19,
    lineHeight: 25,
  };
  const gc = useGlassColors();
  const styles = StyleSheet.create({
    glassCard: {
      borderRadius: tokens.radius.card,
      borderWidth: 1,
      borderColor: gc.glassBorder,
      backgroundColor: gc.glassPrimary,
      padding: 16,
      gap: 10,
      overflow: "hidden",
    },
    elevatedCard: {
      borderRadius: tokens.radius.card,
      borderWidth: 1,
      borderColor: gc.glassBorder,
      backgroundColor: gc.glassElevated,
      paddingHorizontal: 14,
      paddingVertical: 8,
      gap: 2,
      overflow: "hidden",
    },
    specularOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: "50%",
      borderRadius: tokens.radius.card,
      pointerEvents: "none",
    },
    ambientBlob: {
      position: "absolute",
      borderRadius: 999,
      opacity: 0.25,
      pointerEvents: "none",
    },
  });
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.ink }}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: 24,
        gap: 14,
      }}
    >
      <Backdrop ref={backdrop} pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}>
        <View style={[styles.ambientBlob, { width: 180, height: 180, top: 65, left: -20, backgroundColor: c.lime }]} />
        <View style={[styles.ambientBlob, { width: 120, height: 120, top: 120, right: -30, backgroundColor: c.aqua }]} />
      </Backdrop>
      <View style={{ height: 100 }} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 50,
        }}
      >
        <BrandLogo width={118} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <IconAction
            label="Notifications"
            icon="bell"
            onPress={() => router.push("/notifications")}
          />
          <Avatar
            athlete={owner ?? undefined}
            name={name}
            size={38}
            viewable={false}
            onFallbackPress={() => router.navigate("/(tabs)/you")}
          />
        </View>
      </View>
      <Label
        accessibilityRole="header"
        style={{ ...title, fontSize: 22, lineHeight: 28 }}
      >
        {name ? "Hi, " + name : "Welcome to FunRun"}
      </Label>
      <View style={styles.glassCard}>
        {blur && (
          <BlurView
            testID="weekly-glass-blur"
            accessibilityElementsHidden
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            tint={light ? "light" : "dark"}
            intensity={glass.backdrop.blur}
            blurTarget={backdrop}
            blurMethod="dimezisBlurViewSdk31Plus"
          />
        )}
        <View style={[styles.specularOverlay, { backgroundColor: "rgba(255,255,255,0.12)" }]} />
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 4,
          }}
        >
          <Label accessibilityRole="header" style={title}>
            This week
          </Label>
          <Label style={text}>{week.dateLabel}</Label>
        </View>
        <View>
          <Label
            accessibilityLabel={
              available
                ? "Distance " + distanceLabel(week.distance, units)
                : "Distance unavailable"
            }
            adjustsFontSizeToFit
            numberOfLines={1}
            style={{
              fontFamily: tokens.font.display,
              fontSize: 48,
              lineHeight: 54,
              color: c.lime,
              fontVariant: ["tabular-nums"],
            }}
          >
            {available ? distanceLabel(week.distance, units) : "—"}
          </Label>
          <Label style={text}>Distance</Label>
        </View>
        <Bars values={week.series} units={units} />
        <View
          style={{
            flexDirection: "row",
            paddingTop: 8,
            borderTopWidth: 1,
            borderColor: gc.glassBorder,
            gap: 8,
          }}
        >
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
                " " +
                (week.currentStreak === 1 ? "day" : "days"),
            ],
          ].map(([label, value]) => (
            <View key={label} style={{ flex: 1, gap: 1 }}>
              <Label
                style={{
                  fontFamily: tokens.font.strong,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {available ? value : "—"}
              </Label>
              <Label style={text}>{label}</Label>
            </View>
          ))}
        </View>
        {!available && (
          <Label style={text}>
            {error
              ? "Activity totals couldn’t be loaded."
              : "Loading your activity…"}
          </Label>
        )}
      </View>
      {available && !facts.length && (
        <View
          style={{
            borderLeftWidth: 3,
            borderColor: c.lime,
            paddingLeft: 12,
            gap: 4,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="go" color={c.lime} />
            <Label accessibilityRole="header" style={title}>
              Your first run starts here
            </Label>
          </View>
          <Label style={text}>
            Choose a run or walk and save your first activity.
          </Label>
          <View style={{ alignSelf: "flex-start" }}>
            <CompactAction
              label="Start Run"
              onPress={() => router.navigate("/(tabs)/go")}
            />
          </View>
        </View>
      )}
      {!!week.count && (
        <View style={{ gap: 4 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Label accessibilityRole="header" style={title}>
              Insights
            </Label>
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
          <Label style={text}>
            {week.activeDays} active {week.activeDays === 1 ? "day" : "days"}{" "}
            this week
            {longest > 0
              ? " · Longest activity " + distanceLabel(longest, units)
              : ""}
          </Label>
        </View>
      )}
      <View style={styles.elevatedCard}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="arena" color={c.lime} />
            <Label accessibilityRole="header" style={title}>
              Your ground
            </Label>
          </View>
          <CompactAction
            label="Explore"
            onPress={() => router.navigate("/(tabs)/explore")}
          />
        </View>
        {home ? (
          <>
            <Label style={{ fontFamily: tokens.font.strong }}>
              {home.stats.count}{" "}
              {home.stats.count === 1 ? "territory" : "territories"} ·{" "}
              {formatArea(home.stats.areaM2, units)}
            </Label>
            {!home.stats.count && (
              <Label style={text}>
                Enable capture in GO to claim unowned ground along a measured
                route.
              </Label>
            )}
            {!!groundError && (
              <Label style={text}>
                Showing your last loaded territory totals.
              </Label>
            )}
            {defense && (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.navigate("/(tabs)/arena")}
                style={{ minHeight: 44, justifyContent: "center" }}
              >
                <Label style={{ color: c.violet }}>
                  Under attack · {defense.name}
                </Label>
              </Pressable>
            )}
          </>
        ) : (
          <Label style={text}>
            {owner
              ? groundError
                ? "Territory totals are currently unavailable."
                : "Loading territory totals…"
              : "Sign in to claim and defend territory."}
          </Label>
        )}
      </View>
      <View style={{ gap: 3 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Label accessibilityRole="header" style={title}>
            Recent activities
          </Label>
          <CompactAction
            label="View All"
            onPress={() => router.push("/local-history")}
          />
        </View>
        {facts.slice(0, 3).map((item) => (
          <ActivityRow key={item.a.id} item={item} units={units} />
        ))}
        {available && !facts.length && (
          <Label style={text}>
            Saved runs and walks will appear here with route previews.
          </Label>
        )}
      </View>
      {!!social?.feed.length && (
        <View style={{ gap: 3 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Label accessibilityRole="header" style={title}>
              Friends
            </Label>
            <CompactAction
              label="Open Crew"
              onPress={() => router.navigate("/(tabs)/crew")}
            />
          </View>
          {social.feed.slice(0, 2).map((item) => (
            <Label key={item.actor + ":" + item.id} style={text}>
              {item.name} · {item.title} · {distanceLabel(item.distance, units)}
            </Label>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
