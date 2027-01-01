import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const SRC = new URL("../src/", import.meta.url);
const files = (await readdir(SRC, { recursive: true })).filter((f) => f.endsWith(".tsx"));

test("toda tabla que se desplaza se puede recorrer con teclado y tiene nombre", async () => {
  const missing = [];
  let checked = 0;
  for (const file of files) {
    const source = await readFile(new URL(encodeURI(file).replaceAll("[", "%5B").replaceAll("]", "%5D"), SRC), "utf8");
    for (const [tag] of source.matchAll(/<div className=(?:"[^"]*\boverflow-(?:x-)?auto\b[^"]*"|\{styles\.tableWrap\})[^>]*>(?=\s*<table)/g)) {
      checked += 1;
      if (!/tabIndex=\{0\}/.test(tag) || !/role="region"/.test(tag) || !/aria-label=/.test(tag)) missing.push(`${file}: ${tag.slice(0, 120)}`);
    }
  }
  assert.ok(checked >= 12, `tablas revisadas: ${checked}`);
  assert.deepEqual(missing, []);
});
