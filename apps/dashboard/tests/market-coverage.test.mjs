import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildMarketCases, parseMarketCoverage } from "../src/lib/market-coverage.ts";
import { COUNTRY_GROUPS, COUNTRY_OPTIONS, findCountries, marketSummary, sameMarket, saveBatchMarket } from "../src/lib/markets.ts";
import { buildTagCases, REVIEW_REASONS, tagCaseReport, tagCasesSummary } from "../src/lib/tag-cases.ts";
import { completeTranslations, ELABEL_LANGUAGES, marketLanguages, translateIngredient } from "../src/lib/wine-elabel-languages.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const country = (code, units, outside, over = {}) => ({ country: code, units, touches: units, confirmed: 0, cities: [], firstAt: null, lastAt: "2026-12-30T12:00:00.000Z", lastEventId: `${code.charCodeAt(0)}${units}`, eventIds: [`${code.charCodeAt(0)}${units}`], outside, ...over });
const batch = (countries, over = {}) => ({ bid: "L1", tenant: "demo", product: "Malbec", targets: ["AR"], countries, units: 10, outsideUnits: countries.filter((item) => item.outside).reduce((total, item) => total + item.units, 0), withoutCountry: 0, ...over });

test("una unidad afuera se cuenta con calma; varias juntas suben de tono", () => {
  const [one] = buildMarketCases([batch([country("AR", 9, false), country("CL", 1, true)])]);
  assert.equal(one.tone, "calm"); assert.equal(one.headline, "Una unidad apareció fuera de su mercado"); assert.match(one.explain, /viaje o un regalo/); assert.match(one.unknown, /VPN/);
  const [some] = buildMarketCases([batch([country("CL", 3, true)])]); assert.equal(some.tone, "warn");
  const [many] = buildMarketCases([batch([country("CL", 6, true, { confirmed: 2, cities: ["Santiago"] })])]);
  assert.equal(many.tone, "bad"); assert.match(many.why.join(" "), /Chile: 6 unidades \(Santiago\)/); assert.match(many.why.join(" "), /2 toques se confirmaron/); assert.doesNotMatch(many.unknown, /VPN/);
  assert.match(many.why.join(" "), /Un enlace reenviado a otro país no cuenta/);
  assert.doesNotMatch(JSON.stringify([one, some, many].map(({ headline, explain }) => headline + explain)), /contraband|ilegal|robad/i);
});

test("sin mercado elegido, o con todo adentro, no hay caso", () => {
  assert.deepEqual(buildMarketCases([batch([country("CL", 6, false)], { targets: [] }), batch([country("AR", 6, false)])]), []);
});

test("un caso de mercado y uno de etiqueta no se confunden aunque compartan la lectura", () => {
  const coverage = [batch([country("CL", 2, true, { eventIds: ["8"], lastEventId: "8" })])];
  const incident = { id: "i", eventId: "8", status: "dismissed", version: 2, title: "2 unidades aparecieron fuera de su mercado · Malbec", updatedAt: "2026-12-31T00:00:00Z", resolvedAt: "2026-12-31T00:00:00Z" };
  assert.equal(buildMarketCases(coverage, [incident])[0].state, "reviewed");
  assert.equal(buildMarketCases(coverage, [{ ...incident, title: "Se volvió a abrir un enlace" }])[0].state, "open");
  const again = buildMarketCases([batch([country("CL", 3, true, { eventIds: ["9", "8"], lastEventId: "9", lastAt: "2027-01-02T00:00:00Z" })])], [incident])[0];
  assert.equal(again.state, "open"); assert.equal(again.again, 1);
  const row = { id: 8, tenantSlug: "demo", bid: "L1", uidHex: "04AA", result: "REPLAY_SUSPECT", verdict: "replay_suspect", reason: "replay", createdAt: "2026-12-30T12:00:00Z" };
  assert.equal(buildTagCases([row], [incident])[0].state, "open");
});

test("el resumen habla de lotes cuando son lotes, y el texto para compartir también", () => {
  const cases = buildMarketCases([batch([country("CL", 1, true)])]);
  assert.deepEqual([tagCasesSummary(cases).title, tagCasesSummary(cases).text], ["1 caso para revisar", "Un lote se tocó en un país donde no se vende."]);
  assert.match(tagCaseReport(cases[0]), /^.*\nLote L1\n/); assert.ok(REVIEW_REASONS.market.length === 3);
});

test("una respuesta rara del servidor no se convierte en cero", () => {
  for (const value of [null, {}, { ok: false }, { ok: true, batches: "x" }]) assert.equal(parseMarketCoverage(value).available, false);
  const parsed = parseMarketCoverage({ ok: true, batches: [{ bid: "L1", targets: ["AR", "??"], countries: [{ country: "CL", touches: 2, units: 1, outside: true }, { country: "??", touches: 1 }, { country: "PE", touches: 0 }] }, { bid: 5 }] });
  assert.equal(parsed.batches.length, 1); assert.deepEqual(parsed.batches[0].targets, ["AR"]); assert.equal(parsed.batches[0].countries.length, 1);
});

