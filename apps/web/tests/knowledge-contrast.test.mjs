import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
const KNOWLEDGE_ROUTES = ["audiences", "resellers", "stack", "glossary", "sdk", "docs", "demo"];

test("las páginas de recursos cargan la capa de legibilidad del tema claro", async () => {
  for (const route of KNOWLEDGE_ROUTES) {
    const [layout, page] = await Promise.all([read(`app/${route}/layout.tsx`), read(`app/${route}/page.tsx`)]);
    assert.match(page, /knowledge-page-surface/, `${route} usa la superficie de recursos`);
    assert.match(layout, /import "\.\.\/knowledge-contrast\.css";/, `${route} importa knowledge-contrast.css`);
    assert.match(layout, new RegExp(`import "\\.\\./generated/${route}-root\\.css";\\nimport "\\.\\./knowledge-contrast\\.css";`), `${route}: va después de la hoja generada`);
  }
});

test("la capa solo cambia color de texto en tema claro y no toca los paneles de código", async () => {
  const css = await read("app/knowledge-contrast.css");
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2].trim() }));
  assert.ok(rules.length >= 7);
  for (const { selector, body } of rules) {
    assert.match(selector, /\.knowledge-page-surface /, selector);
    assert.match(body, /^color: #[0-9a-f]{6}( !important)?;$/, `${selector} solo define color`);
    if (/:is\(\.text-/.test(selector)) {
      assert.match(selector, /^html\.theme-light \.knowledge-page-surface :is\(/, selector);
      assert.match(selector, /:not\(\.docs-code-pane \*, \.docs-code-tabs \*\)$/, `${selector} deja fuera el código`);
    }
  }
  // Las familias que quedaban ilegibles sobre blanco (contraste 1.0–1.3).
  for (const family of ["text-cyan-50", "text-emerald-200", "text-rose-200", "text-amber-300", "text-violet-50", "text-indigo-100"]) assert.ok(css.includes(`.${family}`), family);
});

test("la portada de las páginas de recursos tiene versión para tema oscuro", async () => {
  const css = await read("components/marketing-page-intro.module.css");
  for (const part of ["root", "glow", "eyebrow", "title", "description", "cta", "result", "resultNumber"]) {
    assert.match(css, new RegExp(`:global\\(html\\[data-theme="dark"\\]\\) \\.${part}\\b`), part);
  }
  assert.doesNotMatch(css, /!important/);
});

test("la barra de /sdk no parte sus rótulos y el diagrama de señales se lee en tema claro", async () => {
  const css = await read("app/interaction-polish.css");
  assert.match(css, /@media \(min-width: 1101px\) \{\n  \.sdk-top-nav-inner :is\(\.sdk-brand-badge, \.sdk-desktop-nav a, \.sdk-api-status, \.sdk-nav-actions a\) \{ white-space: nowrap; \}/);
  assert.match(css, /@media \(min-width: 1101px\) and \(max-width: 1560px\)/);
  // Solo la sección de /sdk: más abajo hay reglas de otras pantallas.
  assert.doesNotMatch(css.slice(css.indexOf("Barra superior de /sdk"), css.indexOf("Aviso para instalar la app")), /display: none/, "no se oculta ningún elemento de la barra");
  for (const part of ["__header > span", "__stage > span", "__stage > small", "__stage > em"]) {
    assert.ok(css.includes(`html.theme-light .hero-trust-network${part}`), part);
    assert.ok(css.includes(`html[data-theme="light"] .hero-trust-network${part}`), part);
  }
  assert.ok(css.includes("html.theme-light .sdk-brand-link > .sdk-brand-badge"));
});

test("textos de /sdk, /stack y /docs con tildes y signos de apertura", async () => {
  const [sdk, stack, docs, hero] = await Promise.all([read("app/sdk/page.tsx"), read("app/stack/page.tsx"), read("app/docs/page.tsx"), read("components/hero-scene.tsx")]);
  for (const bad of ["Iniciar sesion", "Explorar documentacion", "Estandares globales", "Privacidad por diseno", "Datos minimos", "senales del servidor", "La integracion se ejecuta", "objeto fisico"]) assert.ok(!sdk.includes(bad), bad);
  for (const good of ["Iniciar sesión", "Explorar documentación", "Estándares globales", "Privacidad por diseño", "por sí sola el objeto físico"]) assert.ok(sdk.includes(good), good);
  for (const good of ["Leé la secuencia completa", "¿Cómo entra el usuario?", "Comparativa rápida", "Cómo explicarlo fácil en una reunión o deck"]) assert.ok(stack.includes(good), good);
  for (const good of ['"¿Alianzas oficiales?"', '"¿Cada tap va on-chain?"', "Notas técnicas internas", "Accesos rápidos de confianza", "Não. Polygon e IOTA são tecnologias integráveis", "FAQ enterprise de confiança"]) assert.ok(docs.includes(good), good);
  for (const good of ['"Evidencia técnica"', '"Activo físico"', '"Evidência técnica"', '"Ações pós-toque"', '"Ativo físico"']) assert.ok(hero.includes(good), good);
});

test("la demo guiada habla en el idioma de la página: packs por rubro y preguntas frecuentes", async () => {
  const [library, faq, demo] = await Promise.all([read("components/vertical-demo-library.tsx"), read("components/demo-faq.tsx"), read("app/demo/page.tsx")]);
  for (const family of ["wine", "events", "cosmetics", "agro", "pharma", "luxury"]) {
    const block = library.slice(library.indexOf(`  ${family}: {`), library.indexOf("  },", library.indexOf(`  ${family}: {`)));
    for (const locale of ["en:", '"es-AR":', '"pt-BR":']) assert.ok(block.includes(locale), `${family} ${locale}`);
  }
  assert.match(library, /const meta = metaByKey\(d\.name, locale\);/);
  assert.match(library, /Pasaporte de botella, eventos de descorche o tamper reportados y evidencia del mensaje NFC\./);
  for (const q of ['"¿Esto obliga al cliente a entender blockchain o NFT?"', '"¿Cómo empieza un piloto real?"', '"¿Offline significa verificación final sin backend?"', '"¿Polygon e IOTA son obligatorios o partners oficiales?"', '"¿La app usa GPS automáticamente?"', '"Como começa um piloto real?"', '"Polygon e IOTA são obrigatórios ou parceiros oficiais?"']) assert.ok(faq.includes(q), q);
  assert.doesNotMatch(faq, /\bNao\b|validacao|localizacao/);
  // El paso ya lleva su número en la insignia: no se repite dentro del texto.
  assert.match(demo, /\{step\.replace\(\/\^\\d\+\\\.\\s\*\/, ""\)\}/);
});

test("la etiqueta electrónica de vino no depende del color que el tema claro reasigna", async () => {
  const view = await read("components/wine-elabel-view.tsx");
  // .text-white pasa a oscuro en tema claro; sobre el encabezado bordó dejaba el nombre del vino ilegible.
  assert.doesNotMatch(view.replace(/^\s*\/\/.*$/gm, ""), /text-white(?![\/\w-])/);
  assert.match(view, /from-\[#5b1a2b\] to-\[#3a0f1b\] px-6 py-7 text-\[#ffffff\]/);
  assert.match(view, /"bg-\[#5b1a2b\] text-\[#ffffff\]"/);
});

test("Proof Verify y el certificado de ownership están escritos con tildes y voseo", async () => {
  const [verify, ownership] = await Promise.all([read("app/proof/verify/page.tsx"), read("app/proof/ownership/page.tsx")]);
  for (const good of ["Prueba pública para evidencia privada.", "¿Qué pega una empresa en este campo?", "Probá un proof completo sin saber blockchain.", "Hash-only por diseño", "Cómo empezar", "Próxima acción", "Cargá un caso demo o pegá un SHA."]) assert.ok(verify.includes(good), good);
  for (const bad of ["Prueba publica", "recibo publico", "auditoria ", "evidencia minima", "Elegi un caso", "inclusion exacta"]) assert.ok(!verify.includes(bad), bad);
  // "valida" como verbo no lleva tilde.
  assert.ok(verify.includes("El verificador offline valida producto"));
  assert.ok(ownership.includes("nexID valida NFC/QR, lote y estado."));
  assert.ok(ownership.includes("Qué está probando cada sistema"));
});

test("Por audiencia y SDK hablan a quien visita la página, no a quien vende", async () => {
  const [audiences, sdk] = await Promise.all([read("app/audiences/page.tsx"), read("app/sdk/page.tsx")]);
  // Antes eran instrucciones internas ("Evitar arrancar con…", "Arrancá por el problema que más duele a ese buyer").
  assert.doesNotMatch(audiences, /Pitch por audiencia|Evitar |Avoid |Arrancá por el problema|duele a ese buyer|llamada comercial|sales call|call comercial|buyer lens|wedge comercial/);
  for (const phrase of ["Una misma plataforma, contada según quién decide", "Sin jerga cripto ni tokenización financiera para empezar.", "Cómo es una primera conversación con nosotros", "1. Empezamos por el problema de negocio que más te duele.", "Uma mesma plataforma, contada conforme quem decide", "What a first conversation with us looks like"]) assert.ok(audiences.includes(phrase), phrase);
  // La tranquilidad se muestra como tal: tilde verde, no advertencia roja.
  assert.match(audiences, /border-emerald-300\/30 bg-emerald-500\/10 px-3 py-2 text-xs text-emerald-200">✓ \{card\.avoid\}/);
  assert.match(audiences, /\{copy\.exploreCta\}<ArrowRight/);
  assert.match(audiences, /\{copy\.lens\}/);
  for (const locale of ['lens: "según tu rol"', 'lens: "conforme o seu papel"', 'lens: "by role"']) assert.ok(audiences.includes(locale), locale);
  assert.doesNotMatch(sdk, /nexID debe ganar|curioso de gondola|Por que lo construimos/);
  assert.ok(sdk.includes("nexID apuesta a otra cosa: implementación rápida, costo de entrada bajo"));
});
