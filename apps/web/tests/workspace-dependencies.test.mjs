import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const apps = fileURLToPath(new URL("../../", import.meta.url));
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? files(join(dir, entry.name)) : /\.(tsx?|mjs|css)$/.test(entry.name) ? [join(dir, entry.name)] : []);

// La publicación instala sólo lo que cada app declara; acá están todos los paquetes y un olvido no se nota.
for (const app of ["web", "dashboard", "api"]) test(`${app}: cada paquete compartido que se usa está declarado`, () => {
  const { dependencies = {}, devDependencies = {} } = JSON.parse(readFileSync(join(apps, app, "package.json"), "utf8"));
  const lock = JSON.parse(readFileSync(join(apps, "../package-lock.json"), "utf8")).packages[`apps/${app}`];
  // Ese archivo muestra un ejemplo de código para quien integra; no importa nada.
  const used = new Set(files(join(apps, app, "src")).filter((file) => !file.endsWith("sdk-developer-experience.ts")).flatMap((file) => [...readFileSync(file, "utf8").matchAll(/^(?:import|export|\} from|@import)[^\n]*?["'](@product\/[a-z-]+)/gm)].map((match) => match[1])));
  for (const name of used) { assert.ok({ ...dependencies, ...devDependencies }[name], `${app} usa ${name} sin declararlo`); assert.ok({ ...lock.dependencies, ...lock.devDependencies }[name], `${name} falta en package-lock.json`); }
});