test("los países se encuentran como los nombra la gente", () => {
  assert.equal(COUNTRY_OPTIONS.length, 249);
  for (const [query, code] of [["holan", "NL"], ["eeuu", "US"], ["peru", "PE"], ["inglat", "GB"], ["AR", "AR"], ["bajos", "NL"], ["chil", "CL"]]) assert.equal(findCountries(query)[0]?.code, code, query);
  assert.deepEqual(findCountries("narnia"), []);
});

test("el mercado se dice en palabras y un grupo completo se nombra como grupo", () => {
  const mercosur = COUNTRY_GROUPS.find((group) => group.id === "mercosur").codes;
  assert.equal(marketSummary([]), ""); assert.equal(marketSummary(["AR", "BR"]), "Argentina y Brasil"); assert.equal(marketSummary([...mercosur, "CL"]), "el Mercosur y Chile");
  assert.equal(marketSummary(["AR", "BR", "CL", "PE", "UY"]), "Argentina, Brasil y 3 países más");
  assert.equal(COUNTRY_GROUPS.find((group) => group.id === "ue").codes.length, 27); assert.ok(sameMarket(["AR", "BR"], ["BR", "AR"]));
});

test("guardar el mercado explica cada falla y no la da por hecha", async () => {
  const original = globalThis.fetch; const calls = [];
  const reply = (status, body) => { globalThis.fetch = async (url, init) => { calls.push([url, init.method, init.body]); if (!status) throw new Error("red"); return new Response(JSON.stringify(body), { status }); }; };
  try {
    reply(200, { ok: true, target_countries: ["CL"] }); assert.deepEqual(await saveBatchMarket("L 1", ["CL"]), ["CL"]);
    assert.deepEqual(calls[0], ["/api/admin/batches/L%201/market", "POST", '{"target_countries":["CL"]}']);
    reply(403, { ok: false }); await assert.rejects(saveBatchMarket("L1", []), /no puede cambiar el mercado/);
    reply(0); await assert.rejects(saveBatchMarket("L1", []), /Sin conexión/);
    reply(500, {}); await assert.rejects(saveBatchMarket("L1", []), /quedó como estaba/);
  } finally { globalThis.fetch = original; }
});

test("los permisos y el buscador conocen la función nueva", () => {
  const policy = read("../src/lib/permission-policy.ts");
  assert.match(policy, /market\$\/\.test\(normalizedPath\)\) \{\n\s+return "batch\.product\.configure";/); assert.match(policy, /normalizedPath === "market-coverage"\) \{\n\s+return "events\.read_sensitive";/);
  const source = read("../src/lib/command-center.ts"); assert.match(source, /key: "market"/); assert.match(source, /task\.key \?\? task\.destination/);
});

test("la etiqueta europea dice qué idiomas faltan según dónde se vende, y admite lo que no tiene", () => {
  const view = marketLanguages(["AR", "ES", "NL", "DE", "CZ"], ["de"]);
  assert.deepEqual(view.missing.map((item) => item.code), ["nl"]); assert.deepEqual(view.unsupported.map((item) => item.name), ["checo"]); assert.equal(view.inUnion, true);
  assert.equal(marketLanguages(["AR", "US"], []).inUnion, false);
});

test("el glosario completa lo que conoce, respeta lo escrito y no adivina", () => {
  assert.equal(translateIngredient("regulador de acidez: ácido tartárico y ácido láctico", "nl"), "zuurteregelaar: wijnsteenzuur, melkzuur");
  assert.equal(translateIngredient("Uvas", "fi"), "Viinirypäleet"); assert.equal(translateIngredient("tanino de roble", "en"), null);
  const empty = Object.fromEntries(ELABEL_LANGUAGES.map(([code]) => [code, { ingredients: "", allergens: "" }]));
  const done = completeTranslations(["Uvas", "conservante: sulfitos"], ["sulfitos"], { ...empty, en: { ingredients: "My grapes", allergens: "" } });
  assert.equal(done.completed.length, ELABEL_LANGUAGES.length - 1); assert.equal(done.translations.en.ingredients, "My grapes"); assert.equal(done.translations.pl.allergens, "siarczyny");
  const partial = completeTranslations(["Uvas", "tanino de roble"], [], empty); assert.equal(partial.completed.length, 0); assert.deepEqual(partial.unknown, ["tanino de roble"]);
});

test("el selector es un diálogo con salida, y el gráfico no depende sólo del color", () => {
  const picker = read("../src/components/market-picker.tsx"); assert.match(picker, /showModal\(\)/); assert.match(picker, /Cerrar sin guardar/); assert.match(picker, /Deshacer/); assert.match(picker, /createPortal/);
  const spread = read("../src/components/market-spread.tsx"); assert.match(spread, /<em>Fuera<\/em>/); assert.match(spread, /role="tooltip"/);
  assert.match(read("../src/components/market-spread.module.css"), /repeating-linear-gradient/); assert.match(read("../src/components/market-picker.module.css"), /prefers-reduced-motion/);
});
