import assert from "node:assert/strict";
import test from "node:test";
import { readFile, readdir } from "node:fs/promises";
import { classifyFleetRateLimit } from "../src/lib/fleet-rate-limit-policy.ts";

// Si una ruta declara una categoría distinta a la política central, responde 503 siempre.
// Esta prueba lo detecta antes de publicar, para cada método de cada ruta.
test("cada ruta declara la misma categoría de límite que la política central", async () => {
  const root = new URL("../src/app/", import.meta.url);
  const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith("route.ts"));
  const wrong = []; let checked = 0;
  for (const file of files) {
    const source = await readFile(new URL(file.split("/").map(encodeURIComponent).join("/"), root), "utf8");
    const path = "/" + file.replace(/\/?route\.ts$/, "").replace(/\([^)]+\)\//g, "").replace(/\[[^\]]+\]/g, "x1");
    const handlers = [...source.matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)\b/g)];
    handlers.forEach((h, i) => {
      const body = source.slice(h.index, handlers[i + 1]?.index ?? source.length);
      for (const call of body.matchAll(/enforceCriticalRateLimit\(\s*\w+,\s*\{[\s\S]{0,200}?rateClass:\s*"(\w+)"/g)) {
        checked++;
        const expected = classifyFleetRateLimit(path, h[1]);
        if (expected !== call[1]) wrong.push(`${h[1]} ${path}: declara ${call[1]}, política ${expected}`);
      }
    });
  }
  assert.ok(checked > 20, `solo se revisaron ${checked}`);
  assert.deepEqual(wrong, []);
});
