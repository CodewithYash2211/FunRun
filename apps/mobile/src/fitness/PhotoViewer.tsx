import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useReducedMotion } from "react-native-reanimated";
import { Label } from "../ui";
import { useReduceMotion } from "../session";

const minimum = 1;
const maximum = 4;

export function PhotoViewer({
  uri,
  failed,
  reload,
  close,
}: {
  uri?: string;
  failed: boolean;
  reload: () => void;
  close: () => void;
}) {
  const reduced = useReducedMotion();
  const appReduced = useReduceMotion();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      animationType={reduced || appReduced ? "none" : "fade"}
      onRequestClose={close}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={styles.background}>
        <StatusBar style="light" />
        <SafeAreaView style={styles.background} accessibilityViewIsModal>
          {uri && !failed && (
            <ZoomedPhoto
              key={uri}
              uri={uri}
              reload={reload}
              reduced={reduced || appReduced}
            />
          )}
          {!uri && !failed && (
            <ActivityIndicator
              style={styles.status}
              color="white"
              accessibilityLabel="Loading photo"
            />
          )}
          {failed && (
            <Label style={styles.status}>This photo is unavailable.</Label>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close profile photo"
            onPress={close}
            style={[styles.close, { top: insets.top + 12 }]}
          >
            <Label style={styles.closeText}>Close</Label>
          </Pressable>
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ZoomedPhoto({
  uri,
  reload,
  reduced,
}: {
  uri: string;
  reload: () => void;
  reduced: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const scale = useSharedValue(minimum);
  const pinchStart = useSharedValue(minimum);
  const x = useSharedValue(0),
    y = useSharedValue(0);
  const panX = useSharedValue(0),
    panY = useSharedValue(0);
  const width = useSharedValue(0),
    height = useSharedValue(0);
  const clamp = (value: number, extent: number) => {
    "worklet";
    const limit = (extent * (scale.value - minimum)) / 2;
    return Math.max(-limit, Math.min(limit, value));
  };
  const pinch = Gesture.Pinch()
    .onStart(() => {
      pinchStart.value = scale.value;
    })
    .onUpdate((event) => {
      scale.value = Math.min(
        maximum,
        Math.max(minimum, pinchStart.value * event.scale),
      );
      x.value = clamp(x.value, width.value);
      y.value = clamp(y.value, height.value);
    });
  const pan = Gesture.Pan()
    .onStart(() => {
      panX.value = x.value;
      panY.value = y.value;
    })
    .onUpdate((event) => {
      x.value = clamp(panX.value + event.translationX, width.value);
      y.value = clamp(panY.value + event.translationY, height.value);
    });
  const tap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((_event, success) => {
      if (!success) return;
      scale.value = withTiming(scale.value > minimum ? minimum : 2.5, {
        duration: reduced ? 0 : 170,
      });
      x.value = withTiming(0, { duration: reduced ? 0 : 170 });
      y.value = withTiming(0, { duration: reduced ? 0 : 170 });
    });
  const transform = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
    ],
  }));
  return (
    <View
      style={styles.background}
      onLayout={({ nativeEvent }) => {
        width.value = nativeEvent.layout.width;
        height.value = nativeEvent.layout.height;
      }}
    >
      <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, tap)}>
        <Animated.View style={[styles.image, transform]}>
          <Image
            accessibilityLabel="Full-size profile photo"
            source={{ uri }}
            resizeMode="contain"
            style={styles.image}
            onLoad={() => setLoading(false)}
            onError={reload}
          />
        </Animated.View>
      </GestureDetector>
      {loading && (
        <ActivityIndicator
          pointerEvents="none"
          color="white"
          style={styles.status}
          accessibilityLabel="Loading photo"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: "#080d16", overflow: "hidden" },
  image: { flex: 1, width: "100%", height: "100%" },
  close: {
    position: "absolute",
    right: 16,
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: "#222c3c",
  },
  closeText: { color: "#fff" },
  status: {
    position: "absolute",
    left: 16,
    right: 16,
    top: "50%",
    color: "#fff",
    textAlign: "center",
  },
});
