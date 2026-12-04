import type { ExpoConfig } from "expo/config";
import {
  AndroidConfig,
  withStringsXml,
  type ConfigPlugin,
} from "expo/config-plugins";
import brand from "../../packages/shared/brand.json";
const { withReleaseSigning } = require("./plugins/withReleaseSigning.cjs") as {
  withReleaseSigning: ConfigPlugin<boolean>;
};

const projectId = "160f1724-a504-415f-b959-e1b9b1a7af92";
const updateChannel = process.env.FUNRUN_UPDATE_CHANNEL ?? "production";
const signedCandidate = process.env.FUNRUN_ANDROID_SECURE_RELEASE === "1";
if (updateChannel !== "preview" && updateChannel !== "production") {
  throw new Error("FUNRUN_UPDATE_CHANNEL must be preview or production.");
}

const withMapboxPublicToken: ConfigPlugin = (config) =>
  withStringsXml(config, (config) => {
    const token = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;
    const name = "mapbox_access_token";
    config.modResults = AndroidConfig.Strings.removeStringItem(
      name,
      config.modResults,
    );
    if (token && /^pk\.[\w.-]+$/.test(token)) {
      config.modResults = AndroidConfig.Strings.setStringItem(
        [{ $: { name, translatable: "false" }, _: token }],
        config.modResults,
      );
    }
    return config;
  });

const config: ExpoConfig = {
  name: brand.name,
  slug: brand.slug,
  owner: "yashvaidya",
  scheme: brand.scheme,
  version: "1.0.2",
  // Bump the runtime and rebuild whenever the native contract changes.
  runtimeVersion: signedCandidate ? "1.0.2-native.2" : "1.0.2-native.1",
  updates: {
    enabled: !signedCandidate || updateChannel === "preview",
    url: `https://u.expo.dev/${projectId}`,
    checkAutomatically: "NEVER",
    requestHeaders: { "expo-channel-name": updateChannel },
  },
  extra: { eas: { projectId } },
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "../../assets/branding/funrun-icon.png",
  plugins: [
    "expo-router",
    "expo-font",
    "@rnmapbox/maps",
    "expo-sqlite",
    "expo-sharing",
    "expo-notifications",
    [
      "expo-image-picker",
      {
        photosPermission: "Allow FunRun to choose a profile photo.",
        cameraPermission: "Allow FunRun to take a profile photo.",
        microphonePermission: false,
      },
    ],
    [
      "expo-location",
      {
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
        locationWhenInUsePermission:
          "Allow FunRun to record your outdoor route.",
        locationAlwaysAndWhenInUsePermission:
          "Allow FunRun to continue recording an activity when your screen is locked.",
      },
    ],
  ],
  ios: { supportsTablet: false, bundleIdentifier: "com.funrun.mobile" },
  android: {
    package: "com.funrun.mobile",
    versionCode: signedCandidate ? 3 : 2,
    allowBackup: false,
    adaptiveIcon: {
      foregroundImage: "../../assets/branding/funrun-adaptive-foreground.png",
      backgroundColor: "#07111F",
    },
  },
  web: {
    bundler: "metro",
    output: "single",
    favicon: "../../assets/branding/funrun-favicon.png",
  },
};
export default withReleaseSigning(
  withMapboxPublicToken(config),
  signedCandidate,
);
