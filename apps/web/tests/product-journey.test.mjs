import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chartGeometry, metricStats, parseJourneyResponse, chooseJourneyLocale } from "../src/lib/product-journey.ts";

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
