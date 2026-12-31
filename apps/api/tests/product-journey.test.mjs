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

test("ingesta IoT: suma lecturas a una métrica, reemplaza duplicados y valida etapa y métrica", async () => {
  const { appendJourneyReadings, JourneyError } = await import("../src/lib/product-journey.ts");
  const stored = normalizeJourney({ published: true, stages: [{ key: "crianza", title: "Crianza", source: "declared", metrics: [{ key: "temp", label: "Temperatura", unit: "°C", target: { min: 12, max: 16 }, series: [{ t: "2026-01-01T00:00:00Z", v: 13 }, { t: "2026-01-02T00:00:00Z", v: 14 }] }] }] });
  const frozen = JSON.stringify(stored);
  const r = appendJourneyReadings(stored, { stage: "crianza", metric: "temp", device: "Sonda CV-2", points: [{ t: "2026-01-02T00:00:00Z", v: 14.5 }, { t: "2026-01-03T00:00:00Z", v: "13,8" }, { t: "nope", v: 1 }] });
  assert.deepEqual([r.received, r.added, r.total, r.created], [2, 1, 3, false]);
  const m = r.journey.stages[0].metrics[0];
  assert.deepEqual(m.series.map((p) => p.v), [13, 14.5, 13.8]);
  assert.deepEqual(m.target, { min: 12, max: 16 });
  assert.equal(r.journey.stages[0].source, "reported");
  assert.equal(r.journey.stages[0].device, "Sonda CV-2");
  assert.equal(r.journey.published, true);
  assert.equal(JSON.stringify(stored), frozen); // no muta lo guardado
  const created = appendJourneyReadings(stored, { stage: "crianza", metric: "humedad", label: "Humedad", unit: "%", points: [{ t: "2026-01-01", v: 75 }, { t: "2026-01-02", v: 76 }] });
  assert.equal(created.created, true);
  assert.equal(created.journey.stages[0].metrics.length, 2);
  const reason = (fn) => { try { fn(); return "ok"; } catch (e) { return e instanceof JourneyError ? e.reason : "other"; } };
  assert.equal(reason(() => appendJourneyReadings(null, {})), "journey_not_found");
  assert.equal(reason(() => appendJourneyReadings(stored, { stage: "nada", metric: "temp", points: [{ t: "2026-01-04", v: 1 }] })), "stage_not_found");
  assert.equal(reason(() => appendJourneyReadings(stored, { stage: "crianza", metric: "nueva", points: [{ t: "2026-01-04", v: 1 }] })), "metric_label_required");
  assert.equal(reason(() => appendJourneyReadings(stored, { stage: "crianza", metric: "temp", points: [] })), "readings_required");
  assert.equal(reason(() => appendJourneyReadings(stored, { stage: "crianza", metric: "temp", points: Array.from({ length: 1001 }, () => ({ t: "2026-01-04", v: 1 })) })), "too_many_readings");
  const big = appendJourneyReadings(stored, { stage: "crianza", metric: "temp", points: Array.from({ length: 900 }, (_, i) => ({ t: new Date(Date.UTC(2026, 1, 1, 0, i)).toISOString(), v: 13 + (i % 5) / 10 })) });
  assert.equal(big.total, 240);
});

test("resumir una serie larga nunca borra un pico fuera de rango, ni con envíos repetidos", async () => {
  const { appendJourneyReadings } = await import("../src/lib/product-journey.ts");
  const at = (i) => new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString();
  for (const spike of [1, 7, 501, 998]) {
    const series = Array.from({ length: 1000 }, (_, i) => ({ t: at(i), v: i === spike ? 31 : 14 + (i % 3) / 10 }));
    let j = normalizeJourney({ stages: [{ key: "a", title: "A", metrics: [{ key: "t", label: "T", target: { min: 12, max: 16 }, series }] }] });
    const s = j.stages[0].metrics[0].series;
    assert.ok(s.length <= 240 && s.length > 200, String(s.length));
    assert.equal(Math.max(...s.map((p) => p.v)), 31);
    assert.equal(s[0].t, at(0)); assert.equal(s.at(-1).t, at(999));
    for (let k = 0; k < 5; k += 1) j = appendJourneyReadings(j, { stage: "a", metric: "t", points: Array.from({ length: 300 }, (_, i) => ({ t: at(1000 + k * 300 + i), v: 14 })) }).journey;
    assert.equal(Math.max(...j.stages[0].metrics[0].series.map((p) => p.v)), 31);
  }
});

test("la historia pública usa el nombre que la empresa edita en el panel, no una copia vieja", () => {
  const pub = readFileSync(new URL("../src/app/public/journey/route.ts", import.meta.url), "utf8");
  // product_name / vintage / grape_varietal (ficha del lote) mandan; sun.product.* queda como respaldo.
  assert.match(pub, /'name', COALESCE\(NULLIF\(b\.sdm_config->>'product_name', ''\), NULLIF\(b\.sdm_config #>> '\{sun,product,name\}', ''\)\)/);
  assert.match(pub, /'vintage', COALESCE\(NULLIF\(b\.sdm_config->>'vintage', ''\), NULLIF\(b\.sdm_config #>> '\{sun,product,vintage\}', ''\)\)/);
  assert.match(pub, /'varietal', COALESCE\(NULLIF\(b\.sdm_config->>'grape_varietal', ''\), NULLIF\(b\.sdm_config->>'varietal', ''\), NULLIF\(b\.sdm_config #>> '\{sun,product,varietal\}', ''\)\)/);
  assert.doesNotMatch(pub, /b\.sdm_config->'sun'->'product' AS product/);
});

test("el pase de Google Wallet y el informe mensual usan el mismo nombre que el pasaporte", () => {
  const wallet = readFileSync(new URL("../src/app/mobile/passport/[eventId]/wallet/google/route.ts", import.meta.url), "utf8");
  // La ficha del panel pisa la copia vieja de sun.product, sin perder el resto de sus datos.
  assert.match(wallet, /CASE WHEN jsonb_typeof\(b\.sdm_config->'sun'->'product'\) = 'object' THEN b\.sdm_config->'sun'->'product' ELSE '\{\}'::jsonb END\)\s*\|\| jsonb_strip_nulls\(jsonb_build_object\(/);
  assert.match(wallet, /'name', NULLIF\(b\.sdm_config->>'product_name', ''\)/);
  assert.match(wallet, /'image', NULLIF\(b\.sdm_config->>'image_url', ''\)/);
  assert.doesNotMatch(wallet, /SELECT t\.name AS tenant_name, b\.sdm_config->'sun'->'product' AS product/);
  const report = readFileSync(new URL("../src/lib/monthly-report-data.ts", import.meta.url), "utf8");
  assert.match(report, /COALESCE\(NULLIF\(b\.sdm_config->>'product_name', ''\), NULLIF\(b\.sdm_config->'sun'->'product'->>'name', ''\)\) AS name/);
});
