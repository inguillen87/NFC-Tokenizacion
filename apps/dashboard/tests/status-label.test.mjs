import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { statusLabelEs } from "../src/lib/status-label.ts";

test("los estados que llegan en inglés se muestran en castellano y lo desconocido no se inventa", () => {
  assert.equal(statusLabelEs("active"), "Activo");
  assert.equal(statusLabelEs("INACTIVE"), "Inactivo");
  assert.equal(statusLabelEs(" closed "), "Cerrado");
  assert.equal(statusLabelEs("en_revision_interna"), "en_revision_interna");
  assert.equal(statusLabelEs(""), "Estado no informado");
  assert.equal(statusLabelEs(null, "Sin estado"), "Sin estado");
});

test("el panel de actividad no muestra la nota de la API en inglés", async () => {
  const panel = await readFile(new URL("../src/components/tenant-engagement-panel.tsx", import.meta.url), "utf8");
  assert.match(panel, /function actorBoundaryCopy\(value: string \| null \| undefined\)/);
  assert.match(panel, /\{actorBoundaryCopy\(data\.boundaries\.actor\)\} Cero acciones en esta vista no significa cero taps\./);
  // Un texto distinto que mande la API se respeta: sólo se reemplaza la frase conocida.
  assert.match(panel, /\/\^A UID, tag or tap is never treated as a person\\b\/\.test\(text\) \? ACTOR_BOUNDARY_ES : text/);
});
