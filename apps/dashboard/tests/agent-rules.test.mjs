import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { AGENT_RULE_COPIES } from "../../../scripts/sync-agent-rules.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");

test("every agent reads exactly the same rules", () => {
  const rules = read("AGENTS.md");
  for (const heading of ["Aislamiento Estricto de Contexto", "Mentalidad de Doble Rol", "Estándar de UX/UI", "Modo de Ejecución Proactivo"]) assert.ok(rules.includes(heading), heading);
  for (const copy of AGENT_RULE_COPIES) assert.equal(read(copy), rules, `${copy}: correr node scripts/sync-agent-rules.mjs`);
});

// Nombres de otros productos que ya se colaron alguna vez. Van como huella para no volver a nombrarlos acá.
const FOREIGN = new Set(["97b32e8b06fbe1fe", "6bc8abdce51130d3", "5362278b2b0310a8", "a8622fb0500157ce", "d9e193e72e8cd43c", "22737a858910f388"]);

test("no versioned file names a product that is not nexID", () => {
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\0")
    .filter((file) => /\.(?:mjs|cjs|js|jsx|ts|tsx|css|md|mdc|json|ya?ml|sql|html|txt|svg|csv|sh|ps1|bat|toml|tf|example)$|(?:^|\/)\.cursorrules$/.test(file) && !/package-lock\.json$/.test(file));
  assert.ok(files.length > 500);
  const seen = new Map(); const found = [];
  for (const file of files) {
    let text; try { text = read(file); } catch { continue; } // borrado en la copia de trabajo
    for (const word of new Set(text.toLowerCase().match(/[a-z]{5,24}/g) || [])) {
      if (!seen.has(word)) seen.set(word, FOREIGN.has(createHash("sha256").update(word).digest("hex").slice(0, 16)));
      if (seen.get(word)) found.push(`${file}: ${word}`);
    }
  }
  assert.deepEqual(found, []);
});
