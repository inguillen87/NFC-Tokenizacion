import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { demoShowcasePlan, groupShowcaseByUid, DEMO_SHOWCASE_UIDS, DEMO_SHOWCASE_MAX } from "../src/lib/demo-showcase-plan.ts";

test("plan de demostración: determinista, acotado y con variedad realista", () => {
  const plan = demoShowcasePlan(60, 42);
  assert.deepEqual(plan, demoShowcasePlan(60, 42));
  assert.notDeepEqual(plan, demoShowcasePlan(60, 43));
  assert.equal(demoShowcasePlan(9999, 1).length, DEMO_SHOWCASE_MAX);
  assert.equal(demoShowcasePlan(-3, 1).length, 1);
  assert.ok(plan.every((s) => DEMO_SHOWCASE_UIDS.includes(s.uidHex) && Math.abs(s.lat) <= 90 && Math.abs(s.lng) <= 180 && /^[A-Z]{2}$/.test(s.countryCode)));
  assert.ok(new Set(plan.map((s) => s.countryCode)).size >= 4);
  assert.equal(plan.filter((s) => s.action === "uncork").length, 1);
  assert.ok(plan.filter((s) => s.action === "verify").length >= 45);
  assert.equal(demoShowcasePlan(10, 7).filter((s) => s.action === "uncork").length, 0);
  const groups = groupShowcaseByUid(plan);
  assert.equal(groups.flat().length, 60);
  assert.ok(groups.every((g) => new Set(g.map((s) => s.uidHex)).size === 1));
});

test("la tanda de demostración pasa por el escáner demo reservado y no escribe eventos por su cuenta", async () => {
  const src = await readFile(new URL("../src/app/internal/demo/generate-live-scans/route.ts", import.meta.url), "utf8");
  assert.ok(src.indexOf("validateDemoResourceScopeRequest(req, body)") < src.indexOf("mode === 'showcase'"));
  assert.ok(src.indexOf("requireReservedDemoBatch()") < src.indexOf("mode === 'showcase'"));
  assert.match(src, /\/internal\/demo\/scan/);
  assert.doesNotMatch(src, /INSERT INTO|sql`/);
});
