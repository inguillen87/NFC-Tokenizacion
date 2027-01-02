import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as status from "../src/lib/certificate-status.ts";

const { certificateSummary, certificateView } = status;
const minted = (patch = {}) => ({ id: "a", status: "reconciling", tx_hash: "0x1", token_id: "18", ...patch });
const check = (state, patch = {}) => ({ request_id: "a", state, receipt: "confirmed", ...patch });

test("an already minted certificate is never shown as queued nor offered for a second mint", () => {
  for (const state of [undefined, "linked", "unlinked", "missing", "unavailable"]) {
    const view = certificateView(minted(), state && check(state));
    assert.notEqual(view.group, "waiting", state);
    assert.equal(view.canIssue, false, state);
  }
  assert.equal(certificateView(minted(), check("linked")).group, "issued");
  assert.equal(certificateView(minted(), check("unlinked")).label, "De otra etiqueta");
  assert.equal(certificateView(minted(), check("missing")).label, "No está en la red");
  assert.equal(certificateView(minted({ tx_hash: null, token_id: null })).group, "review");
  assert.equal(certificateView({ id: "a", status: "estado-nuevo" }).canIssue, false);
});

test("a receipt alone is not presented as checked, and a mismatch is never hidden", () => {
  assert.equal(certificateView(minted({ status: "anchored" })).proven, false);
  assert.match(certificateView(minted({ status: "anchored" })).explain, /no respondió/);
  assert.equal(certificateView(minted({ status: "anchored" }), check("unlinked")).group, "review");
  assert.equal(certificateView({ id: "a", status: "pending" }).canIssue, true);
});

test("the summary answers first with real counts", () => {
  const views = [...Array.from({ length: 13 }, () => certificateView(minted(), check("linked"))), certificateView({ id: "b", status: "pending" })];
  const summary = certificateSummary(views);
  assert.equal(summary.title, "13 certificados emitidos");
  assert.equal(summary.text, "Los comprobamos recién, uno por uno, leyendo la red. 1 espera emisión.");
  assert.equal(certificateSummary([]).title, "Todavía no hay certificados");
  assert.equal(certificateSummary([certificateView(minted())]).title, "1 certificado para revisar");
});

test("while issuing is paused the board says so and shows no dead button", async () => {
  const code = ts.transpileModule(await readFile(new URL("../src/components/certificates-board.tsx", import.meta.url), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const loaded = { exports: {} };
  const require = createRequire(import.meta.url);
  new Function("require", "module", "exports", code)((id) => id.endsWith(".module.css") ? {} : id === "../lib/certificate-status" ? status : require(id), loaded, loaded.exports);
  const html = (issuance, canWrite = true) => renderToStaticMarkup(React.createElement(loaded.exports.CertificatesBoard, {
    rows: [{ id: "b", bid: "DEMO-2026-02", uid_hex: "04AAAAAAAAE2B6", status: "pending" }], checks: [], checking: false, issuance, loading: false, error: "", busyId: null, canWrite,
    formatDate: () => "hoy", networkLabel: () => "Polygon Amoy (red de prueba)", explorerUrl: () => null, errorLabel: (value) => value, onRefresh() {}, onIssue() {},
  }));
  assert.match(html("paused"), /está en pausa/);
  assert.doesNotMatch(html("paused"), /Emitir en Polygon/);
  assert.match(html("live"), /Emitir en Polygon/);
  assert.match(html("live"), /ya podés emitirlo/);
  assert.match(html("live", false), /Lo emite nexID o alguien de tu equipo con permiso/);
  assert.doesNotMatch(html("live", false), /<button[^>]*>[^<]*(?:<svg[\s\S]*?<\/svg>)?Emitir en Polygon|cuando la emisión esté disponible/);
  assert.doesNotMatch(html("checking"), /está en pausa|Emitir en Polygon/);
  assert.match(html("starting"), /Estamos encendiendo la emisión/);
  assert.doesNotMatch(html("starting"), /está en pausa|Emitir en Polygon/);
});

test("a company can issue when nexID confirms its managed path", async () => {
  const panel = await readFile(new URL("../src/components/tokenization-queue-panel.tsx", import.meta.url), "utf8");
  const view = await readFile(new URL("../../api/src/lib/polygon-wallet-view.ts", import.meta.url), "utf8");
  for (const source of [panel, view]) assert.match(source, /"tenant_capability_verified"/);
});
