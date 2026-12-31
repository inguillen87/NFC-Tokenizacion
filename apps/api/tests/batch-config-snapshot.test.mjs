import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { snapshotBatchConfigForUpdate } from "../src/lib/batch-config-snapshot.ts";

// Reproduce lo que hace la ruta: completa las estructuras anidadas antes de escribir campos.
function prepareNested(next) {
  if (!next.sun) next.sun = {};
  if (!next.sun.product) next.sun.product = {};
  if (!next.sun.origin) next.sun.origin = {};
  if (!next.sun.telemetry) next.sun.telemetry = {};
  return next;
}

test("un lote con `sun` parcial se puede guardar: editar la copia no altera la foto de lo guardado", () => {
  // Caso real del lote de muestra: tiene sun.product y sun.origin, pero no sun.telemetry.
  const stored = { product_name: "Gran Reserva Malbec", sun: { product: { alcohol: "14.5%" }, origin: { altitude: "1,050 msnm" } } };
  const storedBefore = JSON.stringify(stored);
  const { previousJson, next } = snapshotBatchConfigForUpdate(stored);
  prepareNested(next);
  next.public_lot_label = "L22-B02";

  assert.equal(JSON.stringify(stored), storedBefore, "el objeto leído de la base no debe cambiar");
  assert.equal(previousJson, storedBefore, "la comparación de concurrencia usa lo que realmente estaba guardado");
  assert.deepEqual(next.sun.telemetry, {});
  assert.equal(next.sun.product.alcohol, "14.5%");
  assert.equal(next.public_lot_label, "L22-B02");
});

test("la copia superficial anterior sí alteraba el original (el defecto que producía 409 permanente)", () => {
  const stored = { sun: { product: {} } };
  const shallow = { ...stored };
  prepareNested(shallow);
  assert.notEqual(JSON.stringify(stored), JSON.stringify({ sun: { product: {} } }));
});

test("configuración vacía o inválida: se parte de un objeto vacío y NULL se compara como NULL", () => {
  assert.deepEqual(snapshotBatchConfigForUpdate(null), { previousJson: null, next: {} });
  assert.deepEqual(snapshotBatchConfigForUpdate(undefined), { previousJson: null, next: {} });
  assert.deepEqual(snapshotBatchConfigForUpdate("texto"), { previousJson: '"texto"', next: {} });
  assert.deepEqual(snapshotBatchConfigForUpdate([1]), { previousJson: "[1]", next: {} });
});

test("la ruta usa la foto previa y no vuelve a serializar el objeto ya modificado", async () => {
  const route = await readFile(new URL("../src/app/admin/batches/[bid]/product-config/route.ts", import.meta.url), "utf8");
  assert.match(route, /const \{ previousJson: previousConfigJson, next: nextConfig \} = snapshotBatchConfigForUpdate\(batches\[0\]\.sdm_config\);/);
  assert.match(route, /sdm_config IS NOT DISTINCT FROM \$\{previousConfigJson\}::jsonb/);
  assert.doesNotMatch(route, /IS NOT DISTINCT FROM \$\{JSON\.stringify\(batches\[0\]\.sdm_config\)\}/);
  assert.doesNotMatch(route, /const nextConfig = \{ \.\.\.existingConfig \}/);
});
