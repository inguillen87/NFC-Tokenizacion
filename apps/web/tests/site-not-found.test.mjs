import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("la web pública tiene un 404 propio, en tres idiomas y con salidas útiles", async () => {
  const page = await read("../src/app/not-found.tsx");
  for (const locale of ['"es-AR"', "en", '"pt-BR"']) assert.ok(page.includes(`${locale}: {`), `falta el idioma ${locale}`);
  assert.match(page, /const \{ locale \} = await getWebI18n\(\);/);
  for (const href of ['href="/"', 'href="/demo-lab"', 'href="/me"']) assert.ok(page.includes(href), `falta la salida ${href}`);
  assert.match(page, /robots: \{ index: false, follow: false \}/);
  assert.match(page, /<h1 id="not-found-title"/);
  // No promete más de lo que hace el sistema: los enlaces de lecturas anteriores vencen, no "dejan de existir".
  assert.match(page, /vencen a los pocos minutos/);
});

test("el 404 no depende de las hojas por ruta y respeta tema y movimiento reducido", async () => {
  const css = await read("../src/app/not-found.module.css");
  assert.match(css, /:global\(html\[data-theme="dark"\]\) \.page \{/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.ring \{ animation:/);
  assert.match(css, /\.action:focus-visible \{ outline: 3px solid var\(--nf-accent\)/);
  assert.match(css, /min-height: 3rem/);
  assert.doesNotMatch(css, /!important/);
});
