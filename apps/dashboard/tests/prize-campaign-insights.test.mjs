import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { prizeFunnel, dailyBars, sanitizeDaily, shortDay } from "../src/lib/prize-campaign-insights.ts";

test("embudo: conversiones respecto del paso anterior y sin dividir por cero", () => {
  const f = prizeFunnel({ claims: 200, won: 20, redeemed: 5 });
  assert.deepEqual(f.steps.map((s) => s.rate), [null, 10, 25]);
  assert.equal(f.pending, 15);
  assert.equal(f.steps[2].share, 0.025);
  const empty = prizeFunnel({ claims: 0, won: 0, redeemed: 0 });
  assert.deepEqual(empty.steps.map((s) => [s.share, s.rate]), [[0, null], [0, null], [0, null]]);
  assert.equal(prizeFunnel({ claims: 3, won: 9, redeemed: 99 }).steps[2].value, 3);
});

test("actividad diaria: descarta entradas inválidas, escala al pico y marca el mejor día", () => {
  const daily = sanitizeDaily([{ d: "2026-12-01", taps: 4, won: 1 }, { d: "x", taps: 9 }, { d: "2026-12-02", taps: 8, won: 0, redeemed: 1 }, null]);
  assert.equal(daily.length, 2);
  const c = dailyBars(daily, 56);
  assert.equal(c.total, 12);
  assert.equal(c.best.d, "2026-12-02");
  assert.deepEqual(c.bars.map((b) => b.h), [28, 56]);
  assert.equal(shortDay("2026-12-02"), "2/12");
  assert.deepEqual(sanitizeDaily("nope"), []);
});

test("el panel no inventa actividad cuando no hay taps", async () => {
  const src = await readFile(new URL("../src/components/prize-campaign-insights.tsx", import.meta.url), "utf8");
  assert.match(src, /Sin taps todavía/);
  assert.doesNotMatch(src, /Math\.random/);
});

test("reclamos recientes: se validan y los plurales salen bien", async () => {
  const { sanitizeClaims, plural } = await import("../src/lib/prize-campaign-insights.ts");
  const rows = sanitizeClaims([{ at: "2026-12-17T11:42:00.000Z", unit: "···1090", status: "pending", code: "NX-···JK" }, { at: "nope" }, null]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].redeemedAt, null);
  assert.equal(plural(1, "tap", "taps"), "1 tap");
  assert.equal(plural(0, "tap", "taps"), "0 taps");
});
