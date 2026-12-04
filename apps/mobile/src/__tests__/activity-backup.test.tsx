import {
  encodeBackup,
  decodeBackup,
  allowlistedMetadata,
} from "../backup/format";
import { eligibleActivities } from "../community/model";
import { syncActivity } from "../conquest/submission";
import { activityFacts } from "../fitness/model";
import { statistics, type Activity, type Sample } from "../running/model";

const a = "5a111111-1111-4111-8111-111111111111";
const b = "5b222222-2222-4222-8222-222222222222";
const started = 1760000000000;
const key = "ab".repeat(32);
const nonce = "cd".repeat(24);
const sample = (time: number, lat: number): Sample => ({
  timestamp: started + time,
  latitude: lat,
  longitude: 65,
  accuracy: 5,
  altitude: null,
  altitudeAccuracy: null,
  speed: null,
});
const activity: Activity = {
  id: String(started),
  started,
  ended: started + 90000,
  owner: a,
  mode: "Run",
  name: "Fixture personal run",
  status: "saved",
  sync: "local",
  background: false,
  segments: [
    {
      start: started,
      end: started + 12000,
      points: [sample(0, 19), sample(10000, 19.0002)],
      rawSamples: [sample(0, 19), sample(10000, 19.0002)],
    },
    {
      start: started + 40000,
      end: started + 90000,
      points: [
        sample(40000, 19.001),
        sample(45000, 19.0012),
        sample(80000, 19.003),
        sample(90000, 19.0032),
      ],
      gaps: [started + 80000],
    },
  ],
  gameplay: { actor: a },
};

test("only the verified owner's saved measured history enters the encrypted backup", async () => {
  const prefs = allowlistedMetadata(
    '{"disabled":["attacks"],"read":["exclude-inbox-id"]}',
    '{"steps":1760000000000,"ground":1760000000000}',
  );
  const backup = encodeBackup(
    a,
    [
      activity,
      { ...activity, owner: b },
      { ...activity, owner: null },
      { ...activity, owner: undefined, gameplay: undefined },
      { ...activity, status: "paused" },
    ],
    prefs,
    key,
    nonce,
  );
  expect(backup.count).toBe(1);
  expect(backup.file).not.toContain(activity.name);
  expect(backup.file).not.toContain(a);
  const result = decodeBackup(backup.file, key, a);
  const [restored] = result.activities;
  expect(restored).toMatchObject({
    owner: a,
    status: "saved",
    restored: true,
    id: activity.id,
    started,
    ended: activity.ended,
  });
  expect(restored.gameplay).toBeUndefined();
  expect(restored.segments[0].rawSamples).toBeUndefined();
  expect(result.metadata).toEqual({
    disabledNotices: ["attacks"],
    personalBadgeDates: { steps: started },
  });
  expect(statistics(restored)).toEqual(statistics(activity));
  expect(statistics(restored).lines).toHaveLength(3);
  expect(
    eligibleActivities(activityFacts([restored], a), a, started + 100000),
  ).toEqual([]);
  const send = jest.fn();
  await syncActivity(restored, a, jest.fn(), send, jest.fn());
  expect(send).not.toHaveBeenCalled();
});

test("restore rejects a different account, wrong key, altered data and unsupported version", () => {
  const { file } = encodeBackup(a, [activity], {}, key, nonce);
  expect(() => decodeBackup(file, key, b)).toThrow("Could not verify");
  expect(() => decodeBackup(file, "00".repeat(32), a)).toThrow(
    "Could not verify",
  );
  const changed = JSON.parse(file);
  changed.ciphertext =
    (changed.ciphertext[0] === "A" ? "B" : "A") + changed.ciphertext.slice(1);
  expect(() => decodeBackup(JSON.stringify(changed), key, a)).toThrow(
    "Could not verify",
  );
  expect(() =>
    decodeBackup(file.replace("backup-v1", "backup-v2"), key, a),
  ).toThrow("Could not verify");
  expect(() => encodeBackup(a, [activity, activity], {}, key, nonce)).toThrow(
    "unsupported format",
  );
});
