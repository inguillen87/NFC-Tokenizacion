import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fillDays, monthWindow, monthlySensors } from "../src/lib/monthly-report.ts";

const now = new Date("2027-01-01T01:30:00Z"); // en Argentina todavía es 31/12
test("mes calendario argentino, con mes anterior y sin meses futuros", () => {
  const w = monthWindow(null, now);
  assert.deepEqual([w.month, w.from, w.to, w.previousFrom, w.days, w.complete], ["2026-12", "2026-12-01T03:00:00.000Z", "2027-01-01T03:00:00.000Z", "2026-11-01T03:00:00.000Z", 31, false]);
  assert.equal(monthWindow("2026-01", now).previousFrom, "2025-12-01T03:00:00.000Z");
  assert.equal(monthWindow("2024-02", now).days, 29);
  for (const bad of ["2027-01", "2026-13", "x", "2026-1"]) assert.equal(monthWindow(bad, now), null);
  const d = fillDays(w, [{ d: "2026-12-17", taps: 3 }]);
  assert.equal(d.length, 31); assert.equal(d[16].taps, 3); assert.equal(d[0].taps, 0);
});
test("sensores: solo cuenta lo reportado por dispositivos dentro del mes", () => {
  const w = monthWindow("2026-12", now);
  const metric = { key: "t", label: "Temp", unit: "°C", target: { min: 5, max: 20 }, targetKind: "band", series: [{ t: "2026-11-30T12:00:00Z", v: 30 }, { t: "2026-12-02T12:00:00Z", v: 10 }, { t: "2026-12-03T12:00:00Z", v: 25 }] };
  const r = monthlySensors([{ bid: "L1", journey: { stages: [{ title: "Cava", source: "reported", metrics: [metric] }, { title: "Demo", source: "simulated", metrics: [metric] }] } }, { bid: "L2", journey: null }], w);
  assert.deepEqual([r.readings, r.monitored, r.excursionCount, r.excursions[0].peak], [2, 1, 1, 25]);
});
test("el informe filtra por empresa y datos reales, y no expone identificadores", async () => {
  const src = await readFile(new URL("../src/app/admin/reports/monthly/route.ts", import.meta.url), "utf8");
  assert.equal((src.match(/tenant_id = \$\{tenant\.id\}::uuid/g) || []).length, 7);
  assert.equal((src.match(/source::text = 'real'/g) || []).length, 4);
  assert.match(src, /checkAdminWithPermission\(req, "analytics:read"\)/);
  assert.doesNotMatch(src, /redemption_code|lat\b|lng\b|email/);
});
