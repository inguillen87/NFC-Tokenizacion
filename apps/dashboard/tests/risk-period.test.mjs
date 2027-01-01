import assert from "node:assert/strict";
import test from "node:test";
import { riskPeriodDays, riskPeriodHref } from "../src/lib/risk-period.ts";

test("los atajos de período conservan los demás filtros y usan UTC", () => {
  const now = new Date("2027-01-01T06:05:30Z");
  const url = new URL(riskPeriodHref({ batch: "DEMO 1", region: "", from: "viejo", to: "viejo" }, 7, now), "https://x");
  assert.deepEqual(Object.fromEntries(url.searchParams), { batch: "DEMO 1", from: "2026-12-25T06:05", to: "2027-01-01T06:05" });
  assert.equal(riskPeriodDays(url.searchParams.get("from"), url.searchParams.get("to")), 7);
});

test("un período propio o inválido no marca ningún atajo", () => {
  assert.equal(riskPeriodDays("2026-12-25T06:05", "2026-12-28T06:05"), null);
  assert.equal(riskPeriodDays("x", "y"), null);
});
