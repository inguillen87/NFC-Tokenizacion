import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseReadingsCsv, parseReadingTime, draftFromStored, draftIssues, moveItem, downsample, completeFacts, JOURNEY_LIMITS } from "../src/lib/product-journey-editor.ts";
import { BATCH_WORKSPACE_VIEWS, batchWorkspaceHref } from "../src/lib/batch-workspace-navigation.ts";
import { batchWorkspaceCopy } from "../src/lib/batch-workspace-copy.ts";

test("CSV de sensor: punto y coma, decimales con coma, fechas argentinas y encabezado", () => {
  const r = parseReadingsCsv("fecha;humedad;temp\n02/09/2024 08:30;71,5;14,2\n02/09/2024 08:00;70;14\nbasura;x;y");
  assert.equal(r.points.length, 2);
  assert.equal(r.skipped, 1);
  assert.equal(r.valueColumn, "humedad");
  assert.deepEqual(r.points.map((p) => p.v), [70, 71.5]); // ordenado por fecha
  assert.equal(r.points[0].t, "2024-09-02T11:00:00.000Z");
  assert.equal(parseReadingsCsv("fecha;humedad;temp\n02/09/2024;71,5;14,2\n03/09/2024;70;14", "temp").points[0].v, 14.2);
});

test("CSV con coma, sin encabezado, ISO y epoch", () => {
  const r = parseReadingsCsv("2024-09-02,14.2\n1725278400,15\n2024-09-03T10:00:00Z,13.9");
  assert.equal(r.points.length, 3);
  assert.equal(r.header, null);
  assert.equal(parseReadingTime("2024-09-02"), "2024-09-02");
  assert.equal(parseReadingTime("31/13/2024"), null);
});

test("muestreo conserva extremos y limita puntos", () => {
  const pts = Array.from({ length: 1000 }, (_, i) => ({ t: new Date(Date.UTC(2024, 0, 1, 0, i)).toISOString(), v: i }));
  const d = downsample(pts);
  assert.equal(d.length, 240);
  assert.equal(d[0].v, 0);
  assert.equal(d.at(-1).v, 999);
});

test("borrador: forma editable, reordenar y avisos antes de guardar", () => {
  const d = draftFromStored({ published: true, stages: [{ title: "A", metrics: [{ label: "T", series: [{ t: "2024-01-01", v: 1 }] }] }, { title: "", startedAt: "2024-02-02", endedAt: "2024-02-01" }] });
  assert.equal(d.lang, "es");
  assert.equal(d.stages[0].metrics[0].targetKind, "band");
  const msgs = draftIssues(d).map((x) => x.message).join("|");
  assert.match(msgs, /al menos 2 lecturas/);
  assert.match(msgs, /no tiene título/);
  assert.match(msgs, /anterior a la de inicio/);
  assert.deepEqual(moveItem([1, 2, 3], 0, 2), [2, 3, 1]);
  assert.match(draftIssues({ published: true, title: null, lang: "es", stages: [] })[0].message, /al menos una etapa/);
});

