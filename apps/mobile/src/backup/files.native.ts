import { Platform } from "react-native";
import {
  EncodingType,
  getInfoAsync,
  StorageAccessFramework,
} from "expo-file-system/legacy";
import { toByteArray } from "base64-js";
import { bytesToUtf8 } from "@noble/ciphers/utils.js";
import { backupPrefix, maxBackupBytes } from "./format";

async function folder() {
  if (Platform.OS !== "android")
    throw Error("Choose the backup folder on Android.");
  const permission =
    await StorageAccessFramework.requestDirectoryPermissionsAsync();
  return permission.granted ? permission.directoryUri : undefined;
}

async function readBackup(uri: string) {
  // The Android document provider's reported size is advisory. Bound its stream as well.
  const encoded = await StorageAccessFramework.readAsStringAsync(uri, {
    encoding: EncodingType.Base64,
    position: 0,
    length: maxBackupBytes + 1,
  });
  const bytes = toByteArray(encoded);
  if (bytes.length > maxBackupBytes)
    throw Error("The backup is too large to restore.");
  return bytesToUtf8(bytes);
}

export async function saveBackupFile(file: string) {
  const directory = await folder();
  if (!directory) return false;
  const uri = await StorageAccessFramework.createFileAsync(
    directory,
    `${backupPrefix}-${Date.now()}`,
    "application/json",
  );
  await StorageAccessFramework.writeAsStringAsync(uri, file);
  if ((await readBackup(uri)) !== file)
    throw Error(
      "The backup file could not be verified. Use a different folder.",
    );
  return true;
}

export async function chooseBackupFile() {
  const directory = await folder();
  if (!directory) return undefined;
  const files = await StorageAccessFramework.readDirectoryAsync(directory);
  const candidates = files.filter((uri) =>
    decodeURIComponent(uri).includes(backupPrefix),
  );
  if (candidates.length !== 1)
    throw Error(
      "Choose a local folder containing exactly one FunRun backup file.",
    );
  const uri = candidates[0];
  const info = await getInfoAsync(uri);
  if (
    !info.exists ||
    info.isDirectory ||
    info.size <= 0 ||
    info.size > maxBackupBytes
  )
    throw Error("Use a valid FunRun backup under 24 MB from local storage.");
  return readBackup(uri);
}
