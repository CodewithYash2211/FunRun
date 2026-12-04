import { backupPrefix, maxBackupBytes } from "./format";

export async function saveBackupFile(file: string) {
  const url = URL.createObjectURL(
    new Blob([file], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${backupPrefix}-${Date.now()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

export function chooseBackupFile() {
  return new Promise<string | undefined>((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener("cancel", () => resolve(undefined), { once: true });
    input.addEventListener(
      "change",
      () => {
        const file = input.files?.[0];
        if (!file) return resolve(undefined);
        if (file.size > maxBackupBytes)
          return reject(Error("The backup is too large to restore."));
        void file
          .text()
          .then(resolve, () => reject(Error("Could not open the backup.")));
      },
      { once: true },
    );
    input.click();
  });
}
