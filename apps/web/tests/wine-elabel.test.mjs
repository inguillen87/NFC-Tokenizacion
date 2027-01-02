import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chooseElabelLocale, highlightAllergens, parseElabelResponse, textsFor, SAMPLE_ELABEL, ELABEL_COPY, ELABEL_LOCALES, NUTRIENTS } from "../src/lib/wine-elabel.ts";

test("elige idioma: ?lang, después el navegador, después el de la bodega", () => {
  assert.equal(chooseElabelLocale("de", "es-AR,es;q=0.9"), "de");
  assert.equal(chooseElabelLocale("xx", "it-IT,it;q=0.9,en;q=0.8"), "it");
  assert.equal(chooseElabelLocale(null, "ja-JP", "fr"), "fr");
});

test("todos los idiomas tienen todas las filas nutricionales", () => {
  for (const code of ELABEL_LOCALES) for (const key of NUTRIENTS) assert.ok(ELABEL_COPY[code].rows[key], `${code}.${key}`);
});

test("resalta alérgenos dentro del ingrediente sin perder texto", () => {
  const parts = highlightAllergens("conservante: Sulfitos", ["sulfitos"]);
  assert.equal(parts.map((p) => p.text).join(""), "conservante: Sulfitos");
  assert.deepEqual(parts.filter((p) => p.allergen).map((p) => p.text), ["Sulfitos"]);
});

test("si falta la traducción usa el idioma de la bodega y lo avisa", () => {
  const label = { ...SAMPLE_ELABEL, texts: { es: SAMPLE_ELABEL.texts.es } };
  const r = textsFor(label, "de");
  assert.equal(r.translated, false);
  assert.equal(r.texts.ingredients[0], "Uvas");
});

test("solo acepta respuestas de la API del mismo lote que no registran visitas", () => {
  const ok = { ok: true, protocol: "nexid.wine-elabel.v1", scope: { tenant: "t", bid: "B1" }, recordsVisits: false, label: SAMPLE_ELABEL };
  assert.ok(parseElabelResponse(ok, "t", "B1"));
  assert.equal(parseElabelResponse({ ...ok, scope: { tenant: "otro", bid: "B1" } }, "t", "B1"), null);
  assert.equal(parseElabelResponse({ ...ok, recordsVisits: true }, "t", "B1"), null);
});

test("la página de etiqueta no carga asistente ni aviso de instalación", async () => {
  const bot = await readFile(new URL("../src/components/contextual-helpbot.tsx", import.meta.url), "utf8");
  const pwa = await readFile(new URL("../src/components/pwa-install-prompt.tsx", import.meta.url), "utf8");
  assert.match(bot, /startsWith\("\/e\/"\)/);
  assert.match(pwa, /startsWith\("\/e\/"\)/);
  const view = await readFile(new URL("../src/components/wine-elabel-view.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(view, /"use client"|fetch\(|cookie/i);
});

test("el pasaporte enlaza la etiqueta solo si la bodega la publicó y nunca fuera de /e/", async () => {
  const link = await readFile(new URL("../src/app/sun/wine-elabel-link.tsx", import.meta.url), "utf8");
  assert.match(link, /body\.published === true && typeof body\.path === "string" && body\.path\.startsWith\("\/e\/"\)/);
  assert.match(link, /if \(!path\) return null;/);
  const page = await readFile(new URL("../src/app/sun/page.tsx", import.meta.url), "utf8");
  assert.match(page, /<WineElabelLink tenant=\{String\(result\.identity\?\.tenantSlug\|\|""\)\}[^>]*enabled=\{!isDemoPreview/);
});

test("el botón de Google Wallet solo aparece tras tap fresco y solo redirige a pay.google.com", async () => {
  const src = await readFile(new URL("../src/app/sun/google-wallet-button.tsx", import.meta.url), "utf8");
  assert.match(src, /if \(!enabled \|\| !available \|\| !freshToken\) return null;/);
  assert.match(src, /body\.saveUrl\.startsWith\("https:\/\/pay\.google\.com\/gp\/v\/save\/"\)/);
  const page = await readFile(new URL("../src/app/sun/page.tsx", import.meta.url), "utf8");
  assert.match(page, /<GoogleWalletButton [^>]*enabled=\{!isDemoPreview && !isQrScan && result\.ok===true && isFreshCommercialTap/);
});

test("la tarjeta de premio aparece solo tras tap fresco y solo enlaza a Google Wallet", async () => {
  const src = await readFile(new URL("../src/app/sun/prize-card.tsx", import.meta.url), "utf8");
  assert.match(src, /if \(!data \|\| data\.result\.status === "none"\) return null;/);
  assert.match(src, /startsWith\("https:\/\/pay\.google\.com\/gp\/v\/save\/"\)/);
  const page = await readFile(new URL("../src/app/sun/page.tsx", import.meta.url), "utf8");
  assert.match(page, /<PrizeCard [^>]*enabled=\{!isDemoPreview && !isQrScan && result\.ok===true && isFreshCommercialTap/);
});

test("la etiqueta habla once idiomas, completos y con las mismas filas que el castellano", async () => {
  const { elabelShareText } = await import("../src/lib/wine-elabel.ts");
  assert.equal(ELABEL_LOCALES.length, 11);
  const keys = Object.keys(ELABEL_COPY.es).sort();
  for (const code of ELABEL_LOCALES) {
    assert.deepEqual(Object.keys(ELABEL_COPY[code]).sort(), keys, code);
    assert.equal(SAMPLE_ELABEL.texts[code].ingredients.length, 3, code);
    if (code !== "es") assert.notEqual(elabelShareText({ ...SAMPLE_ELABEL, defaultLocale: code }).title, elabelShareText(SAMPLE_ELABEL).title, code);
  }
  const api = await readFile(new URL("../../api/src/lib/wine-elabel.ts", import.meta.url), "utf8");
  assert.ok(api.includes(JSON.stringify([...ELABEL_LOCALES]).replaceAll(",", ", ")), "la API acepta los mismos idiomas");
});

test("desde el pasaporte, la etiqueta se abre en el idioma del teléfono si el pasaporte no lo tiene", async () => {
  const { elabelLinkLocale } = await import("../src/lib/wine-elabel.ts");
  assert.equal(elabelLinkLocale("en", ["nl-NL", "en"]), "nl"); assert.equal(elabelLinkLocale("pt-BR", ["pt-BR"]), "pt");
  assert.equal(elabelLinkLocale("en", ["es-AR"]), "en", "si la persona eligió inglés, se respeta"); assert.equal(elabelLinkLocale("es-AR", ["ja-JP"]), "es"); assert.equal(elabelLinkLocale("es-AR"), "es");
});