test("la historia es una vista del lote con texto en los 3 idiomas y guarda solo por el proxy del panel", async () => {
  assert.ok(BATCH_WORKSPACE_VIEWS.includes("journey"));
  assert.equal(batchWorkspaceHref("DEMO-1", "demobodega", "journey"), "/batches/DEMO-1/journey?tenant=demobodega");
  for (const copy of Object.values(batchWorkspaceCopy)) assert.ok(copy.journey);
  const src = await readFile(new URL("../src/components/product-journey-workspace.tsx", import.meta.url), "utf8");
  assert.match(src, /fetch\(`\/api\/admin\/batches\/\$\{encodeURIComponent\(bid\)\}\/journey`/);
  assert.doesNotMatch(src, /localStorage|innerHTML|dangerouslySetInnerHTML/);
});

test("cata en el editor: listas limpias, forma editable y avisos", async () => {
  const { splitList, tastingFromStored, emptyTasting } = await import("../src/lib/product-journey-editor.ts");
  assert.deepEqual(splitList("Ciruela, violetas; ciruela\n vainilla ,"), ["Ciruela", "violetas", "vainilla"]);
  assert.equal(splitList(Array.from({ length: 20 }, (_, i) => `a${i}`).join(",")).length, 8);
  assert.equal(tastingFromStored(null), null);
  const d = draftFromStored({ stages: [{ title: "A" }], tasting: { profile: [{ label: "Cuerpo", value: 4 }, { label: "Fruta", value: 5 }], serveTempC: { min: 18, max: 16 } } });
  assert.equal(d.tasting.profile.length, 2);
  const msgs = draftIssues(d).map((x) => x.message).join("|");
  assert.match(msgs, /al menos 3 atributos/);
  assert.match(msgs, /temperatura de servicio/);
  assert.equal(draftIssues({ ...d, tasting: emptyTasting() }).length, 0);
});

test("alertas del panel: ordena por fecha, separa demostración y el resumen conserva picos", async () => {
  const { journeyAlerts, formatDuration } = await import("../src/lib/product-journey-editor.ts");
  const metric = (series) => ({ key: "t", label: "Temp", unit: "°C", target: { min: 10, max: 18 }, targetKind: "band", series });
  const d = draftFromStored({ stages: [{ title: "Cava", source: "simulated", metrics: [metric([{ t: "2024-01-01", v: 25 }, { t: "2024-01-02", v: 15 }])] }, { title: "Camión", source: "reported", metrics: [metric([{ t: "2024-05-01", v: 5 }, { t: "2024-05-02", v: 15 }])] }] });
  const a = journeyAlerts(d);
  assert.deepEqual(a.map((x) => [x.stageTitle, x.side, x.simulated]), [["Camión", "below", false], ["Cava", "above", true]]);
  assert.deepEqual([0, 45, 120, 4320].map(formatDuration), ["una lectura", "45 min", "2 h", "3 días"]);
  const pts = Array.from({ length: 1000 }, (_, i) => ({ t: new Date(Date.UTC(2024, 0, 1, 0, i)).toISOString(), v: i === 503 ? 40 : 14 }));
  assert.equal(Math.max(...downsample(pts).map((p) => p.v)), 40);
});

test("datos destacados de cada etapa: se editan en el panel, se guardan solo los completos y se avisa de los incompletos", async () => {
  assert.deepEqual(completeFacts([{ label: " Varietal ", value: " Malbec " }, { label: "Altitud", value: "" }, { label: "", value: "x" }]), [{ label: "Varietal", value: "Malbec" }]);
  assert.equal(completeFacts(Array.from({ length: 9 }, (_, i) => ({ label: `d${i}`, value: "v" }))).length, JOURNEY_LIMITS.facts);
  const draft = draftFromStored({ stages: [{ title: "Viñedo", facts: [{ label: "Varietal", value: "Malbec" }, null, { label: "Altitud" }, "x"] }] });
  assert.deepEqual(draft.stages[0].facts, [{ label: "Varietal", value: "Malbec" }, { label: "Altitud", value: "" }]); // forma editable, sin entradas rotas
  const issues = draftIssues(draft).map((i) => i.message);
  assert.ok(issues.some((m) => /«Viñedo» hay un dato destacado incompleto/.test(m)));
  assert.equal(draftIssues(draftFromStored({ stages: [{ title: "Viñedo", facts: [{ label: "Varietal", value: "Malbec" }] }] })).length, 0);
  const ui = await readFile(new URL("../src/components/product-journey-workspace.tsx", import.meta.url), "utf8");
  assert.match(ui, /data-testid="journey-stage-facts"/);
  assert.match(ui, /Datos destacados \(\{stage\.facts\.length\}\/\{JOURNEY_LIMITS\.facts\}\)/);
  assert.match(ui, /facts: completeFacts\(s\.facts\)/); // al guardar no viajan datos a medio completar
  assert.match(ui, /aria-label=\{`Quitar dato \$\{f\.label\.trim\(\) \|\| fi \+ 1\}`\}/);
});
