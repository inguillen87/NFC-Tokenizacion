import test from "node:test";
import assert from "node:assert/strict";
import { preferTapLanguage, primaryBrowserLanguage } from "../src/lib/tap-language.ts";

test("un teléfono en castellano no recibe portugués aunque la IP figure en Brasil", () => {
  assert.equal(preferTapLanguage({ lang: "pt-BR", source: "nfc", savedLocale: null, acceptLanguage: "es-AR,es;q=0.9,en;q=0.8" }), "es-AR");
  assert.equal(preferTapLanguage({ lang: "pt-BR", source: "nfc", savedLocale: null, acceptLanguage: "es-419,es;q=0.9" }), "es-AR");
});

test("el idioma elegido antes por la persona gana sobre el teléfono y sobre la IP", () => {
  assert.equal(preferTapLanguage({ lang: "pt-BR", source: "nfc", savedLocale: "en", acceptLanguage: "es-AR" }), "en");
});

test("un teléfono brasileño de viaje en Argentina sigue en portugués", () => {
  assert.equal(preferTapLanguage({ lang: "es-AR", source: "nfc", savedLocale: null, acceptLanguage: "pt-BR,pt;q=0.9,en;q=0.5" }), "pt-BR");
});

test("sin idioma utilizable en el teléfono se conserva el del enlace", () => {
  assert.equal(preferTapLanguage({ lang: "pt-BR", source: "nfc", savedLocale: "xx", acceptLanguage: "" }), "pt-BR");
  assert.equal(preferTapLanguage({ lang: "es-AR", source: "nfc", savedLocale: null, acceptLanguage: "fr-FR,de;q=0.8" }), "es-AR");
});

test("fuera del tap el parámetro lang se respeta tal cual", () => {
  assert.equal(preferTapLanguage({ lang: "en", source: "demo-lab", savedLocale: "es-AR", acceptLanguage: "es-AR" }), "en");
  assert.equal(preferTapLanguage({ lang: null, source: null, savedLocale: "es-AR", acceptLanguage: "es-AR" }), null);
});

test("el idioma principal respeta los pesos q y no confunde subcadenas", () => {
  assert.equal(primaryBrowserLanguage("en;q=0.3, es-AR;q=0.9"), "es-AR");
  assert.equal(primaryBrowserLanguage("fr-FR, en;q=0.5"), "en");
  assert.equal(primaryBrowserLanguage("*"), null);
});
