import assert from "node:assert/strict";
import test from "node:test";
import { densifyDailySeries } from "../src/components/charts/tap-velocity-chart.tsx";

test("empty days between reads become zeros so the trend never ramps across them", () => {
  const out = densifyDailySeries([
    { day: "2026-11-30", scans: 2, duplicates: 0, tamper: 0 },
    { day: "2026-11-18", scans: 1, duplicates: 1, tamper: 0 },
  ]);
  assert.equal(out.length, 13);
  assert.equal(out[0].day, "2026-11-18");
  assert.equal(out[12].day, "2026-11-30");
  assert.deepEqual(out.slice(1, 12).map((point) => point.scans), Array(11).fill(0));
});

test("long or malformed series are left as they came", () => {
  const long = [{ day: "2026-01-01", scans: 1, duplicates: 0, tamper: 0 }, { day: "2026-12-01", scans: 1, duplicates: 0, tamper: 0 }];
  assert.equal(densifyDailySeries(long).length, 2);
  const bad = [{ day: "semana 1", scans: 1, duplicates: 0, tamper: 0 }, { day: "2026-12-01", scans: 1, duplicates: 0, tamper: 0 }];
  assert.equal(densifyDailySeries(bad), bad);
});
