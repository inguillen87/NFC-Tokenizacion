import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const crm = await readFile(new URL("../src/components/executive-realtime-crm.tsx", import.meta.url), "utf8");

test("the live CRM offers 7 and 30 day windows over the same undated 50-event stream", () => {
  assert.match(crm, /type TimeRange = "5m" \| "1h" \| "24h" \| "7d" \| "30d";/);
  assert.match(crm, /value: "7d", label: "Últimos 7 días"/);
  assert.match(crm, /value: "30d", label: "Últimos 30 días"/);
  assert.match(crm, /TIME_RANGE_OPTIONS\[\(index \+ 1\) % TIME_RANGE_OPTIONS\.length\]/);
});

test("an empty window offers the narrowest wider window that has reads before sending to history", () => {
  assert.match(crm, /const widerRangeWithEvents = useMemo/);
  assert.match(crm, /if \(option\.ms <= currentMs\) continue;/);
  assert.match(crm, /if \(widerRangeWithEvents\) \{ selectTimeRange\(widerRangeWithEvents\.value\); return; \} router\.push\(DASHBOARD_DESTINATIONS\.events\.href\);/);
});
