import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { polygonIssuerPaused } from "../src/lib/polygon-executor-readiness.ts";
import { probeIotaExecutorReadiness } from "../src/lib/iota-executor-readiness.ts";

const source = { TOKENIZATION_EXECUTOR_URL: "https://emisor.example/mint", TOKENIZATION_EXECUTOR_SECRET: "x".repeat(40), VERCEL_ENV: "production" };
const live = { ok: true, capabilities: ["polygon"], chains: { polygon: { ok: true, live_verified: true, chain_id: 80002, contract: { deployed: true }, signer: { authorized: true, balance_pol: 1 } } } };
const reply = (body, status = 200) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

test("a stopped issuer pauses the request instead of losing it", async () => {
  assert.equal(await polygonIssuerPaused("polygon-amoy", { source, fetchImpl: reply({}, 500) }), true);
  assert.equal(await polygonIssuerPaused("polygon-amoy", { source, fetchImpl: async () => { throw new Error("red caída"); } }), true);
  assert.equal(await polygonIssuerPaused("polygon-amoy", { source, fetchImpl: reply(live) }), false);
  // Sin emisor externo o en otra red, decide la configuración que ya existía.
  assert.equal(await polygonIssuerPaused("polygon-amoy", { source: {}, fetchImpl: reply({}, 500) }), false);
});

test("the pause is decided before the request is taken and before anything is sent", async () => {
  const engine = await readFile(new URL("../src/lib/tokenization-engine.ts", import.meta.url), "utf8");
  const pause = engine.indexOf("await polygonIssuerPaused(network)");
  assert.ok(pause > 0);
  const lease = engine.indexOf("await prepareTokenizationExecution", pause);
  assert.ok(lease > pause && engine.indexOf("externalExecutionStarted = true") > lease);
  assert.doesNotMatch(engine.slice(pause, lease), /UPDATE|INSERT/);
  assert.match(engine.slice(pause, lease), /status: "pending",\s*retryable: true/);
});

test("IOTA is only offered when its issuer answers", async () => {
  const config = { executorUrl: "https://iota.example/anchor-evidence", executorSecret: "y".repeat(40) };
  let asked = null;
  const ready = await probeIotaExecutorReadiness(config, { fetchImpl: async (url, init) => { asked = { url: String(url), init }; return reply({ ok: true })(); } });
  assert.deepEqual(ready, { live: true, reason: "live_verified" });
  assert.equal(asked.url, "https://iota.example/ready?capability=iota");
  assert.equal(asked.init.method, "GET");
  assert.equal((await probeIotaExecutorReadiness(config, { fetchImpl: reply({}, 500) })).reason, "executor_readiness_http_500");
  assert.equal((await probeIotaExecutorReadiness(config, { fetchImpl: reply({ ok: false }) })).live, false);
  const route = await readFile(new URL("../src/app/admin/proof/providers/route.ts", import.meta.url), "utf8");
  assert.match(route, /runtime_status: "paused", write_enabled: false/);
});
