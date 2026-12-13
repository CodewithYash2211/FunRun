import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Dock } from "../Dock";
import { SessionProvider } from "../session";

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 24 }),
}));
jest.mock("expo-haptics", () => ({ selectionAsync: () => Promise.resolve() }));

function makeProps(overrides?: Partial<BottomTabBarProps>): BottomTabBarProps {
  const navigate = jest.fn();
  const emit = jest.fn(() => ({ type: "tabPress", defaultPrevented: false } as any));
  return {
    state: {
      index: 0,
      routes: ["index", "explore", "arena", "go", "crew", "you"].map(
        (name) => ({ name, key: name }),
      ),
    },
    navigation: { navigate, emit, ...overrides?.navigation },
    descriptors: {},
    ...overrides,
  } as unknown as BottomTabBarProps;
}

function renderDock(props?: Partial<BottomTabBarProps>) {
  return render(
    <SessionProvider>
      <Dock {...makeProps(props)} />
    </SessionProvider>,
  );
}

describe("Dock", () => {
  test("renders six tab destinations", () => {
    const view = renderDock();
    expect(view.getByRole("tab", { name: "Home" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "Explore" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "Arena" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "Crew" })).toBeTruthy();
    expect(view.getByRole("tab", { name: "You" })).toBeTruthy();
    expect(view.getByRole("button", { name: "GO" })).toBeTruthy();
  });

  test("navigates on tab press", () => {
    const navigate = jest.fn();
    const view = renderDock({
      navigation: { navigate, emit: () => ({ type: "tabPress", defaultPrevented: false } as any) } as any,
    });
    fireEvent.press(view.getByRole("tab", { name: "Explore" }));
    expect(navigate).toHaveBeenCalledWith("explore");
  });

  test("does not navigate when already active", () => {
    const navigate = jest.fn();
    const view = renderDock({
      navigation: { navigate, emit: () => ({ type: "tabPress", defaultPrevented: false } as any) } as any,
    });
    fireEvent.press(view.getByRole("tab", { name: "Home" }));
    expect(navigate).not.toHaveBeenCalled();
  });

  test("does not navigate when event is prevented", () => {
    const navigate = jest.fn();
    const view = renderDock({
      navigation: { navigate, emit: () => ({ type: "tabPress", defaultPrevented: true } as any) } as any,
    });
    fireEvent.press(view.getByRole("tab", { name: "Arena" }));
    expect(navigate).not.toHaveBeenCalled();
  });

  test("renders a circular GO button", () => {
    const navigate = jest.fn();
    const view = renderDock({
      navigation: { navigate, emit: () => ({ type: "tabPress", defaultPrevented: false } as any) } as any,
    });
    const goButton = view.getByRole("button", { name: "GO" });
    expect(goButton).toBeTruthy();
    expect(goButton.props.accessibilityRole).toBe("button");
  });

  test("marks the active tab as selected", () => {
    const navigate = jest.fn();
    const view = renderDock({
      navigation: { navigate, emit: () => ({ type: "tabPress", defaultPrevented: false } as any) } as any,
    });
    const homeTab = view.getByRole("tab", { name: "Home" });
    expect(homeTab.props.accessibilityState.selected).toBe(true);
  });
});
