import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import postcss from "postcss";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const css = postcss.parse(await read("../src/app/phone.css"));

test("phone rules never reach a computer screen", () => {
  for (const node of css.nodes) if (node.type !== "comment") {
    assert.equal(node.type, "atrule"); assert.match(node.params, /^\(max-width: 639px\)/);
  }
});

test("a folded list says how many there are and can always be opened", async () => {
  const { PhoneFold } = await import("../src/components/phone-fold.tsx");
  const list = (count) => renderToStaticMarkup(React.createElement(PhoneFold, { as: "ul", count, limit: 5, noun: "beneficios", children: null }));
  assert.match(list(9), /<ul[^>]*data-phone-fold="5"/);
  assert.match(list(9), /aria-expanded="false"[^>]*sm:hidden[^>]*>Ver los 9 beneficios/);
  assert.doesNotMatch(list(5), /data-phone-fold|<button/, "si entra todo, no hay nada que plegar");
});

test("every fold limit in use has its rule", async () => {
  const source = await read("../src/app/phone.css");
  for (const limit of [4, 5, 6]) assert.ok(source.includes(`[data-phone-fold="${limit}"] > :nth-child(n + ${limit + 1})`));
});

test("saved products keep their full accessible name when the button covers the card", async () => {
  const source = await read("../src/app/phone.css"), workspace = await read("../src/components/tenant-marketplace-workspace.tsx");
  assert.match(workspace, /aria-pressed=\{resource\?\.id === item\.id\}.{0,120}>Revisar \{item\.title/);
  const rule = source.match(/article > button \{([^}]+)\}/)[1];
  assert.match(rule, /inset: 0/); assert.doesNotMatch(rule, /display: none|visibility: hidden/);
});

test("offer states and kinds are read in Spanish", async () => {
  const { statusLabelEs, offerTypeLabelEs } = await import("../src/lib/status-label.ts");
  assert.equal(statusLabelEs("completed"), "Completado"); assert.equal(offerTypeLabelEs("p2p_resale"), "Reventa entre personas");
});

test("a swipeable row cannot widen the card around it", async () => {
  // Una fila con elementos que no se achican, dentro de una grilla, empujaba la tarjeta fuera de la pantalla.
  const source = await read("../src/app/phone.css");
  assert.match(source, /\.dashboard-main \.grid > \*,\s*\.dashboard-main \.grid > \* > ul \{ min-width: 0; \}/);
});
