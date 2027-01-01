import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readContactActions } from "../src/lib/contact-actions.ts";

test("responder usa solo contactos completos: nunca datos enmascarados ni teléfonos sin país", () => {
  assert.deepEqual(readContactActions("ana@bodega.com.ar · +54 9 261 555-0101"), { email: "ana@bodega.com.ar", phone: "5492615550101" });
  assert.deepEqual(readContactActions("an***@bodega.com"), { email: null, phone: null });
  assert.deepEqual(readContactActions("261 555 0101"), { email: null, phone: null });
  assert.deepEqual(readContactActions("+54*****101"), { email: null, phone: null });
  assert.deepEqual(readContactActions(null), { email: null, phone: null });
});

test("la bandeja muestra lista y ficha juntas, con desplazamiento propio y teclado", async () => {
  const [source, css] = await Promise.all(["tsx", "module.css"].map((ext) => readFile(new URL(`../src/components/customer-signal-timeline.${ext}`, import.meta.url), "utf8")));
  assert.match(source, /data-testid="signal-inbox"/);
  assert.match(source, /role="region" aria-label="Detalle de la señal" tabIndex=\{0\}/);
  assert.match(source, /signal\.source === "production" && \(reach\.phone \|\| reach\.email\)/);
  assert.match(source, /Contexto para actuar/);
  assert.match(css, /height: clamp\(24rem, calc\(100dvh - 15rem\), 44rem\)/);
  assert.match(css, /prefers-reduced-motion/);
});
