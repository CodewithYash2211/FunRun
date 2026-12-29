import type { ExpoConfig } from "expo/config";
import {
  AndroidConfig,
  withStringsXml,
  type ConfigPlugin,
} from "expo/config-plugins";
import brand from "../../packages/shared/brand.json";
const { withReleaseSigning } = require("./plugins/withReleaseSigning.cjs") as {
  withReleaseSigning: ConfigPlugin<"dedicated" | "bridge" | "disabled">;
};

const projectId = "160f1724-a504-415f-b959-e1b9b1a7af92";
const updateChannel = process.env.FUNRUN_UPDATE_CHANNEL ?? "production";
const signedCandidate = process.env.FUNRUN_ANDROID_SECURE_RELEASE === "1";
const legacyBridge = process.env.FUNRUN_ANDROID_LEGACY_BRIDGE === "1";
const integratedCandidate = process.env.FUNRUN_ANDROID_RELEASE_CANDIDATE === "1";
if (signedCandidate && legacyBridge) {
  throw new Error("Choose exactly one FunRun Android signing mode.");
}
if (updateChannel !== "preview" && updateChannel !== "production") {
  throw new Error("FUNRUN_UPDATE_CHANNEL must be preview or production.");
}
if (
  integratedCandidate &&
  (!signedCandidate || updateChannel !== "production")
) {
  throw new Error(
    "The integrated candidate requires dedicated signing and the bundled update configuration.",
  );
}
const previewCertificate =
  signedCandidate && updateChannel === "preview"
    ? process.env.FUNRUN_OTA_PREVIEW_CERTIFICATE
    : undefined;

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
  version: integratedCandidate ? "1.0.3-rc.7" : "1.0.2",
  // Bump the runtime and rebuild whenever the native contract changes.
  runtimeVersion: "1.0.3-native.1",
  updates: {
    enabled: (!signedCandidate && !legacyBridge) || !!previewCertificate,
    url: `https://u.expo.dev/${projectId}`,
    checkAutomatically: "NEVER",
    requestHeaders: { "expo-channel-name": updateChannel },
    ...(previewCertificate
      ? {
          codeSigningCertificate: previewCertificate,
          codeSigningMetadata: { keyid: "main", alg: "rsa-v1_5-sha256" },
        }
      : {}),
  },
  extra: {
    eas: { projectId },
    activityBackup:
      !integratedCandidate &&
      (signedCandidate || legacyBridge) &&
      process.env.FUNRUN_ACTIVITY_BACKUP === "1",
  },
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "../../assets/branding/funrun-icon.png",
  // Branded native cold-launch splash (shown before the JS animated Splash renders).
  // Transparent shield crest on the approved smoky background; `contain` avoids any
  // cropping or stretching of the mark. imageWidth 200 is Expo's top-level-splash
  // default, honored identically on Android and iOS so both stay consistent.
  splash: {
    image: "../../assets/branding/funrun-splash-logo.png",
    backgroundColor: "#233336",
    resizeMode: "contain",
    imageWidth: 200,
  },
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
    versionCode: integratedCandidate ? 10 : signedCandidate ? 3 : 2,
    allowBackup: false,
    adaptiveIcon: {
      foregroundImage: "../../assets/branding/funrun-adaptive-foreground.png",
      backgroundColor: "#233336",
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
  signedCandidate ? "dedicated" : legacyBridge ? "bridge" : "disabled",
);
