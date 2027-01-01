import assert from "node:assert/strict";
import test from "node:test";
import { signalIsReachable, signalIsWaiting } from "../src/lib/signal-attention.ts";

test("por atender cuenta sólo registros reales con un estado que espera respuesta", () => {
  for (const status of ["new", "Open", "requested", " pending "]) assert.equal(signalIsWaiting({ source: "production", status }), true);
  for (const status of ["contacted", "closed", "won", "", null]) assert.equal(signalIsWaiting({ source: "production", status }), false);
  assert.equal(signalIsWaiting({ source: "demo", status: "new" }), false);
});

test("contacto directo exige un teléfono internacional o un correo completo", () => {
  assert.equal(signalIsReachable({ source: "production", contact: "+54 9 261 555-0101" }), true);
  assert.equal(signalIsReachable({ source: "production", contact: "+549***8608" }), false);
  assert.equal(signalIsReachable({ source: "demo", contact: "ana@bodega.com" }), false);
});
