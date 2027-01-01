import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
const readRepo = (path) => readFile(new URL(`../../../${path}`, import.meta.url), "utf8");

async function sourceFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "generated" || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await sourceFiles(full)));
    else if (entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

test("el selector de tema se nombra con su texto visible y en el idioma de la página (WCAG 2.5.3)", async () => {
  const toggle = await readRepo("packages/ui/src/theme-toggle.tsx");
  // El nombre accesible empieza con el rótulo que se ve («Oscuro») y suma la acción («Cambiar a modo claro»).
  assert.match(toggle, /aria-label=\{`\$\{label\}\. \$\{actionLabel\}`\}/);
  assert.match(toggle, /<span>\{label\}<\/span>/);

  // Sin `locale` el selector quedaba en inglés («Light») dentro de páginas en castellano.
  const missing = [];
  for (const file of await sourceFiles(SRC)) {
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(/<ThemeToggle\b[^>]*\/>/g)) {
      if (!/\blocale=/.test(match[0])) missing.push(`${file.slice(SRC.length)}: ${match[0]}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("los enlaces de marca y los pasos del recorrido no tienen un nombre accesible distinto del texto visible", async () => {
  const [sdk, investor, journey, journeyCss] = await Promise.all([
    read("app/sdk/page.tsx"),
    read("app/investor-one-pager/page.tsx"),
    read("app/(public)/demo-lab/demo-lab-featured-journey.tsx"),
    read("app/(public)/demo-lab/demo-lab-featured-journey.module.css"),
  ]);
  assert.doesNotMatch(sdk, /aria-label="nexID home"/);
  assert.match(sdk, /<span className="sr-only">, ir al inicio de nexID<\/span>/);
  assert.doesNotMatch(investor, /aria-label="Volver a nexID"/);
  assert.match(investor, /<span className="sr-only">, volver al inicio<\/span>/);
  assert.doesNotMatch(journey, /aria-label=\{`\$\{index \+ 1\}/);
  assert.match(journey, /<em className=\{styles\.stepFullTitle\}>: \{item\.title\}<\/em>/);
  assert.match(journeyCss, /\.stepper button \.stepFullTitle \{[^}]*clip: rect\(0, 0, 0, 0\)/);
});

test("tablas que desbordan, enlaces legales y puntos de navegación se pueden usar con teclado, lector y dedo", async () => {
  const [stack, legalCss, investor, elabel] = await Promise.all([
    read("app/stack/page.tsx"),
    read("components/public-legal-shell.module.css"),
    read("app/investor-snapshot/investor-snapshot-client.tsx"),
    read("components/wine-elabel-view.tsx"),
  ]);
  assert.match(stack, /overflow-x-auto[^"]*" tabIndex=\{0\} role="region" aria-label=\{copy\.compareTitle\}/);
  for (const selector of [".section a", ".contact a", ".quickSummary a"]) {
    assert.match(legalCss, new RegExp(`${selector.replace(".", "\\.")} \\{[^}]*text-decoration: underline;`), `${selector} se distingue sin depender del color`);
  }
  // Cada control de la calculadora tiene nombre; los puntos de las diapositivas miden 24 px.
  assert.match(investor, /aria-label="Modelo de Chip NFC"/);
  assert.match(investor, /aria-label="Región de Exportación"/);
  assert.match(investor, /aria-label="Volumen Anual, valor exacto"/);
  assert.match(investor, /aria-label="Volumen Anual"\n/);
  const inputs = [...investor.matchAll(/<input\s+type="(number|range)"([\s\S]*?)\/>/g)];
  assert.ok(inputs.length >= 10);
  for (const [, type, rest] of inputs) assert.ok(/aria-label=|id="/.test(rest), `input ${type} sin nombre: ${rest.slice(0, 80)}`);
  assert.match(investor, /className="group grid h-6 min-w-6 place-items-center rounded-full/);
  assert.doesNotMatch(elabel, /text-\[#8a8077\]/, "el crédito de la etiqueta electrónica ya no queda en 3,5 de contraste");
});

test("sin WebGL la página sigue funcionando: la pieza 3D tiene alternativa y no tira abajo la pantalla", async () => {
  const [investor, hero] = await Promise.all([read("app/investor-snapshot/investor-snapshot-client.tsx"), read("components/hero-three-stage.tsx")]);
  for (const [name, source] of [["investor-snapshot", investor], ["hero-three-stage", hero]]) {
    const creations = [...source.matchAll(/new THREE\.WebGLRenderer\(/g)];
    assert.equal(creations.length, 1, name);
    const before = source.slice(Math.max(0, creations[0].index - 120), creations[0].index);
    assert.match(before, /try \{\s*renderer = $/, `${name}: la creación del contexto va dentro de un try`);
    assert.match(source.slice(creations[0].index, creations[0].index + 700), /\} catch \{[\s\S]*?return;/, `${name}: si falla, sale sin romper`);
  }
  assert.match(investor, /setWebglUnavailable\(true\)/);
  assert.match(investor, /role="img" aria-label="Vista estática del producto: la vista 3D no está disponible en este dispositivo"/);
});

test("un error inesperado muestra una pantalla propia, en el idioma de la persona y con salida", async () => {
  const [error, globalError, errorCss] = await Promise.all([read("app/error.tsx"), read("app/global-error.tsx"), read("app/error.module.css")]);
  assert.match(error, /^"use client";/);
  // En esta versión de Next el límite recibe `retry` (no `reset`).
  assert.match(error, /export default function SiteError\(\{ error, retry \}: \{ error: unknown; retry: \(\) => void \}\)/);
  assert.match(error, /onClick=\{\(\) => retry\(\)\}/);
  assert.match(error, /data-testid="site-error"/);
  assert.match(error, /document\.documentElement\.lang/);
  assert.match(error, /titleRef\.current\?\.focus\(\)/, "el foco va al título para anunciar el error");
  for (const text of ["Esta página no se pudo mostrar", "Não foi possível mostrar esta página", "This page could not be displayed", "Reintentar", "Tentar de novo", "Try again"]) {
    assert.ok(error.includes(text), text);
  }
  assert.doesNotMatch(error, /error\.message|\.stack\b/, "no se muestran detalles técnicos del error a la persona");
  assert.match(errorCss, /\.title:focus-visible \{/);
  assert.match(globalError, /^"use client";/);
  assert.match(globalError, /<html lang="es-AR">/);
  assert.match(globalError, /<body>/);
  assert.match(globalError, /prefers-color-scheme: dark/);
  assert.match(globalError, /onClick=\{\(\) => retry\(\)\}/);
});

test("contrastes que quedaban bajos en tema oscuro: miga de pan, precios y texto terciario", async () => {
  const [breadcrumb, polish, knowledge, chainCss] = await Promise.all([
    read("components/public-route-context.module.css"),
    read("app/interaction-polish.css"),
    read("app/knowledge-contrast.css"),
    read("app/(public)/demo-lab/chains/chain-lab.module.css"),
  ]);
  assert.match(breadcrumb, /:global\(html\[data-theme="dark"\]\) \.home \{\s*color: #5eead4;/);
  assert.match(polish, /html\[data-theme="dark"\] \.nexid-pricing-card > span\.bg-cyan-50 \{[^}]*color: #a5f3fc;/);
  assert.match(polish, /html\[data-theme="dark"\] \.pricing-cta-hint\.text-slate-500 \{ color: #8693a8; \}/);
  assert.match(polish, /\.investor-snapshot-page \.text-slate-500 \{ color: #8693a8; \}/);
  assert.match(knowledge, /html\[data-theme="dark"\] \.knowledge-page-surface \.text-slate-500:not\(\.docs-code-pane \*, \.docs-code-tabs \*\) \{\s*color: #8693a8;/);
  assert.match(chainCss, /:global\(html\.theme-light\) \.environmentBadge span \{\s*color: #ffffff;/);
});

test("en la presentación para inversores el diagrama de señales se ve entero", async () => {
  const [polish, investor] = await Promise.all([read("app/interaction-polish.css"), read("app/investor-snapshot/investor-snapshot-client.tsx")]);
  const css = polish.replace(/\/\*[\s\S]*?\*\//g, "");
  // El recuadro heredaba la proporción del mapa anterior y cortaba 160 px del diagrama.
  assert.match(css, /\.investor-proof-atlas-map:has\(> \.hero-trust-network\) \{ aspect-ratio: auto !important; \}/);
  assert.match(css, /@media \(min-width: 521px\) \{\s*\.investor-proof-atlas-map \.hero-trust-network__stages \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  assert.match(css, /\.investor-proof-mobile-card \.investor-proof-mobile-status \{ flex-wrap: wrap;/);
  assert.match(css, /html\[data-theme="dark"\] \.hero-trust-network__stage > em \{ color: #8b98ad; \}/);
  assert.match(investor, /evidence: "QR\/NFC según caso"/);
  assert.match(investor, /Sin conexión, el consumidor ve datos públicos o guardados/);
  assert.doesNotMatch(investor, /Sin conexion|QR\/NFC segun|Retail \/ distribucion"/);
});
