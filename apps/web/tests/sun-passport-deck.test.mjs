import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { passportTabForAnchor, PASSPORT_TABS } from "../src/app/sun/sun-passport-deck-model.ts";

const read = (path) => readFile(new URL(`../src/app/sun/${path}`, import.meta.url), "utf8");

test("un enlace interno abre la sección que contiene su destino", () => {
  assert.equal(passportTabForAnchor("geo-trace", "origen", true), "origen");
  assert.equal(passportTabForAnchor("sun-summary", undefined, true), null);
  assert.equal(passportTabForAnchor("qr-engagement", undefined, false), "servicios");
  assert.equal(passportTabForAnchor("", undefined, false), null);
  assert.equal(passportTabForAnchor("x", "desconocida", true), null);
});

test("el resultado de la lectura nunca queda dentro de una sección plegable", async () => {
  const page = await read("page.tsx");
  const deck = page.indexOf("<SunPassportDeck />");
  assert.ok(deck > page.indexOf('id="sun-summary"'));
  assert.ok(deck > page.indexOf("<ProductNotices"));
  assert.ok(page.indexOf("data-passport-panel=") > deck);
  for (const { id } of PASSPORT_TABS) assert.match(page, new RegExp(`data-passport-panel="${id}"`));
});

test("sin la barra activa o al imprimir se ven todas las secciones", async () => {
  const css = await read("passport-frame.css");
  assert.match(css, /@media not print \{\s*\[data-passport-tab="producto"\]/);
  for (const { id } of PASSPORT_TABS) assert.ok(css.includes(`[data-passport-tab="${id}"] > [data-passport-panel]:not([data-passport-panel="${id}"])`));
});
