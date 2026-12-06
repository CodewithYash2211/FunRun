import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { clearTimeout, setTimeout } from "node:timers";

const container = process.argv[2];
const baseline = process.argv.includes("--baseline");
assert.match(container ?? "", /^funrun-task015-[a-z0-9-]+$/);
const isolated = execFileSync(
  "docker",
  [
    "inspect",
    "--format",
    '{{index .Config.Labels "funrun.verification"}} {{.HostConfig.NetworkMode}}',
    container,
  ],
  { encoding: "utf8" },
).trim();
assert.equal(
  isolated,
  "task015 none",
  "require a disconnected, disposable database",
);

const actors = [
  "a0000000-0000-4000-8000-000000000015",
  "b0000000-0000-4000-8000-000000000015",
  "c0000000-0000-4000-8000-000000000015",
];
const [a, b, c] = actors;
const start = Date.now() - 120_000;
const app = "funrun-task015-claim";
const connection = () =>
  spawn(
    "docker",
    [
      "exec",
      "-i",
      "-e",
      "PGAPPNAME=" + app,
      "-u",
      "postgres",
      container,
      "psql",
      "-XAtq",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { stdio: ["pipe", "pipe", "pipe"] },
  );

function run(sql, expectedFailure = false) {
  const child = connection();
  let output = "",
    error = "";
  child.stdout.on("data", (data) => {
    output += data;
  });
  child.stderr.on("data", (data) => {
    error += data;
  });
  const result = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => {
      if (Boolean(code) !== expectedFailure)
        reject(Error(error || "Unexpected SQL exit " + code));
      else resolve(expectedFailure ? error : output.trim().split("\n").at(-1));
    });
  });
  child.stdin.end(sql);
  return result;
}
const jwt = (actor) =>
  "set local role authenticated; select set_config('request.jwt.claim.sub','" +
  actor +
  "',true);";
const as = (actor, sql) => "begin; " + jwt(actor) + sql + "; commit;";
const route = (lat, lon = 73, offset = 0, mocked = false) =>
  JSON.stringify([
    {
      start: start + offset,
      end: start + offset + 20_000,
      fixes: Array.from({ length: 5 }, (_, i) => [
        start + offset + i * 4000,
        lat,
        lon + i * 0.0001,
        4,
        mocked,
      ]),
    },
  ]);
const statement = (id, evidence, kind = "claim", challenge = null) =>
  "select public.funrun_submit('" +
  id +
  "','" +
  kind +
  "'," +
  (challenge ? "'" + challenge + "'" : "null") +
  ",'" +
  evidence +
  "'::jsonb)";
const submit = async (actor, id, evidence, kind, challenge) =>
  JSON.parse(await run(as(actor, statement(id, evidence, kind, challenge))));
let activity = 1700150000000;
const id = () => String(++activity);

