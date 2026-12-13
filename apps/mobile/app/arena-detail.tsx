import React from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGame } from "../src/demo/context";
import { useSession } from "../src/session";
import { Button, Page, Label } from "../src/ui";
import { defaultRules } from "@funrun/shared";
import { useColors } from "../src/appearance";
export default function Detail() {
  const [s, d] = useGame();
  const { demo } = useSession();
  const c = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
      <Page eyebrow="ARENA / DEMO BATTLE" title="The grove">
        {demo && (
          <>
            <Label>Mira challenges Practice runner</Label>
            <Label>
              {s.defense} · {defaultRules.defenseWindowHours}h simulated defense
              window
            </Label>
            <Label>
              {defaultRules.defenseDistanceM / 1000} km and eligible coverage.
              Successful defense activates a practice shield. No cooldown in
              this fixture.
            </Label>
            {s.defense === "incoming" && (
              <>
                <Button
                  label="Prepare defense"
                  onPress={() =>
                    router.replace({
                      pathname: "/(tabs)/go",
                      params: { territory: "demo-grove" },
                    })
                  }
                />
                <Button
                  secondary
                  label="Simulate deadline expiry"
                  onPress={() => d({ type: "expire" })}
                />
              </>
            )}
          </>
        )}
        <Button
          secondary
          label="Back to Arena"
          onPress={() => router.replace("/(tabs)/arena")}
        />
      </Page>
    </SafeAreaView>
  );
}
