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

test("un guardado rechazado explica el motivo real en vez de un código o de culpar a los permisos", async () => {
  const { productConfigSaveFailureMessage: msg } = await import("../src/lib/product-config-errors.ts");
  assert.match(msg(409, "product_configuration_changed"), /cambió mientras la editabas/);
  assert.match(msg(409, "editorial_managed_use_studio"), /Passport Studio/);
  assert.match(msg(403, undefined), /no tiene permiso/);
  assert.match(msg(404, "batch not found"), /No encontramos este lote/);
  assert.match(msg(500, "cualquier_cosa"), /No se confirmó el guardado/);
  assert.doesNotMatch(msg(409, "product_configuration_changed"), /permisos/);
  for (const file of ["../src/components/roll-product-identity.tsx", "../src/app/(app)/batches/[bid]/batch-config-form-client.tsx"]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /productConfigSaveFailureMessage\(response\.status,\s*result\?\.reason\)/);
  }
});
