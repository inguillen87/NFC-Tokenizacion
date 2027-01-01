import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { certificateRosette, certificateSteps, certificateVerdict, resultLabel } from "../src/app/certificado/[eventId]/certificate-model.ts";

const cert = (patch = {}) => ({
  verification: { state: "nfc_message_validated_tt_closed_or_unavailable", nfcMessageValidated: true },
  product: { name: "Malbec", brand: "Bodega" }, tap: { result: "VALID", at: "2026-06-23T12:40:00Z", city: "Mendoza" }, ownership: { claimed: false },
  tokenization: { status: "reconciling", network: "polygon-amoy", txHash: "0x1", tokenId: "18", chainCheck: { state: "linked", receipt: "confirmed" } }, ...patch,
});
const chain = (state) => certificateSteps(cert({ tokenization: { ...cert().tokenization, chainCheck: state ? { state } : null } }))[2];

test("the verdict never calls a repeated or unvalidated reading good", () => {
  assert.equal(certificateVerdict(cert()).title, "Lectura validada");
  assert.equal(certificateVerdict(cert({ verification: { state: "nfc_message_validated_tt_open_reported", nfcMessageValidated: true } })).title, "Lectura validada, etiqueta abierta");
  for (const state of ["replay_blocked", "tamper_review", "not_verified", ""]) assert.notEqual(certificateVerdict(cert({ verification: { state, nfcMessageValidated: false } })).tone, "good", state);
});

test("a simulated reading is always labelled as a demonstration", () => {
  const demo = cert({ demonstration: true });
  assert.equal(certificateVerdict(demo).title, "Certificado de demostración");
  assert.match(certificateVerdict(demo).text, /simulada/);
  assert.equal(certificateSteps(demo)[0].title, "Lectura de demostración");
  assert.notEqual(certificateVerdict(cert({ demonstration: true, verification: { state: "replay_blocked" } })).tone, "good");
});

test("the network step only says checked when it was read and matches this tag", () => {
  assert.equal(chain("linked").state, "ok");
  assert.match(chain("linked").title, /red de prueba/);
  assert.match(chain("linked").text, /Lo leímos recién en la red y es de esta etiqueta/);
  assert.equal(chain("unlinked").state, "bad");
  assert.equal(chain("missing").state, "bad");
  for (const state of ["unavailable", null]) { assert.equal(chain(state).state, "wait"); assert.match(chain(state).text, /no pudimos leer la red/); }
  const none = certificateSteps(cert({ tokenization: { status: "none" } }))[2];
  assert.equal(none.state, "none"); assert.match(none.text, /Es opcional/);
  assert.match(certificateSteps(cert({ tokenization: { status: "pending" } }))[2].text, /Está pedido/);
});

test("every certificate has its own drawing and the same one each time", () => {
  assert.equal(certificateRosette("18:4821").path, certificateRosette("18:4821").path);
  assert.notEqual(certificateRosette("18:4821").path, certificateRosette("17:4820").path);
  assert.ok(certificateRosette("18:4821").path.length < 2200);
});

test("people read plain Spanish and the page follows the chosen theme", async () => {
  assert.equal(resultLabel("REPLAY_SUSPECT"), "Enlace repetido");
  assert.equal(resultLabel("ALGO_NUEVO"), "Lectura registrada");
  const root = new URL("../src/app/certificado/[eventId]/", import.meta.url);
  const [view, layout, css] = await Promise.all(["certificate-experience.tsx", "layout.tsx", "certificate-experience.module.css"].map((name) => readFile(new URL(name, root), "utf8")));
  assert.doesNotMatch(view, />[^<{]*\b(?:ownership|claim|tenant|mint|replay|assets?)\b[^<{]*</i);
  assert.doesNotMatch(layout, /AlwaysDarkSurface/);
  assert.match(css, /html\[data-theme="light"\]/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
