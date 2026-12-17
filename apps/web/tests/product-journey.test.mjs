import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chartGeometry, metricStats, parseJourneyResponse, chooseJourneyLocale, formatRange } from "../src/lib/product-journey.ts";

const metric = { key: "t", label: "Temperatura", unit: "°C", target: { min: 12, max: 16 }, series: [10, 14, 15, 18].map((v, i) => ({ t: new Date(Date.UTC(2023, 0, 1 + i)).toISOString(), v })) };

test("estadísticas y tiempo en rango", () => {
  const s = metricStats(metric);
  assert.deepEqual([s.min, s.max, s.inRange], [10, 18, 50]);
});

test("geometría del gráfico dentro del lienzo y banda objetivo visible", () => {
  const g = chartGeometry(metric, 320, 96, 6);
  const nums = g.line.match(/-?\d+(\.\d+)?/g).map(Number);
  assert.ok(nums.every((n) => n >= 0 && n <= 320));
  assert.ok(g.band && g.band.h > 0);
});

test("solo acepta historias del mismo lote que no registran visitas", () => {
  const ok = { ok: true, protocol: "nexid.product-journey.v1", scope: { tenant: "t", bid: "B" }, recordsVisits: false, tenantName: "Bodega", product: {}, journey: { stages: [{ key: "a", title: "Viñedo" }] } };
  assert.ok(parseJourneyResponse(ok, "t", "B"));
  assert.equal(parseJourneyResponse({ ...ok, scope: { tenant: "x", bid: "B" } }, "t", "B"), null);
  assert.equal(parseJourneyResponse({ ...ok, journey: { stages: [] } }, "t", "B"), null);
  assert.equal(chooseJourneyLocale(null, "pt-BR,pt;q=0.9"), "pt");
});

test("la página de historia no carga asistente ni aviso de instalación y el pasaporte solo enlaza a /historia/", async () => {
  const bot = await readFile(new URL("../src/components/contextual-helpbot.tsx", import.meta.url), "utf8");
  assert.match(bot, /startsWith\("\/historia\/"\)/);
  const link = await readFile(new URL("../src/app/sun/journey-link.tsx", import.meta.url), "utf8");
  assert.match(link, /b\.path\.startsWith\("\/historia\/"\)/);
});

test("métrica objetivo: importa el valor final; idioma sigue al contenido; fechas sin corrimiento", () => {
  const brix = { key: "b", label: "Brix", unit: "°Bx", target: { min: 24, max: 26 }, targetKind: "goal", series: [19, 22, 24.9].map((v, i) => ({ t: `2022-03-0${i + 1}`, v })) };
  const s = metricStats(brix);
  assert.equal(s.inRange, null);
  assert.equal(s.goalReached, true);
  assert.equal(s.last, 24.9);
  assert.equal(chooseJourneyLocale(null, "en-US,en;q=0.9", "es"), "es");
  assert.equal(chooseJourneyLocale("en", "es-AR", "es"), "en");
  assert.match(formatRange("2021-10-01", "2022-03-27", "es"), /^1 .*oct.*2021 – 27 .*mar.*2022$/);
});

test("medianoche UTC guardada se muestra como el mismo día", () => {
  assert.match(formatRange("2021-10-01T00:00:00.000Z", null, "es"), /^1 /);
});

test("gráfico interactivo: punto más cercano, totales de la historia y hora de la lectura", async () => {
  const { nearestPointIndex, journeyTotals, formatReadingTime } = await import("../src/lib/product-journey.ts");
  assert.equal(nearestPointIndex([0, 10, 20, 30], 14), 1);
  assert.equal(nearestPointIndex([0, 10, 20, 30], 16), 2);
  assert.equal(nearestPointIndex([0, 10], -5), 0);
  assert.equal(nearestPointIndex([], 3), -1);
  assert.equal(chartGeometry(metric).points.length, 4);
  const t = journeyTotals([{ startedAt: "2024-01-01", endedAt: "2024-01-11", metrics: [metric] }, { startedAt: "2024-01-21", endedAt: null, metrics: [] }]);
  assert.deepEqual(t, { days: 20, readings: 4, monitored: 1, inRangePct: 50 });
  assert.match(formatReadingTime("2024-09-02T11:00:00.000Z", "es"), /08:00/);
  assert.doesNotMatch(formatReadingTime("2024-09-02", "es"), /:/);
  const chart = await readFile(new URL("../src/components/product-journey-chart.tsx", import.meta.url), "utf8");
  assert.match(chart, /role="slider"/);
  assert.match(chart, /useReducedMotion/);
});
