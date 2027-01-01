import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { formatDeviceMoment } from "../src/app/me/_components/device-moment.ts";

const read = (path) => readFile(new URL(`../src/app/me/${path}`, import.meta.url), "utf8");

test("la hora del teléfono usa su zona y no inventa fechas inválidas", () => {
  assert.match(formatDeviceMoment("2026-10-06T22:32:00.000Z", "America/Argentina/Buenos_Aires"), /19:32/);
  assert.match(formatDeviceMoment("2026-10-06T22:32:00.000Z", "UTC"), /22:32/);
  assert.equal(formatDeviceMoment("no es fecha"), null);
});

test("las secciones de la cuenta quedan montadas, con teclado, enlaces directos e impresión", async () => {
  const [tabs, css] = await Promise.all([read("_components/portal-tabs.tsx"), read("_components/portal-tabs.module.css")]);
  for (const contract of [/role="tablist"/, /role="tab"/, /role="tabpanel"/, /aria-selected=\{tab\.id === active\}/, /hidden=\{tab\.id !== active\}/, /ArrowRight/, /hashchange/]) assert.match(tabs, contract);
  assert.match(css, /@media print \{[^}]*\} \.panel\[hidden\] \{ display: block; \}/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("una sección que no pudo cargarse se avisa desde su pestaña, sin mostrar cero", async () => {
  const page = await read("experiences/page.tsx");
  assert.match(page, /model\.reviews\.status === "unavailable" \? "No se pudieron cargar"/);
  assert.match(page, /model\.offers\.status === "unavailable" \? "No se pudieron cargar"/);
});

test("la tarjeta de puntos se queda quieta en táctil o con movimiento reducido", async () => {
  const [card, css] = await Promise.all([read("wallet/tilt-card.tsx"), read("wallet/wallet-card.module.css")]);
  assert.match(card, /event\.pointerType !== "mouse" \|\| window\.matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.card \{ transform: none/);
});
