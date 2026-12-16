import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeWineElabel, publicWineElabel } from "../src/lib/wine-elabel.ts";

const base = {
  published: true,
  ingredients: ["Uvas", "conservante: sulfitos", "regulador de acidez: ácido tartárico"],
  allergens: ["sulfitos"],
  nutrition: { energyKj: 355, fat: 0, saturates: 0, carbohydrate: 2.6, sugars: 0.6, protein: 0, salt: 0 },
  negligibleFatProteinSalt: true,
};

test("no publica una etiqueta que la bodega no marcó como publicada", () => {
  assert.equal(normalizeWineElabel({ ...base, published: false }, { productName: "Malbec" }), null);
  assert.equal(normalizeWineElabel({ ...base, published: "true" }, { productName: "Malbec" }), null);
});

test("exige ingredientes, energía y nombre de producto", () => {
  assert.equal(normalizeWineElabel({ ...base, ingredients: [] }, { productName: "Malbec" }), null);
  assert.equal(normalizeWineElabel({ ...base, nutrition: {} }, { productName: "Malbec" }), null);
  assert.equal(normalizeWineElabel(base, {}), null);
});

test("completa kcal desde kJ y toma datos del producto del lote", () => {
  const label = normalizeWineElabel(base, { productName: "Gran Reserva Malbec", producer: "Bodega Balmec", vintage: "2022", alcohol: "14.5%", bottle: "750ml" });
  assert.equal(label.nutrition.energyKcal, 85);
  assert.equal(label.alcoholPct, 14.5);
  assert.equal(label.netVolume, "750ml");
  assert.deepEqual(label.texts.es.allergens, ["sulfitos"]);
});

test("acepta traducciones válidas y descarta idiomas no soportados o valores fuera de rango", () => {
  const label = normalizeWineElabel({ ...base, productName: "Malbec", nutrition: { ...base.nutrition, sugars: 900 }, translations: { en: { ingredients: ["Grapes", "preservative: sulphites"], allergens: ["sulphites"] }, xx: { ingredients: ["?"] } } });
  assert.deepEqual(Object.keys(label.texts).sort(), ["en", "es"]);
  assert.equal(label.nutrition.sugars, null);
});

test("rechaza identificadores inválidos antes de consultar la base", async () => {
  await assert.rejects(() => publicWineElabel("Bad Tenant", "X"), /wine_elabel_scope_required/);
});

test("la ruta pública no registra visitas ni lee cookies", () => {
  const route = readFileSync(new URL("../src/app/public/e-label/route.ts", import.meta.url), "utf8");
  const lib = readFileSync(new URL("../src/lib/wine-elabel.ts", import.meta.url), "utf8");
  for (const source of [route, lib]) {
    assert.doesNotMatch(source, /INSERT|cookies\(|x-forwarded-for|recordEvent|logEvent/i);
  }
});

test("el borrador del panel se limpia y publicar exige ingredientes, energía y nombre", async () => {
  const { sanitizeWineElabelDraft, wineElabelPublishProblems } = await import("../src/lib/wine-elabel.ts");
  const draft = sanitizeWineElabelDraft({ published: true, ingredients: ["  Uvas ", "", 5], nutrition: { energyKcal: "82,5", salt: -1 }, translations: { en: { ingredients: ["Grapes"] }, zz: { ingredients: ["x"] } } });
  assert.deepEqual(draft.ingredients, ["Uvas", "5"]);
  assert.equal(draft.nutrition.energyKcal, 82.5);
  assert.equal(draft.nutrition.salt, null);
  assert.deepEqual(Object.keys(draft.translations), ["en"]);
  assert.deepEqual(wineElabelPublishProblems(draft, "Malbec"), []);
  assert.deepEqual(wineElabelPublishProblems(sanitizeWineElabelDraft({}), null).sort(), ["energy_required", "ingredients_required", "product_name_required"]);
});

test("la ruta de administración exige permiso, respeta la empresa de la sesión y audita", () => {
  const route = readFileSync(new URL("../src/app/admin/batches/[bid]/e-label/route.ts", import.meta.url), "utf8");
  assert.match(route, /checkAdminWithPermission\(req, PERMISSION\)/);
  assert.match(route, /PERMISSION = "batch\.product\.configure"/);
  assert.match(route, /forcedTenantSlug/);
  assert.match(route, /logAuditEvent/);
});
