import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { cleanInlineValue, decideInlineEdit } from "../src/lib/inline-edit.ts";
import { crmVerdict } from "../src/lib/crm-verdict.ts";
import { saveBatchField } from "../src/lib/batch-field-save.ts";
import { buildActionCommands, buildBatchCommands, rankCommands } from "../src/lib/command-center.ts";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("confirming an inline value saves only a real and valid change", () => {
  assert.equal(cleanInlineValue("  Gran \n Reserva "), "Gran Reserva");
  assert.deepEqual(decideInlineEdit(" Malbec ", "Malbec", { maxLength: 20 }), { kind: "close" });
  assert.deepEqual(decideInlineEdit("Malbec 2026", "Malbec", { maxLength: 20 }), { kind: "save", value: "Malbec 2026" });
  assert.deepEqual(decideInlineEdit("  ", "Malbec", { maxLength: 20, required: "Escribí un nombre." }), { kind: "invalid", message: "Escribí un nombre." });
  assert.deepEqual(decideInlineEdit("", "SKU-1", { maxLength: 20 }), { kind: "save", value: "" });
  assert.equal(decideInlineEdit("x".repeat(21), "a", { maxLength: 20 }).kind, "invalid");
});

test("the batch list edits only what the account may change and never an editorial batch", async () => {
  const workbench = await read("../src/components/batch-workbench.tsx");
  assert.equal(workbench.match(/canConfigure&&!row\.editorial\?/g)?.length, 2);
  const editor = await read("../src/components/inline-edit.tsx");
  assert.match(editor, /catch \(error\) \{[\s\S]*setOptimistic\(null\)/, "si no se confirma, vuelve el valor anterior");
});

test("one field travels alone and a rejection comes back in plain words", async () => {
  const real = globalThis.fetch; const sent = [];
  const answer = (status, body) => { globalThis.fetch = async (url, init) => { sent.push([url, JSON.parse(init.body)]); return new Response(JSON.stringify(body), { status }); }; };
  try {
    answer(200, { ok: true }); await saveBatchField({ bid: "LOTE 1" }, "name", "Malbec"); await saveBatchField({ bid: "LOTE 1" }, "sku", "");
    assert.deepEqual(sent, [["/api/admin/batches/LOTE%201/product-config", { product_name: "Malbec" }], ["/api/admin/batches/LOTE%201/product-config", { sku: null }]]);
    answer(409, { ok: false, reason: "product_configuration_changed" });
    await assert.rejects(saveBatchField({ bid: "L" }, "name", "x"), /La ficha cambió mientras la editabas/);
    answer(200, { ok: false }); await assert.rejects(saveBatchField({ bid: "L" }, "name", "x"), /No se confirmó/);
  } finally { globalThis.fetch = real; }
});

test("the control center answers first and never calls unconfirmed data fine", () => {
  const base = { unavailable: false, total: 14, risk: 0, tags: 0, limitReached: false, range: "24h" };
  assert.deepEqual(crmVerdict(base), { tone: "good", title: "Nada para revisar", text: "14 lecturas en las últimas 24 horas, sin señales de riesgo.", review: false });
  assert.equal(crmVerdict({ ...base, unavailable: true }).tone, "calm");
  assert.match(crmVerdict({ ...base, total: 0, range: "1h" }).text, /en la última hora/);
  const risky = crmVerdict({ ...base, total: 50, risk: 9, tags: 1, limitReached: true });
  assert.equal(risky.title, "1 etiqueta para revisar"); assert.match(risky.text, /^9 de 50 lecturas .* encendieron una alerta/); assert.equal(risky.review, true); assert.match(risky.text, /puede haber más/);
});

test("Ctrl+K finds a batch by name, reference or SKU and runs an action", () => {
  const rows = [{ id: "1", bid: "DEMO-2026-02", tenant: "qa", name: "Selección Terroir", sku: "BAL-6", brand: "Marca", carrier: "", status: "active", quantity: 20, active: 10, inactive: 10, revoked: 0, editorial: false, expected: null }];
  for (const query of ["seleccion", "demo-2026", "bal-6", "marca"]) assert.equal(rankCommands(buildBatchCommands(rows, "es-AR"), query)[0]?.href, "/batches/DEMO-2026-02?tenant=qa", query);
  assert.equal(rankCommands(buildActionCommands("es-AR"), "modo oscuro")[0]?.id, "do-theme");
  assert.equal(rankCommands(buildActionCommands("pt-BR"), "imprimir")[0]?.id, "do-print");
});

test("the command window lives at the end of the document so a hidden header cannot hide it", async () => {
  const center = await read("../src/components/command-center.tsx");
  assert.match(center, /createPortal\(<dialog ref=\{dialogRef\}/);
  assert.match(await read("../src/components/executive-realtime-crm.tsx"), /dispatchEvent\(new Event\(COMMAND_CENTER_EVENT\)\)/);
});

test("springs are shared tokens, respect reduced motion and never override a component", async () => {
  const css = await read("../src/app/polish.css");
  assert.match(css, /--nexid-spring: linear\(0, /);
  const springs = css.slice(css.indexOf("/* 13."));
  assert.match(springs, /@media \(prefers-reduced-motion: no-preference\) \{\s*:where\(dialog\[open\]/);
});
