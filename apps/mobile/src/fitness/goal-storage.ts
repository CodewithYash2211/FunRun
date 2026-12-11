import Storage from "@react-native-async-storage/async-storage";
import { wasDeletedOnDevice } from "../deletion";
import {
  goalKinds,
  validGoal,
  type FitnessGoal,
  type FitnessGoalKind,
} from "./goals";

const key = (owner: string | null, kind: FitnessGoalKind) =>
  `funrun.fitness-goals.v1.${owner === null ? "guest" : "user." + owner}.${kind}`;

export async function loadGoals(owner: string | null) {
  const rows = await Storage.multiGet(
    goalKinds.map((kind) => key(owner, kind)),
  );
  return rows.flatMap(([, raw], i) => {
    if (!raw) return [];
    try {
      const saved = JSON.parse(raw) as FitnessGoal;
      return saved.kind === goalKinds[i] && validGoal(saved) ? [saved] : [];
    } catch {
      return [];
    }
  });
}

export async function saveGoal(owner: string | null, goal: FitnessGoal) {
  if (!validGoal(goal)) throw Error("Enter a valid positive goal target.");
  if (owner && wasDeletedOnDevice(owner))
    throw Error("This profile is unavailable.");
  const storageKey = key(owner, goal.kind);
  await Storage.setItem(storageKey, JSON.stringify(goal));
  if (owner && wasDeletedOnDevice(owner)) await Storage.removeItem(storageKey);
}
