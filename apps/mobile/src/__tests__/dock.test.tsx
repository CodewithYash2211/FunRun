import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Dock } from "../Dock";
import { SessionProvider } from "../session";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 24 }),
}));
jest.mock("expo-haptics", () => ({ selectionAsync: () => Promise.resolve() }));

function renderDock(defaultPrevented = false, index = 0) {
  const navigate = jest.fn();
  const emit = jest.fn(() => ({ type: "tabPress", defaultPrevented }));
  const props = {
    state: {
      index,
      routes: ["index", "explore", "arena", "go", "crew", "you"].map(
        (name) => ({ name, key: name }),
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
  return { ...view, navigate };
}

describe("Dock", () => {
  test("renders six tab destinations", () => {
    const view = renderDock();
    expect(view.getByRole("tab", { name: "Home" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "Explore" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "Arena" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "Crew" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "You" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "GO" })).toBeTruthy();
  });

  test("navigates on tab press", () => {
    const view = renderDock();
    fireEvent.press(view.getByRole("tab", { name: "Explore" }));
    expect(view.navigate).toHaveBeenCalledWith("explore");
  });

  test("does not navigate when already active", () => {
    const view = renderDock();
    fireEvent.press(view.getByRole("tab", { name: "Home" }));
    expect(view.navigate).not.toHaveBeenCalled();
  });

  test("does not navigate when event is prevented", () => {
    const view = renderDock(true);
    fireEvent.press(view.getByRole("tab", { name: "Arena" }));
    expect(view.navigate).not.toHaveBeenCalled();
  });

  test("announces GO as selected when active", () => {
    const view = renderDock(false, 3);
    expect(view.getByRole("tab", { name: "GO", selected: true })).toBeTruthy();
  });

  test("marks the active tab as selected", () => {
    const view = renderDock();
    const homeTab = view.getByRole("tab", { name: "Home" });
    expect(homeTab.props.accessibilityState.selected).toBe(true);
  });
});
