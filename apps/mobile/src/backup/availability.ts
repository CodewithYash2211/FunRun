import Constants from "expo-constants";

export const activityBackupAvailable =
  Constants.expoConfig?.extra?.activityBackup === true;
