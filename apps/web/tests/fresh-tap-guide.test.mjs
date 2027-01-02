import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { detectTapPhone, freshTapCopy } from "../src/app/sun/fresh-tap-copy.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const shape = (value) => Array.isArray(value) ? value.map(shape) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : typeof value;
const words = (value) => typeof value === "string" ? [value] : Object.values(value).flatMap(words);

test("la ayuda existe completa en los tres idiomas", () => {
  assert.deepEqual(Object.keys(freshTapCopy).sort(), ["en", "es-AR", "pt-BR"]);
  for (const copy of Object.values(freshTapCopy)) {
    assert.deepEqual(shape(copy), shape(freshTapCopy["es-AR"]));
    for (const text of words(copy)) assert.ok(text.trim().length > 1);
  }
});

test("elige el teléfono de la persona y deja cambiarlo", () => {
  assert.equal(detectTapPhone("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), "iphone");
  assert.equal(detectTapPhone("Mozilla/5.0 (Linux; Android 15; Pixel 9)"), "android");
  assert.equal(detectTapPhone(""), "android");
  const guide = read("../src/app/sun/fresh-tap-guide.tsx");
  assert.match(guide, /aria-pressed=\{phone === kind\}/); assert.match(guide, /aria-live="polite"/);
});

test("no promete autenticidad ni acusa: un enlace no prueba nada por sí solo", () => {
  const all = Object.values(freshTapCopy).flatMap(words).join(" ");
  assert.doesNotMatch(all, /es falso|é falso|is fake|garantiza|garante|guarantee/i);
  assert.match(freshTapCopy["es-AR"].linkTitle, /no prueba/);
});

test("aparece sólo ante un enlace ya usado o guardado, sin reemplazar la explicación existente", () => {
  const page = read("../src/app/sun/page.tsx");
  assert.match(page, /\(isReplay \|\| isSnapshotView\) && !isQrScan \? <FreshTapGuide/);
  assert.match(page, /No recargues este enlace/);
  assert.match(page, /reportNavigation\.canReport \? reportNavigation\.href : undefined/);
});

test("respeta movimiento reducido y deja botones cómodos para el dedo", () => {
  const css = read("../src/app/sun/fresh-tap-guide.module.css");
  assert.match(css, /prefers-reduced-motion: no-preference/); assert.match(css, /min-height: 3rem/); assert.doesNotMatch(css, /infinite/);
});
