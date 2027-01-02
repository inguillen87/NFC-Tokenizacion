import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildTagCases, caseDevice, REVIEW_REASONS, tagCaseReport, tagCasesSummary } from "../src/lib/tag-cases.ts";
import { caseActionFailure, CaseLeftOpen, followTagCase, reopenTagCase, reviewTagCase } from "../src/lib/tag-case-actions.ts";

const at = (minute) => new Date(Date.UTC(2026, 11, 30, 12, minute)).toISOString();
const row = (id, over = {}) => ({ id, tenantSlug: "demo", bid: "LOTE-1", uidHex: "04AABBCCDD", productName: "Producto de prueba", result: "VALID", verdict: "valid", reason: "ok", readCounter: id, createdAt: at(id), location: null, device: null, ...over });
const repeat = (id, counter, over = {}) => row(id, { result: "REPLAY_SUSPECT", verdict: "replay_suspect", reason: "replay", readCounter: counter, ...over });
const phone = (os) => ({ os, browser: "Chrome", deviceType: "mobile" });
const incident = (over = {}) => ({ id: "inc-1", eventId: "8", status: "dismissed", version: 2, updatedAt: at(20), resolvedAt: at(20), ...over });

test("ocho repeticiones con el mismo número de toque son un solo caso, y no una copia", () => {
  const cases = buildTagCases([row(1, { readCounter: 159, device: phone("Android") }), ...[2, 3, 4, 5, 6, 7, 8, 9].map((id) => repeat(id, 159, { device: phone("Android") }))]);
  assert.equal(cases.length, 1);
  const [item] = cases;
  assert.equal(item.kind, "same-link"); assert.equal(item.tone, "calm"); assert.equal(item.riskCount, 8); assert.equal(item.lastRiskId, "9");
  assert.match(item.why[0], /Las 8 lecturas repetidas traen el toque n\.º 159/);
  assert.match(item.why.join(" "), /El toque original fue el 30\/12/);
  assert.match(item.unknown, /puede fallar/);
  const summary = tagCasesSummary(cases);
  assert.equal(summary.title, "1 etiqueta para revisar"); assert.match(summary.text, /Ninguna etiqueta parece una copia/);
});

test("las fechas que llegan como texto largo se comparan por instante, no por letra", () => {
  const text = (day, hour) => String(new Date(Date.UTC(2026, 11, day, hour)));
  const [item] = buildTagCases([row(1, { readCounter: 159, createdAt: text(30, 23) }), repeat(2, 159, { createdAt: text(31, 7) }), repeat(3, 159, { createdAt: text(32, 1) })]);
  assert.doesNotMatch(item.why.join(" "), /se tocó con normalidad/);
  const [later] = buildTagCases([row(1, { readCounter: 159, createdAt: text(30, 1) }), repeat(2, 159, { createdAt: text(30, 7) }), row(3, { readCounter: 160, createdAt: text(32, 1) })]);
  assert.match(later.why.join(" "), /se tocó con normalidad \(toque n\.º 160\)/);
  assert.equal(buildTagCases([repeat(2, 0)])[0].readings[0].counter, null);
});

test("el mismo enlace en varios equipos o zonas sube de tono, sin contar equipos que no se identifican", () => {
  const spread = buildTagCases([row(1), repeat(2, 1, { device: phone("Android") }), repeat(3, 1, { device: phone("iOS") }), repeat(4, 1, { device: phone("Windows") })])[0];
  assert.equal(spread.kind, "spreading-link"); assert.equal(spread.tone, "warn");
  const cities = buildTagCases([row(1), ...["Mendoza", "Lima", "Madrid"].map((city, index) => repeat(index + 2, 1, { location: { city, country: "" } }))])[0];
  assert.equal(cities.kind, "spreading-link");
  const unknown = buildTagCases([row(1), ...[2, 3, 4].map((id) => repeat(id, 1, { device: { os: "Unknown", browser: "Unknown", deviceType: "desktop" } }))])[0];
  assert.equal(unknown.kind, "same-link");
  assert.equal(caseDevice({ os: "Unknown", browser: "unknown", deviceType: "desktop" }), "");
});

test("una firma rechazada pesa más que las repeticiones y nunca se afirma que el producto sea falso", () => {
  const bad = (id) => row(id, { result: "INVALID", verdict: "invalid", reason: "cmac_mismatch", readCounter: null });
  const [one] = buildTagCases([row(1), bad(2), repeat(3, 1)]);
  assert.equal(one.kind, "bad-signature"); assert.equal(one.tone, "warn");
  assert.equal(buildTagCases([bad(2), bad(3), bad(4)])[0].tone, "bad");
  assert.match(one.unknown, /no dice por sí sola que el producto sea falso/);
});

test("cada etiqueta y cada empresa va por separado; las lecturas sanas no generan casos", () => {
  assert.deepEqual(buildTagCases([row(1), row(2)]), []);
  const cases = buildTagCases([repeat(1, 1), repeat(2, 1, { uidHex: "04FFFFFFFF" }), repeat(3, 1, { tenantSlug: "otra" }), repeat(4, 1, { uidHex: "" })]);
  assert.equal(cases.length, 3);
  assert.equal(tagCasesSummary([]).title, "Nada para revisar");
  assert.match(tagCasesSummary([], true).text, /puede haber más/);
});

