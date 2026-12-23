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

test("mapa del recorrido: agrupa etapas por lugar, exige dos paradas y queda dentro del lienzo", async () => {
  const { routeStops, routeGeometry, haversineKm } = await import("../src/lib/journey-route.ts");
  const st = (title, lat, lng, icon = "field") => ({ title, lat, lng, icon, metrics: [] });
  const stages = [st("Viñedo", -33.37, -69.15), st("Bodega", -33.36, -69.14), st("Sin lugar", null, null), st("Depósito", -33.36, -69.14), st("Camión", -34.6, -58.38), st("Vinoteca", -34.59, -58.43)];
  const stops = routeStops(stages);
  assert.equal(stops.length, 2);
  assert.deepEqual([stops[0].first, stops[0].last, stops[1].first, stops[1].last], [0, 3, 4, 5]);
  assert.equal(stops[0].label, "Viñedo → Depósito");
  assert.equal(routeGeometry(stages.slice(0, 2), []), null);
  const square = [-72, -30, -56, -30, -56, -38, -72, -38, -72, -30], far = [100, 10, 101, 10, 101, 11, 100, 10];
  const g = routeGeometry(stages, [square, far]);
  assert.ok(g.stops.every((p) => p.x > 40 && p.x < 600 && p.y > 20 && p.y < 280));
  assert.equal((g.land.match(/Z/g) || []).length, 1); // el anillo lejano no se dibuja
  assert.match(g.route, /^M[\d. ]+ Q/);
  assert.ok(Math.abs(g.km - 1000) < 60);
  assert.ok(Math.abs(haversineKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 }) - 111.2) < 0.5);
});

test("cata: se descarta lo inválido y el radar queda dentro del lienzo", async () => {
  const { parseTasting, radarGeometry } = await import("../src/lib/product-journey.ts");
  assert.equal(parseTasting(null), null);
  assert.equal(parseTasting({ profile: [{ label: "Cuerpo", value: 4 }], aromas: [] }), null); // menos de 3 ejes y nada más
  const t = parseTasting({ profile: [{ label: "Cuerpo", value: 4 }, { label: "Taninos", value: 3.5 }, { label: "Acidez", value: 9 }, { label: "Fruta", value: 4.5 }, { label: "Madera", value: 3 }], aromas: ["Ciruela", 7, ""], pairings: ["Asado"], serveTempC: { min: 16, max: 18 }, decantMinutes: 30, drinkUntil: 2032 });
  assert.equal(t.profile.length, 4);
  assert.deepEqual(t.aromas, ["Ciruela"]);
  const g = radarGeometry(t.profile, 260);
  assert.equal(g.rings.length, 5);
  assert.equal(g.axes.length, 4);
  assert.ok(g.shape.split(" ").every((p) => p.split(",").every((v) => Number(v) >= 40 && Number(v) <= 220)));
  assert.ok(Math.abs(g.axes[0].x2 - 130) < 0.01 && g.axes[0].y2 < 130); // el primer eje apunta hacia arriba
});

test("vista previa al compartir: texto por idioma y métrica más prolija para la imagen", async () => {
  const { smoothestMetric } = await import("../src/lib/product-journey.ts");
  const { journeyShareText } = await import("../src/lib/product-journey-load.ts");
  const mk = (key, values) => ({ key, label: key, unit: "", target: null, series: values.map((v, i) => ({ t: `2024-01-${String(i + 1).padStart(2, "0")}`, v })) });
  const zigzag = mk("z", [1, 9, 1, 9, 1, 9, 1, 9, 1, 9]), ramp = mk("r", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), short = mk("s", [1, 2]);
  assert.equal(smoothestMetric([{ metrics: [zigzag, short] }, { metrics: [ramp] }]).key, "r");
  assert.equal(smoothestMetric([{ metrics: [short] }]), null);
  const share = journeyShareText({ tenantName: "Bodega Balmec", product: { name: "Gran Reserva Malbec", vintage: 2022, varietal: "Malbec" }, journey: { title: "Del viñedo a tu copa", lang: "es", stages: [{}, {}], tasting: null, updatedAt: null } });
  assert.equal(share.title, "Del viñedo a tu copa · Bodega Balmec");
  assert.match(share.description, /2 etapas/);
  const page = await readFile(new URL("../src/app/historia/[tenant]/[bid]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /robots = \{ index: false, follow: false \}/); // compartible, pero no indexable
});

test("etiqueta electrónica: vista previa con datos de la etiqueta, sin imagen ni texto comercial", async () => {
  const { elabelShareText } = await import("../src/lib/wine-elabel.ts");
  const t = elabelShareText({ productName: "Gran Reserva Malbec", producer: "Bodega Balmec", vintage: "2022", defaultLocale: "es" });
  assert.equal(t.title, "Gran Reserva Malbec 2022 · Ingredientes e información nutricional");
  assert.match(t.description, /alérgenos.*Bodega Balmec/);
  assert.match(elabelShareText({ productName: "X", producer: null, vintage: null, defaultLocale: "fr" }).title, /Ingrédients/);
  const page = await readFile(new URL("../src/app/e/[tenant]/[bid]/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /images:|opengraph-image/);
});

test("desvíos: agrupa lecturas seguidas fuera de rango y no aplica a metas", async () => {
  const { metricExcursions } = await import("../src/lib/product-journey.ts");
  const m = { target: { min: 10, max: 18 }, series: [15, 19, 21, 15, 9, 20].map((v, i) => ({ t: `2024-09-02T1${i}:00:00Z`, v })) };
  const e = metricExcursions(m);
  assert.deepEqual(e.map((x) => [x.side, x.peak, x.count, x.minutes]), [["above", 21, 2, 60], ["below", 9, 1, 0], ["above", 20, 1, 0]]);
  assert.deepEqual(metricExcursions({ ...m, targetKind: "goal" }), []);
  assert.deepEqual(metricExcursions({ ...m, target: null }), []);
  assert.deepEqual(chartGeometry({ key: "a", label: "a", unit: "", ...m }).points.map((p) => p.out), [false, true, true, false, true, true]);
});

test("ejemplo de agro: ficticio, todo rotulado como demostración, con un desvío visible y sin marcas reales", async () => {
  const { AGRO_JOURNEY_EXAMPLE: d } = await import("../src/lib/agro-journey-example.ts");
  const { metricExcursions } = await import("../src/lib/product-journey.ts");
  assert.ok(d.journey.stages.every((s) => s.source === "simulated"));
  assert.match(d.tenantName, /ficticia/);
  assert.doesNotMatch(JSON.stringify(d), /syngenta|amistar|bayer|basf|corteva/i);
  const out = d.journey.stages.flatMap((s) => s.metrics.flatMap((m) => metricExcursions(m).map(() => m.key)));
  assert.deepEqual(out, ["temp_carga"]);
  const ph = d.journey.stages.flatMap((s) => s.metrics).find((m) => m.key === "ph");
  assert.equal(metricStats(ph).goalReached, true);
});
