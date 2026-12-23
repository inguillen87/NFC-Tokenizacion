import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeJourney, publicJourneyView, downsample, metricSummary } from "../src/lib/product-journey.ts";

const series = (n, f) => Array.from({ length: n }, (_, i) => ({ t: new Date(Date.UTC(2022, 0, 1) + i * 3600e3).toISOString(), v: f(i) }));

test("normaliza etapas, origen del dato y series", () => {
  const j = normalizeJourney({ published: true, stages: [
    { key: "Viñedo", icon: "vineyard", title: "Viñedo", source: "reported", lat: -33.37, lng: -69.15, metrics: [{ label: "Humedad del suelo", unit: "%", target: { min: 18, max: 30 }, series: series(10, (i) => 20 + i) }] },
    { title: "Sin origen", source: "inventado", icon: "x" },
    { title: "" },
  ] });
  assert.equal(j.stages.length, 2);
  assert.equal(j.stages[1].source, "declared");
  assert.equal(j.stages[1].icon, "warehouse");
  assert.equal(j.stages[0].metrics[0].target.max, 30);
});

test("publicar exige al menos una etapa y la vista pública solo existe si está publicada", () => {
  assert.throws(() => normalizeJourney({ published: true, stages: [] }), /journey_requires_stages/);
  assert.equal(publicJourneyView({ published: false, stages: [{ title: "x" }] }), null);
  assert.ok(publicJourneyView({ published: true, stages: [{ title: "Embotellado" }] }));
});

test("series largas se reducen sin perder extremos y el resumen calcula el tiempo en rango", () => {
  const s = series(5000, (i) => i % 100);
  const d = downsample(s, 240);
  assert.equal(d.length, 240);
  assert.equal(d[0], s[0]);
  assert.equal(d.at(-1), s.at(-1));
  const summary = metricSummary({ key: "t", label: "T", unit: "°C", target: { min: 0, max: 49 }, series: series(100, (i) => i) });
  assert.equal(summary.inRangePct, 50);
});

test("rutas: la pública no registra visitas; la de carga exige permiso y audita", () => {
  const pub = readFileSync(new URL("../src/app/public/journey/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(pub, /INSERT|cookies\(|x-forwarded-for/);
  assert.match(pub, /recordsVisits: false/);
  const admin = readFileSync(new URL("../src/app/admin/batches/[bid]/journey/route.ts", import.meta.url), "utf8");
  assert.match(admin, /checkAdminWithPermission\(req, PERMISSION\)/);
  assert.match(admin, /forcedTenantSlug/);
  assert.match(admin, /logAuditEvent/);
});

test("idioma del contenido y métricas de objetivo se normalizan", () => {
  const j = normalizeJourney({ published: true, lang: "pt", stages: [{ title: "Colheita", metrics: [{ label: "Brix", targetKind: "goal", target: { min: 24, max: 26 }, series: [{ t: "2022-03-01", v: 20 }, { t: "2022-03-02", v: 25 }] }] }] });
  assert.equal(j.lang, "pt");
  assert.equal(j.stages[0].metrics[0].targetKind, "goal");
  assert.equal(normalizeJourney({ lang: "xx", stages: [{ title: "A" }] }).lang, "es");
  assert.equal(normalizeJourney({ stages: [{ title: "A", startedAt: "2021-10-01", endedAt: "2021-10-02T15:00:00-03:00" }] }).stages[0].startedAt, "2021-10-01");
});

test("cata declarada: se acota, se deduplica y vacía no se guarda", async () => {
  const { normalizeTasting } = await import("../src/lib/product-journey.ts");
  assert.equal(normalizeTasting({}), null);
  assert.equal(normalizeTasting({ profile: [{ label: "Cuerpo", value: 4 }] }), null);
  const t = normalizeTasting({ profile: [{ label: "Cuerpo", value: 4.2 }, { label: "cuerpo", value: 1 }, { label: "Taninos", value: "3,5" }, { label: "Acidez", value: 6 }, { label: "Fruta", value: 5 }], aromas: ["Ciruela", "ciruela", "Violetas"], pairings: Array.from({ length: 20 }, (_, i) => `Plato ${i}`), serveTempC: { min: 18, max: 16 }, decantMinutes: 30, drinkUntil: 1990, note: " Redondo\\u0000 y largo " });
  assert.deepEqual(t.profile, [{ label: "Cuerpo", value: 4 }, { label: "Taninos", value: 3.5 }, { label: "Fruta", value: 5 }]);
  assert.deepEqual(t.aromas, ["Ciruela", "Violetas"]);
  assert.equal(t.pairings.length, 8);
  assert.equal(t.serveTempC, null);
  assert.equal(t.drinkUntil, null);
  assert.equal(t.decantMinutes, 30);
  assert.equal(normalizeJourney({ stages: [{ title: "A" }], tasting: { aromas: ["Ciruela"] } }).tasting.aromas[0], "Ciruela");
});

test("la API no importa paquetes del monorepo que su build no resuelve", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL("../src/app/admin/batches/[bid]/journey/route.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /@product\/config/);
  assert.match(src, /qrSvg/);
});
