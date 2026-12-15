import React, { useRef, useState } from "react";
import { router } from "expo-router";
import { Modal, View, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useReducedMotion } from "react-native-reanimated";
import { useColors } from "../../src/appearance";
import {
  Notice,
  Row,
  SectionTitle,
  Segmented,
  Surface,
} from "../../src/consumer";
import { Avatar, CompactAction, Field, IconAction } from "../../src/fitness/ui";
import { usePreferences } from "../../src/fitness/preferences";
import { useReduceMotion } from "../../src/session";
import { Button, Label, Page } from "../../src/ui";
import {
  SharedActivity,
  athleteLabel,
  openAthlete,
} from "../../src/social/presentation";
import {
  useSocial,
  type Athlete,
  type Connection,
  type FriendAction,
} from "../../src/social/context";

const sections = ["Feed", "Friends", "Requests"] as const;

export default function Crew() {
  const c = useColors();
  const reduced = useReduceMotion();
  const systemReduced = useReducedMotion();
  const { enabled, social, error, search, friend, refresh } = useSocial();
  const {
    prefs: { units },
  } = usePreferences();
  const [section, select] = useState<(typeof sections)[number]>("Feed");
  const [searching, showSearch] = useState(false);
  const [username, setUsername] = useState("");
  const [found, setFound] = useState<{
    owner: string;
    athlete: Athlete | null;
  }>();
  const [menu, setMenu] = useState<{
    id: string;
    confirm?: "remove" | "block";
  }>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const searchRequest = useRef(0);
  const result =
    found?.owner === social?.profile.id ? found?.athlete : undefined;
  const selected =
    social?.friends.find((f) => f.id === menu?.id) ??
    (result?.id === menu?.id ? result : undefined);
  const existing = social?.friends.find((f) => f.id === result?.id);
  const friends = social?.friends.filter((f) => f.state === "accepted") ?? [];
  const incoming = social?.friends.filter((f) => f.state === "incoming") ?? [];
  const outgoing = social?.friends.filter((f) => f.state === "outgoing") ?? [];
  const run = async (work: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setMessage("");
    try {
      await work();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not complete this action.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };
  const perform = (id: string, action: FriendAction) =>
    void run(async () => {
      await friend(id, action);
      setMenu(undefined);
      if (action === "block") setFound(undefined);
    });
  const closeSearch = () => {
    searchRequest.current++;
    showSearch(false);
    setMenu(undefined);
    setMessage("");
  };
  const lookup = () =>
    void run(async () => {
      const owner = social?.profile.id;
      if (!owner) return;
      const id = ++searchRequest.current;
      setFound(undefined);
      const athlete = await search(username);
      if (id === searchRequest.current) setFound({ owner, athlete });
    });
  const userRow = (f: Connection, request: boolean) => (
    <View key={f.id} style={{ gap: 2, paddingVertical: 7 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
        <Avatar athlete={f.id} name={f.name} size={42} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Row
            title={f.name}
            detail={athleteLabel(f.username)}
            onPress={() => openAthlete(f.id)}
          />
        </View>
        <IconAction
          label={"Friend options for " + f.name}
          icon="more"
          onPress={() => setMenu({ id: f.id })}
        />
      </View>
      {request && (
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", marginLeft: 50 }}
        >
          {f.state === "incoming" ? (
            <>
              <CompactAction
                label="Accept request"
                disabled={busy}
                onPress={() => perform(f.id, "accept")}
              />
              <CompactAction
                label="Decline request"
                secondary
                disabled={busy}
                onPress={() => perform(f.id, "decline")}
              />
            </>
          ) : (
            <CompactAction
              label="Cancel request"
              secondary
              disabled={busy}
              onPress={() => perform(f.id, "cancel")}
            />
          )}
        </View>
      )}
    </View>
  );
  return (
    <Page
      title="Crew"
      compact
      glass
      action={
        enabled ? (
          <IconAction
            label="Add friend"
            icon="plus"
            onPress={() => {
              showSearch(true);
              setMessage("");
            }}
          />
        ) : undefined
      }
    >
      {!enabled ? (
        <>
          <Notice
            icon="crew"
            title="Run together"
            detail="Sign in to find friends and see their shared activities."
          />
          <Button label="Sign in" onPress={() => router.push("/account")} />
        </>
      ) : (
        <>
          <Segmented options={sections} value={section} onChange={select} />
          {error && (
            <>
              <Notice
                title="Crew is unavailable"
                detail={social ? "Showing the last loaded results." : undefined}
              />
              <CompactAction
                label="Try again"
                onPress={() => void refresh(true)}
              />
            </>
          )}
          {!!message && !searching && !menu && (
            <Label accessibilityLiveRegion="polite">{message}</Label>
          )}
          {!social && !error && (
            <ActivityIndicator
              accessibilityLabel="Loading Crew"
              color={c.lime}
            />
          )}
          {social &&
            section === "Feed" &&
            (social.feed.length ? (
              social.feed.map((entry) => (
                <SharedActivity
                  key={entry.actor + ":" + entry.id}
                  entry={entry}
                  units={units}
                  profileLink={friends.some((f) => f.id === entry.actor)}
                />
              ))
            ) : (
              <Notice
                icon="pulse"
                title="No shared activities yet"
                detail="Activities your friends share will appear here."
              />
            ))}
          {social && section === "Friends" && (
            <>
              <SectionTitle
                title="Friends"
                detail={String(friends.length)}
                action={
                  <CompactAction
                    label="Add friend"
                    onPress={() => showSearch(true)}
                  />
                }
              />
              {friends.length ? (
                friends.map((f) => userRow(f, false))
              ) : (
                <Notice
                  icon="crew"
                  title="No friends yet"
                  detail="Add someone by their exact username."
                />
              )}
            </>
          )}
          {social && section === "Requests" && (
            <>
              <SectionTitle title="Incoming requests" />
              {incoming.length ? (
                incoming.map((f) => userRow(f, true))
              ) : (
                <Notice title="No incoming requests" />
              )}
              <SectionTitle title="Outgoing requests" />
              {outgoing.length ? (
                outgoing.map((f) => userRow(f, true))
              ) : (
                <Notice title="No outgoing requests" />
              )}
            </>
          )}
        </>
      )}
      {enabled && searching && (
        <Modal
          animationType={reduced || systemReduced ? "none" : "slide"}
          onRequestClose={closeSearch}
        >
          <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
            <Page
              compact
              title="Add a friend"
              action={
                <IconAction
                  label="Close athlete search"
                  icon="close"
                  onPress={closeSearch}
                />
              }
            >
              <Surface>
                <Field
                  value={username}
                  onChangeText={(value) => {
                    searchRequest.current++;
                    setUsername(value);
                    setFound(undefined);
                  }}
                  placeholder="Exact username"
                  accessibilityLabel="Exact username"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  onSubmitEditing={() => {
                    if (username.trim()) lookup();
                  }}
                />
                <Button
                  label="Search"
                  loading={busy && !menu}
                  disabled={!username.trim() || !social}
                  onPress={lookup}
                />
              </Surface>
              {result === null && (
                <Notice
                  title="No athlete found"
                  detail="Check the username and try again."
                />
              )}
              {result && (
                <Surface>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Avatar athlete={result.id} name={result.name} />
                    <View style={{ flex: 1 }}>
                      <Label>{result.name}</Label>
                      <Label style={{ color: c.secondary }}>
                        {athleteLabel(result.username)}
                      </Label>
                    </View>
                    <IconAction
                      label="Athlete options"
                      icon="more"
                      onPress={() => setMenu({ id: result.id })}
                    />
                  </View>
                  {!!result.bio && <Label>{result.bio}</Label>}
                  {existing ? (
                    <Label>
                      {existing.state === "accepted"
                        ? "Friends"
                        : existing.state === "incoming"
                          ? "Incoming request"
                          : "Request sent"}
                    </Label>
                  ) : (
                    result.requests && (
                      <CompactAction
                        label="Send friend request"
                        disabled={busy}
                        onPress={() => perform(result.id, "send")}
                      />
                    )
                  )}
                </Surface>
              )}
              {!!message && (
                <Label accessibilityLiveRegion="polite">{message}</Label>
              )}
              {menu && selected && (
                <Surface>
                  <SectionTitle title={selected.name} />
                  {menu.confirm === "block" ? (
                    <>
                      <Label>
                        Block this athlete and remove any existing connection?
                      </Label>
                      <Button
                        label="Confirm block"
                        destructive
                        loading={busy}
                        onPress={() => perform(selected.id, "block")}
                      />
                    </>
                  ) : (
                    <Row
                      icon="lock"
                      title="Block athlete"
                      onPress={() =>
                        setMenu({ id: selected.id, confirm: "block" })
                      }
                    />
                  )}
                  <CompactAction
                    label="Cancel"
                    secondary
                    onPress={() => setMenu(undefined)}
                  />
                </Surface>
              )}
            </Page>
          </SafeAreaView>
        </Modal>
      )}
      {enabled && !searching && menu && selected && (
        <Modal
          transparent
          animationType={reduced || systemReduced ? "none" : "fade"}
          onRequestClose={() => setMenu(undefined)}
        >
          <SafeAreaView
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: "rgba(0,0,0,0.55)",
              padding: 14,
            }}
          >
            <Surface style={{ padding: 16 }}>
              <View accessibilityViewIsModal style={{ gap: 6 }}>
                <SectionTitle title={selected.name} />
                {menu.confirm ? (
                  <>
                    <Label>
                      {menu.confirm === "block"
                        ? "Block this athlete and remove any existing connection?"
                        : "Remove this friend? You can send another request later."}
                    </Label>
                    <Button
                      label={
                        menu.confirm === "block"
                          ? "Confirm block"
                          : "Confirm remove"
                      }
                      destructive
                      loading={busy}
                      onPress={() => perform(selected.id, menu.confirm!)}
                    />
                  </>
                ) : (
                  <>
                    <Row
                      icon="you"
                      title="View profile"
                      onPress={() => {
                        setMenu(undefined);
                        openAthlete(selected.id);
                      }}
                    />
                    {friends.some((f) => f.id === selected.id) && (
                      <Row
                        icon="close"
                        title="Remove friend"
                        onPress={() =>
                          setMenu({ id: selected.id, confirm: "remove" })
                        }
                      />
                    )}
                    <Row
                      icon="lock"
                      title="Block athlete"
                      onPress={() =>
                        setMenu({ id: selected.id, confirm: "block" })
                      }
                    />
                  </>
                )}
                {!!message && (
                  <Label accessibilityLiveRegion="polite">{message}</Label>
                )}
                <CompactAction
                  label="Cancel"
                  secondary
                  onPress={() => setMenu(undefined)}
                />
              </View>
            </Surface>
          </SafeAreaView>
        </Modal>
      )}
    </Page>
  );
}
