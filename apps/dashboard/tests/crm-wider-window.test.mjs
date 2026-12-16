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

test("physical TAPs can be read over 7, 30 or 90 days through the existing API ranges", async () => {
  const center = await readFile(new URL("../src/components/physical-taps-command-center.tsx", import.meta.url), "utf8");
  const page = await readFile(new URL("../src/app/(app)/page.tsx", import.meta.url), "utf8");
  assert.match(page, /\["24h", "7d", "30d", "90d"\] as const\)\.find\(\(value\) => value === requestedTapRange\) \|\| "24h"/);
  assert.match(page, /range: physicalTapsRange,/);
  assert.match(center, /data-testid="physical-taps-range"/);
  assert.match(center, /\/\?view=physical-taps&tapRange=\$\{option\.value\}/);
});

test("the CRM opens on the narrowest window with reads only on first load and never overrides a user choice", () => {
  assert.match(crm, /if \(!valuesUnavailable && visibleEvents\.length\) rangeChosenRef\.current = true;/);
  assert.match(crm, /if \(rangeChosenRef\.current \|\| !widerRangeWithEvents \|\| timeRange !== "24h"\) return;/);
  assert.match(crm, /const selectTimeRange = \(nextTimeRange: TimeRange\) => \{\n    rangeChosenRef\.current = true;/);
});

test("physical TAPs and the professional map widen an empty default 24 h in one parallel round trip", async () => {
  const page = await readFile(new URL("../src/app/(app)/page.tsx", import.meta.url), "utf8");
  const map = await readFile(new URL("../src/app/(app)/analytics/map/page.tsx", import.meta.url), "utf8");
  assert.match(page, /if \(!requestedTapRange && physicalTapsResult\.availability === "ready"/);
  assert.match(page, /\(\["7d", "30d", "90d"\] as const\)\.map\(/);
  assert.match(map, /if \(!query\.range && result\.availability === "ready"/);
  assert.match(map, /\{widened \? " \(sin lecturas en 24 h\)" : ""\}/);
});

test("the live map re-frames the reads when its container settles, until the user moves it by hand", async () => {
  const map = await readFile(new URL("../src/components/realtime-maplibre-map.tsx", import.meta.url), "utf8");
  assert.match(map, /const markUserMoved = \(event: \{ originalEvent\?: unknown \}\) => \{ if \(event\.originalEvent\) userMoved = true; \};/);
  assert.match(map, /if \(userMoved \|\| !map\.isStyleLoaded\(\)\) return;/);
  assert.match(map, /fitData\(maplibre, map, geojsonRef\.current, zoomRef\.current\), 180\)/);
});

test("the live CRM shows the same permission-filtered quick dock as the other screens on phones", () => {
  assert.match(crm, /data-testid="crm-mobile-dock" className="dashboard-mobile-dock[^"]*lg:hidden"/);
  assert.match(crm, /\.filter\(\(item\) => item\.destination === "overview" \|\| dashboardCanOpenDestination\(item\.destination, account\)\)/);
  assert.match(crm, /nexid-crm-footer fixed bottom-0 left-0 right-0 z-20 hidden h-9 items-center lg:flex/);
});

test("on phones the map's location-source filters fold behind one labelled toggle", () => {
  assert.match(crm, /data-testid="crm-mobile-filters-toggle"\n\s*aria-expanded=\{mobileFiltersOpen\}\n\s*aria-controls="crm-map-source-filters"/);
  assert.match(crm, /<div id="crm-map-source-filters" className=\{mobileFiltersOpen \? "" : "max-sm:hidden"\}>/);
});
