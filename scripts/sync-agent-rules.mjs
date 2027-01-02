// AGENTS.md es el original. Cada agente lee su propio archivo; todos tienen que decir exactamente lo mismo.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const AGENT_RULE_COPIES = ["CLAUDE.md", ".cursorrules", ".gemini/styleguide.md"];
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rules = readFileSync(join(root, "AGENTS.md"), "utf8");
  for (const copy of AGENT_RULE_COPIES) {
    mkdirSync(dirname(join(root, copy)), { recursive: true });
    writeFileSync(join(root, copy), rules);
    console.log(`Actualizado ${copy}`);
  }
}