async function hold(actor, sql) {
  const child = connection();
  let output = "",
    error = "";
  child.stdout.on("data", (data) => {
    output += data;
  });
  child.stderr.on("data", (data) => {
    error += data;
  });
  const done = new Promise((resolve) =>
    child.once("close", (code) => resolve({ code, error })),
  );
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      child.kill();
      reject(Error("Timed out opening held transaction"));
    }, 10_000);
    child.stdout.on("data", () => {
      if (!output.includes("HELD\n")) return;
      clearTimeout(timeout);
      resolve();
    });
    child.once("close", () => {
      clearTimeout(timeout);
      reject(Error(error));
    });
    child.stdin.write("begin; " + jwt(actor) + sql + ";\n\\echo HELD\n");
  });
  return {
    response: JSON.parse(output.trim().split("\n").at(-2)),
    finish: (commit) => {
      child.stdin.end(commit ? "commit;\n" : "rollback;\n");
      return done;
    },
    interrupt: async () => {
      assert.equal(
        await run(
          "select pg_terminate_backend(pid) from pg_stat_activity where application_name='" +
            app +
            "' and state='idle in transaction' and pid<>pg_backend_pid()",
        ),
        "t",
      );
      child.stdin.end();
      return done;
    },
  };
}
async function waitForBlocked(n) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const count = await run(
      "select count(*) from pg_stat_activity where application_name='" +
        app +
        "' and wait_event='advisory'",
    );
    if (Number(count) >= n) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw Error("Concurrent clients did not wait on the writer lock");
}
async function overlap() {
  return Number(
    await run(`select coalesce(max(extensions.st_area(
    extensions.st_collectionextract(extensions.st_intersection(a.shape,b.shape),3)::extensions.geography)),0)
    from funrun_game.territories a join funrun_game.territories b on a.id<b.id
      and a.shape OPERATOR(extensions.&&) b.shape`),
  );
}
async function race(winner, rivals, lat, offsets = [0, 0], interrupt = false) {
  const key = id(),
    evidence = route(lat);
  const held = await hold(winner, statement(key, evidence));
  let pending = [];
  try {
    assert.equal(held.response.status, "claimed");
    pending = rivals.map((actor, i) =>
      submit(actor, key, route(lat + offsets[i])),
    );
    await waitForBlocked(2);
    if (interrupt) await held.interrupt();
    else assert.equal((await held.finish(true)).code, 0);
  } finally {
    await held.finish(false);
  }
  const results = await Promise.all(pending);
  if (interrupt) {
    assert.deepEqual(results.map((r) => r.status).sort(), [
      "claimed",
      "no_area",
    ]);
    assert.equal(
      await run(
        "select count(*) from funrun_game.submissions where actor='" +
          winner +
          "' and activity_id='" +
          key +
          "'",
      ),
      "0",
    );
  } else {
    assert.equal(
      await run(
        "select owner from funrun_game.territories where id='" +
          held.response.territory.id +
          "'",
      ),
      winner,
    );
    assert.deepEqual(await submit(winner, key, evidence), held.response);
    if (!offsets.some(Boolean)) {
      assert.deepEqual(
        results.map((r) => r.status),
        ["no_area", "no_area"],
      );
      if (!baseline)
        assert.ok(results.every((r) => r.claimOutcome === "rival"));
    } else {
      assert.ok(results.every((r) => r.status === "claimed"));
    }
  }
  assert.ok((await overlap()) <= 0.0001);
  console.log("PASS held transaction with two observed waiters", {
    first: actors.indexOf(winner) + 1,
    interrupted: interrupt,
    receipts: results.map((r) => r.status),
  });
}
const actorList = actors.map((value) => "'" + value + "'").join(",");
await run(
  "insert into auth.users values " +
    actors.map((value) => "('" + value + "')").join(",") +
    "; insert into public.profiles select id,'Task 015 fixture' from auth.users where id in (" +
    actorList +
    ");",
);
try {
  const first = await submit(a, id(), route(19));
  assert.equal(first.status, "claimed");
  const origin = first.territory.id;
  const snapshot = () =>
    run(
      "select md5(extensions.st_asewkb(shape)::text) from funrun_game.territories where id='" +
        origin +
        "'",
    );
  const original = await snapshot();
  assert.equal((await submit(b, id(), route(19))).status, "no_area");
  const shifted = await submit(b, id(), route(19.000025));
  assert.equal(shifted.status, "claimed");
  assert.ok(shifted.territory.areaM2 < first.territory.areaM2);
  if (!baseline) assert.equal(shifted.rivalAreaExcluded, true);
  assert.equal((await submit(b, id(), route(19, 73.00028))).status, "claimed");
  assert.equal(await snapshot(), original);
  const revisit = await submit(a, id(), route(19, 73, 1000));
  assert.equal(revisit.status, "no_area");
  if (!baseline) assert.equal(revisit.claimOutcome, "revisited");
  const expansion = await submit(a, id(), route(19, 72.9998));
  assert.equal(expansion.status, "claimed");
  if (!baseline) assert.equal(expansion.claimOutcome, "expanded");
  console.log(
    "PASS identical, shifted and partial rival routes, own replay and expansion",
    { shiftedM2: shifted.territory.areaM2 },
  );

  await race(a, [b, c], 19.01);
  await race(c, [b, a], 19.02);
  await race(b, [a, c], 19.03, [0.000025, -0.000025]);
  await race(a, [b, c], 19.04, [0, 0], true);
  const simultaneous = await Promise.all([
    submit(a, id(), route(19.05)),
    submit(b, id(), route(19.05, 73.00025)),
    submit(c, id(), route(19.05, 73, 0, true)),
  ]);
  assert.deepEqual(simultaneous.map((r) => r.status).sort(), [
    "claimed",
    "claimed",
    "rejected",
  ]);
  const retryId = id();
  const retries = await Promise.all(
    [1, 2, 3].map(() => submit(a, retryId, route(19.06))),
  );
  assert.equal(retries[0].status, "claimed");
  assert.ok(retries.every((r) => r.territory.id === retries[0].territory.id));
  if (!baseline)
    assert.equal((await submit(a, retryId, route(19.065))).status, "rejected");
  const own = await Promise.all([
    submit(a, id(), route(19.06, 73.00022)),
    submit(a, id(), route(19.06, 72.99978)),
  ]);
  assert.ok(own.every((r) => r.status === "claimed"));
  console.log(
    "PASS partial overlap, concurrent duplicate IDs, rejected evidence and concurrent own expansion",
  );

  const attacks = await Promise.allSettled(
    [b, c].map((rival) =>
      run(
        as(
          rival,
          "select public.funrun_begin_challenge('" + origin + "','attack')",
        ),
      ),
    ),
  );
  assert.equal(
    attacks.filter(({ status }) => status === "fulfilled").length,
    1,
  );
  const ticket = JSON.parse(
    attacks.find(({ status }) => status === "fulfilled").value,
  );
  const challenger = await run(
    "select attacker from funrun_game.challenges where id='" + ticket.id + "'",
  );
  const wrong = challenger === b ? c : b;
  assert.equal(
    (await submit(wrong, id(), route(19), "attack", ticket.id)).status,
    "rejected",
  );
  let transferTicket = ticket.id;
  if (!baseline) {
    await run(
      "update funrun_game.challenges set opened_at=now()-interval '2 hours', deadline=now()+interval '1 day' where id='" +
        ticket.id +
        "'",
    );
    const window = JSON.parse(route(19))[0];
    const lap = JSON.stringify([
      {
        ...window,
        end: window.start + 36_000,
        fixes: [0, 1, 2, 3, 4, 3, 2, 1, 0].map((x, i) => [
          window.start + i * 4000,
          19,
          73 + x * 0.0001,
          4,
          false,
        ]),
      },
    ]);
    assert.equal(
      (await submit(challenger, id(), lap, "attack", ticket.id)).status,
      "contested",
    );
    await run(
      "update funrun_game.challenges set contested_at=now()-interval '1 hour' where id='" +
        ticket.id +
        "'",
    );
    const defenseId = id();
    const defenses = await Promise.all([
      submit(a, defenseId, lap, "defense", ticket.id),
      submit(a, defenseId, lap, "defense", ticket.id),
    ]);
    assert.ok(defenses.every((receipt) => receipt.status === "defended"));
    assert.equal(
      await run(
        "select count(*) from funrun_game.events where kind='defended' and challenge='" +
          ticket.id +
          "'",
      ),
      "1",
    );
    transferTicket = JSON.parse(
      await run(
        as(
          challenger,
          "select public.funrun_begin_challenge('" + origin + "','attack')",
        ),
      ),
    ).id;
  }
  await run(
    "update funrun_game.challenges set state='contested', opened_at=now()-interval '2 hours', contested_at=now()-interval '1 hour', deadline=now()-interval '1 second', attack_inside_m=target_m, attack_distance_m=target_m where id='" +
      transferTicket +
      "'",
  );
  const before = await overlap();
  await Promise.all([1, 2, 3].map(() => run("select funrun_game.reconcile()")));
  assert.equal(
    await run(
      "select owner from funrun_game.territories where id='" + origin + "'",
    ),
    challenger,
  );
  assert.equal(
    await run(
      "select count(*) from funrun_game.events where kind='transferred' and territory='" +
        origin +
        "'",
    ),
    "1",
  );
  assert.equal(await overlap(), before);
  console.log(
    "PASS attack reservation and authorization, concurrent deadline transfer exactly once",
  );
  const homes = await Promise.all(
    actors.map(async (actor) => {
      return JSON.parse(
        await run(as(actor, "select public.funrun_game_home()")),
      );
    }),
  );
  for (const home of homes) {
    assert.equal(home.stats.count, home.territories.length);
    const mine = home.leaderboard.find((row) => row.mine);
    assert.equal(mine.count, home.stats.count);
    assert.ok(Math.abs(mine.areaM2 - home.stats.areaM2) < 0.0001);
  }
  if (!baseline) {
    const invalidOverlap = await run(
      "insert into funrun_game.territories(owner,shape,capture_kind,basis_m,target_m) select '" +
        a +
        "',shape,capture_kind,basis_m,target_m from funrun_game.territories where id='" +
        origin +
        "'",
      true,
    );
    assert.match(invalidOverlap, /Territory interiors overlap/);
    const stale = await run(
      "begin isolation level repeatable read;" +
        jwt(a) +
        statement(id(), route(19.08)) +
        "; commit;",
      true,
    );
    assert.match(stale, /Territory writes require Read Committed/);
  }
  const max = await overlap();
  assert.ok(max <= 0.0001);
  console.log(
    "PASS authoritative rankings and maximum stored interior overlap m²",
    max,
  );
} finally {
  await run("delete from auth.users where id in (" + actorList + ");");
}
