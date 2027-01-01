import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { scheduleWebhookOutboxDrain } from "../src/lib/webhook-outbox-drain.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("a saved notice leaves after the response, without an external scheduler", async () => {
  const tasks = [];
  let drained = 0;
  assert.equal(await scheduleWebhookOutboxDrain(async () => { drained += 1; }, { force: true, schedule: (task) => tasks.push(task) }), true);
  assert.equal(drained, 0, "nada sale antes de responder");
  await tasks[0]();
  assert.equal(drained, 1);
});

test("notices saved while one pass is running are not forgotten and passes never overlap", async () => {
  const tasks = []; const schedule = (task) => tasks.push(task);
  let active = 0, peak = 0, runs = 0, release;
  const gate = new Promise((resolve) => { release = resolve; });
  const drain = (wait) => async () => { active += 1; peak = Math.max(peak, active); runs += 1; if (wait) await gate; active -= 1; };
  await scheduleWebhookOutboxDrain(drain(true), { force: true, schedule });
  await scheduleWebhookOutboxDrain(drain(false), { force: true, schedule });
  const first = tasks[0](); await tasks[1](); release(); await first;
  assert.equal(runs, 2); assert.equal(peak, 1);
});

test("the panel only asks once a minute and a failure never reaches the response", async () => {
  const tasks = []; const schedule = (task) => tasks.push(task);
  await scheduleWebhookOutboxDrain(async () => { throw new Error("base caída"); }, { force: true, schedule });
  const original = console.error; console.error = () => {};
  try { await tasks[0](); } finally { console.error = original; }
  assert.equal(await scheduleWebhookOutboxDrain(async () => {}, { schedule, now: Date.now() + 1_000 }), false);
  assert.equal(await scheduleWebhookOutboxDrain(async () => {}, { schedule, now: Date.now() + 61_000 }), true);
});

test("outside a web request nothing breaks: the row stays saved for the scheduler", async () => {
  assert.equal(await scheduleWebhookOutboxDrain(async () => {}, { force: true }), false);
});

test("new notices, replays and the panel all move the queue", () => {
  assert.match(read("../src/lib/sdk-webhooks.ts"), /if \(queued > 0\) await scheduleWebhookOutboxDrain\(\(\) => processWebhookDeliveryBatch\(5\), \{ force: true \}\)/);
  for (const route of ["webhook-deliveries", "events", "webhook-deliveries/[id]/replay"]) {
    const source = read(`../src/app/admin/${route}/route.ts`);
    assert.ok(source.indexOf("scheduleWebhookOutboxDrain(()") > source.search(/checkAdmin(?:WithPermission)?\(req/), route);
  }
});
