import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { projectMarketCoverage } from "../src/lib/market-coverage.ts";
import { batchTargetCountries, COUNTRY_CODES, countryCode, isOutsideTargetMarket, normalizeTargetCountries } from "../../../packages/core/src/index.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("los países se reconocen por código o por nombre y lo que no es un país se descarta", () => {
  assert.equal(COUNTRY_CODES.length, 249); assert.equal(new Set(COUNTRY_CODES).size, 249);
  assert.deepEqual(normalizeTargetCountries("Argentina, brasil; Países Bajos / cl, Narnia"), ["AR", "BR", "NL", "CL"]);
  assert.deepEqual(normalizeTargetCountries(["AR", "ar", "", null, 5]), ["AR"]);
  for (const value of ["--", "ZZ", "EU", "", undefined]) assert.equal(countryCode(value), null);
});

test("la lista nueva manda sobre el campo anterior, y vacía quiere decir sin mercado", () => {
  assert.deepEqual(batchTargetCountries({ target_countries: ["CL", "PE"], target_country: "AR" }), ["CL", "PE"]);
  assert.deepEqual(batchTargetCountries({ target_countries: [], target_market: "AR" }), []);
  assert.deepEqual(batchTargetCountries({ target_market: "CHILE" }), ["CL"]);
  assert.deepEqual(batchTargetCountries(null), []);
});

test("sin mercado elegido o sin país no se afirma nada", () => {
  assert.equal(isOutsideTargetMarket("CL", ["AR"]), true);
  for (const [country, targets] of [["AR", ["AR"]], ["CL", []], ["", ["AR"]], ["--", ["AR"]]]) assert.equal(isOutsideTargetMarket(country, targets), false);
});

test("una botella tocada en dos países cuenta una vez, y las etiquetas no salen en la respuesta", () => {
  const view = projectMarketCoverage({ bid: "L1", tenant_slug: "uno", product_name: " Malbec ", target_countries: ["AR"], countries: [
    { country: "AR", units: 2, touches: 3, uids: ["A", "B"], event_ids: ["3", "1"], cities: ["Mendoza", null], last_at: "2027-01-01T00:00:00+00:00" },
    { country: "CL", units: 2, touches: 2, uids: ["B", "C"], event_ids: ["9", "x"], confirmed: 1 },
    { country: "PE", units: 1, touches: 1, uids: ["C"], event_ids: ["7"] },
    { country: "", units: 1, touches: 4, uids: ["D"] },
  ] });
  assert.equal(view.units, 3); assert.equal(view.outsideUnits, 2); assert.equal(view.withoutCountry, 4); assert.equal(view.product, "Malbec");
  assert.deepEqual(view.countries.map((item) => [item.country, item.outside, item.lastEventId]), [["AR", false, "3"], ["CL", true, "9"], ["PE", true, "7"]]);
  assert.equal(view.countries[0].lastAt, "2027-01-01T00:00:00.000Z"); assert.doesNotMatch(JSON.stringify(view), /uids/);
});

test("si hay más unidades que las que se listan, se suman: nunca se informa de menos", () => {
  const view = projectMarketCoverage({ target_countries: ["AR"], countries: [{ country: "CL", units: 900, touches: 900, uids: Array.from({ length: 500 }, (_, i) => `U${i}`), event_ids: ["1"] }] });
  assert.equal(view.units, 900); assert.equal(view.outsideUnits, 900);
});

test("la consulta sólo cuenta toques físicos válidos, respeta la empresa de la sesión y pide permiso", () => {
  const route = read("../src/app/admin/market-coverage/route.ts");
  assert.match(route, /checkAdminWithPermission\(req, "events\.read_sensitive"\)/); assert.match(route, /forcedTenantSlug/);
  assert.match(route, /e\.source::text = 'real'/); assert.match(route, /e\.cmac_ok IS TRUE AND e\.allowlisted IS TRUE/); assert.match(route, /<> 'REPLAY_SUSPECT'/);
  assert.doesNotMatch(route, /INSERT|UPDATE|DELETE/);
});

test("guardar el mercado pide permiso, queda auditado y no toca el resto de la configuración", () => {
  const route = read("../src/app/admin/batches/[bid]/market/route.ts");
  assert.match(route, /checkAdminWithPermission\(req, "batch\.product\.configure"\)/); assert.match(route, /t\.slug = \$\{forcedTenantSlug\}/);
  assert.match(route, /COALESCE\(sdm_config, '\{\}'::jsonb\) \|\| \$\{JSON\.stringify\(patch\)\}::jsonb/); assert.match(route, /batch_market_updated/);
  assert.match(route, /market_country_invalid/);
});

test("el formulario anterior no pisa la lista de países y el reclamo usa la misma regla", () => {
  assert.match(read("../src/app/admin/batches/[bid]/product-config/route.ts"), /declared !== \(nextConfig\.target_market \|\| nextConfig\.target_country \|\| null\)/);
  const claim = read("../src/app/public/cta/claim-ownership/route.ts");
  assert.match(claim, /isGrayMarket = isOutsideTargetMarket\(scanCountry, targets\)/); assert.match(claim, /batchTargetCountries/);
});