test("un caso revisado queda cerrado hasta que aparece una señal posterior", () => {
  const rows = [row(1), repeat(8, 1)];
  assert.equal(buildTagCases(rows, [incident()])[0].state, "reviewed");
  assert.equal(buildTagCases(rows, [incident({ status: "investigating", resolvedAt: null })])[0].state, "following");
  const [again] = buildTagCases([...rows, repeat(30, 1)], [incident()]);
  assert.equal(again.state, "open"); assert.equal(again.again, 1);
});

test("el resumen para compartir explica el caso sin incluir la dirección de la lectura", () => {
  const text = tagCaseReport(buildTagCases([row(1), repeat(2, 1)])[0]);
  assert.match(text, /Qué no sabemos/); assert.doesNotMatch(text, /https?:|cmac|picc/i);
  for (const reasons of Object.values(REVIEW_REASONS)) assert.ok(reasons.length >= 2 && reasons.length <= 3);
});

async function withFetch(replies, run) {
  const calls = []; const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init.body), headers: init.headers }); const next = replies.shift(); if (next instanceof Error) throw next; return new Response(JSON.stringify(next.body), { status: next.status ?? 200 }); };
  try { await run(calls); } finally { globalThis.fetch = original; }
}
const saved = (over) => ({ body: { ok: true, incident: { id: "inc 1", status: "open", version: 1, eventId: 2, ...over } } });

test("cerrar abre el registro sobre la última alerta y lo cierra en el mismo paso", async () => {
  const [item] = buildTagCases([row(1), repeat(2, 1)]);
  await withFetch([saved(), saved({ status: "dismissed", version: 2 })], async (calls) => {
    const result = await reviewTagCase(item, "Fuimos nosotros");
    assert.equal(result.status, "dismissed");
    assert.deepEqual(calls.map((call) => call.url), ["/api/admin/incidents", "/api/admin/incidents/inc%201"]);
    assert.equal(calls[0].body.eventId, "2"); assert.equal(calls[0].body.severity, "low"); assert.equal(calls[0].body.tenantSlug, "demo");
    assert.equal(calls[1].body.expectedVersion, 1); assert.equal(calls[1].body.reason, "Fuimos nosotros"); assert.ok(calls[1].headers["idempotency-key"]);
  });
});

test("seguir un caso ya en seguimiento no escribe de nuevo, y deshacer usa la versión vigente", async () => {
  const following = { ...buildTagCases([row(1), repeat(2, 1)])[0], incident: { id: "inc", status: "investigating", version: 4, eventId: "2" } };
  await withFetch([], async (calls) => { await followTagCase(following, "A seguir"); assert.equal(calls.length, 0); });
  await withFetch([saved({ status: "investigating", version: 6 })], async (calls) => {
    await reopenTagCase({ ...following, incident: { ...following.incident, status: "dismissed", version: 5 } });
    assert.equal(calls[0].body.expectedVersion, 5); assert.equal(calls[0].body.status, "investigating");
  });
});

test("si no se pudo guardar, lo dice en palabras y no lo da por hecho", async () => {
  const [item] = buildTagCases([row(1), repeat(2, 1)]);
  await withFetch([{ status: 403, body: { ok: false, reason: "forbidden" } }], () => assert.rejects(reviewTagCase(item, "x"), /puede ver los casos, pero no cerrarlos/));
  await withFetch([new Error("red")], () => assert.rejects(reviewTagCase(item, "x"), /Sin conexión/));
  await withFetch([{ body: { ok: true } }], () => assert.rejects(reviewTagCase(item, "x"), /No se pudo guardar/));
  assert.match(caseActionFailure(409, "stale_version"), /Otra persona del equipo/);
});

test("si se abrió pero no se pudo cerrar, el segundo intento sigue desde ese registro", async () => {
  const [item] = buildTagCases([row(1), repeat(2, 1)]);
  await withFetch([saved({ id: "inc" }), { status: 500, body: null }, saved({ id: "inc", status: "dismissed", version: 2 })], async (calls) => {
    const error = await reviewTagCase(item, "Fuimos nosotros").catch((reason) => reason);
    assert.ok(error instanceof CaseLeftOpen); assert.match(error.message, /quedó abierto/);
    assert.equal((await reviewTagCase({ ...item, incident: error.incident }, "Fuimos nosotros")).status, "dismissed");
    assert.equal(calls.filter((call) => call.url === "/api/admin/incidents").length, 1);
  });
});

test("la pantalla de riesgos abre en los casos y el dibujo se puede recorrer con teclado", () => {
  const page = readFileSync(new URL("../src/app/(app)/risk-analytics/page.tsx", import.meta.url), "utf8");
  const board = readFileSync(new URL("../src/components/tag-cases-board.tsx", import.meta.url), "utf8");
  const ladder = readFileSync(new URL("../src/components/touch-ladder.tsx", import.meta.url), "utf8");
  const ladderCss = readFileSync(new URL("../src/components/touch-ladder.module.css", import.meta.url), "utf8");
  assert.match(page, /TagCasesBoard/); assert.match(page, /incidents\?limit=100/);
  assert.match(board, /Qué no sabemos/); assert.match(board, /Deshacer/);
  assert.match(ladder, /ArrowRight/); assert.match(ladderCss, /prefers-reduced-motion/);
});
