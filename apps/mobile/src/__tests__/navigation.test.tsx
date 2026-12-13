import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { router } from "expo-router";
import NotFound from "../../app/+not-found";
import { Dock } from "../Dock";
import { SessionProvider } from "../session";
import { screens } from "../routes";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 24 }),
}));
jest.mock("expo-haptics", () => ({ selectionAsync: () => Promise.resolve() }));
jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));

test("an invalid route returns to the labeled Home destination", () => {
  const view = render(<NotFound />);
  fireEvent.press(view.getByRole("button", { name: "Back to Home" }));
  expect(router.replace).toHaveBeenCalledWith("/(tabs)");
});

test("all six dock destinations navigate and announce selection", () => {
  const navigate = jest.fn();
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const props = {
    state: {
      index: 0,
      routes: ["index", "explore", "arena", "go", "crew", "you"].map(
        (name) => ({
          name,
          key: name,
        }),
      ),
    },
    navigation: { navigate, emit },
    descriptors: {},
  } as unknown as BottomTabBarProps;
  const view = render(
    <SessionProvider>
      <Dock {...props} />
    </SessionProvider>,
  );
  for (const [label, route] of [
    ["Home", "index"],
    ["Explore", "explore"],
    ["Arena", "arena"],
    ["Crew", "crew"],
    ["You", "you"],
  ]) {
    fireEvent.press(view.getByRole("tab", { name: label }));
    if (route === "index") expect(navigate).not.toHaveBeenCalled();
    else expect(navigate).toHaveBeenLastCalledWith(route);
  }
  fireEvent.press(view.getByRole("button", { name: "GO" }));
  expect(navigate).toHaveBeenLastCalledWith("go");
  expect(
    view.getByRole("tab", { name: "Home" }).props.accessibilityState.selected,
  ).toBe(true);
});

test("prevented tab events do not navigate", () => {
  const navigate = jest.fn();
  const props = {
    state: { index: 0, routes: [{ name: "index", key: "index" }] },
    navigation: { navigate, emit: () => ({ defaultPrevented: true }) },
    descriptors: {},
  } as unknown as BottomTabBarProps;
  const view = render(
    <SessionProvider>
      <Dock {...props} />
    </SessionProvider>,
  );
  fireEvent.press(view.getByRole("tab", { name: "Home" }));
  expect(navigate).not.toHaveBeenCalled();
});

test("recording and result routes remain explicit planned states", () => {
  expect(screens["active-run"].phase).toBe("P05");
  expect(screens["capture-result"].detail).toContain("confirmed server event");
});
