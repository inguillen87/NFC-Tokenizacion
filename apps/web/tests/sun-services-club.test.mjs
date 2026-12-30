import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("sin promoción puntual, el club de la marca sólo aparece con un programa informado por la empresa", async () => {
  const hub = await readFile(new URL("../src/app/sun/sun-services-hub.tsx", import.meta.url), "utf8");
  // No se inventa en demos ni cuando la configuración de la marca no está disponible.
  assert.match(hub, /const clubProgram = !isDemo && configured\.state !== "unavailable" \? configured\.configuration\?\.program \?\? null : null;/);
  assert.match(hub, /\{clubProgram \? \(\s*<p data-testid="sun-services-club"/);
  // El nombre del club y los puntos son datos de la empresa: no pasan por el traductor.
  assert.match(hub, /<strong data-sun-server-evidence="true"[^>]*>\{clubProgram\.name\}<\/strong>/);
  assert.match(hub, /clubProgram\.pointsPerValidTap \? <>/);
  assert.match(hub, /<a href="\/me\/rewards"/);
  // La frase original se conserva: el club se suma, no reemplaza la falta de promoción.
  assert.match(hub, /La marca no publicó una promoción para este producto/);
});

test("el botón de opinión se lee en claro y en oscuro y no aplasta el texto en columnas angostas", async () => {
  const css = await readFile(new URL("../src/app/sun/product-reviews.module.css", import.meta.url), "utf8");
  assert.match(css, /\.invite \{ flex-wrap: wrap; \}/);
  assert.match(css, /\.invite > div \{ flex: 1 1 14rem; min-width: 0; \}/);
  assert.match(css, /text-decoration: none; color: #06281f; background: var\(--passport-accent, #0d9488\)/);
  assert.match(css, /:global\(html:is\(\.theme-light, \[data-theme="light"\]\)\) \.cta \{ color: #fff; \}/);
});
