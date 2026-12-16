import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { batchWorkspaceHref, BATCH_WORKSPACE_VIEWS } from "../src/lib/batch-workspace-navigation.ts";
import { batchWorkspaceCopy } from "../src/lib/batch-workspace-copy.ts";

test("la etiqueta electrónica es una pantalla del lote con texto en los tres idiomas del panel", () => {
  assert.ok(BATCH_WORKSPACE_VIEWS.includes("elabel"));
  assert.equal(batchWorkspaceHref("DEMO-1", "demobodega", "elabel"), "/batches/DEMO-1/elabel?tenant=demobodega");
  for (const copy of Object.values(batchWorkspaceCopy)) assert.ok(copy.elabel);
});

test("leer y guardar la etiqueta exige permiso de configuración de producto", async () => {
  const src = await readFile(new URL("../src/lib/permission-policy.ts", import.meta.url), "utf8");
  assert.match(src, /e-label\$\/\.test\(normalizedPath\)\) \{\n\s+return "batch\.product\.configure";/);
});

test("el editor no publica sin confirmación y guarda por el proxy autenticado", async () => {
  const src = await readFile(new URL("../src/components/wine-elabel-editor.tsx", import.meta.url), "utf8");
  assert.match(src, /if \(publish && !confirmed\)/);
  assert.match(src, /fetch\(`\/api\/admin\/batches\/\$\{encodeURIComponent\(bid\)\}\/e-label`/);
  assert.doesNotMatch(src, /localStorage|sessionStorage/);
});
