import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

test("la pantalla de reseñas ofrece moderar todas las que trae la consulta", async () => {
  const [page, panel] = await Promise.all([read("app/(app)/loyalty/experiences/page.tsx"), read("components/verified-experiences-panel.tsx")]);
  assert.match(page, /consumer-experiences\?limit=50/);
  assert.match(page, /part="list"/);
  assert.match(panel, /part === "list" \? 50 : 3/);
});

test("los totales de certificados no cambian al filtrar la lista", async () => {
  const panel = await read("components/tokenization-queue-panel.tsx");
  assert.match(panel, /rows=\{allRows\}/);
  const board = await read("components/certificates-board.tsx");
  assert.match(board, /certificateSummary\(items\.map/);
  assert.doesNotMatch(board, /certificateSummary\(shown/);
});
