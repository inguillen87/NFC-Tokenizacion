import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

test("la documentación pública le habla a quien evalúa el producto, no al equipo de ventas", async () => {
  const [page, consoleSource] = await Promise.all([read("app/docs/page.tsx"), read("app/docs/docs-integration-console.tsx")]);
  const copy = page.slice(page.indexOf("const docsCopy"), page.indexOf("export default async function DocsPage()"));

  // Notas internas que no deben volver a la página pública.
  assert.doesNotMatch(copy, /Qué vender|O que vender|What to sell|sellable/);
  assert.doesNotMatch(copy, /lo que entiende un inversor|sin humo|sin sobreprometer/);
  assert.doesNotMatch(copy, /\bpitch\b|\bwedge\b|\bmoat\b|rev-share|Hardware margin|Margem de hardware|SaaS\/usage/i);
  assert.doesNotMatch(copy, /Tesis de producto|Tese de produto|Product thesis|marker-agnostic/);
  assert.doesNotMatch(copy, /KMS|database URLs|Tenant Vault|Supplier Encoding Pack/, "sin detalles internos de claves ni de infraestructura");

  // Lo mismo, dicho para quien decide.
  for (const title of [
    'chipTitle: "Qué chip conviene para cada caso"',
    'chipTitle: "Qual chip convém para cada caso"',
    'chipTitle: "Which chip fits each case"',
    'revenueTitle: "Cómo se cobra"',
    'revenueTitle: "Como se cobra"',
    'revenueTitle: "How pricing works"',
    'packsTitle: "Por dónde conviene empezar"',
    'faqTitle: "Preguntas frecuentes"',
    'faqTitle: "Perguntas frequentes"',
    'q: "¿Cómo se empieza sin hacer un proyecto enorme?"',
  ]) {
    assert.ok(copy.includes(title), title);
  }

  // Los tres idiomas explican las mismas cuatro formas de cobro.
  for (const start of ['revenueBullets: [\n      "Puesta en marcha o piloto:', 'revenueBullets: [\n      "Implantação ou piloto:', 'revenueBullets: [\n      "Setup or pilot:']) {
    assert.ok(copy.includes(start), start);
  }

  // El mapa lateral usa los mismos nombres que la página, en cada idioma.
  assert.match(consoleSource, /\{ id: "trust-layers", label: \{ "es-AR": "Capas de confianza", "pt-BR": "Camadas de confiança", en: "Trust layers" \} \}/);
  assert.match(consoleSource, /\{ id: "actions", label: \{ "es-AR": "Siguientes pasos", "pt-BR": "Próximos passos", en: "Next steps" \} \}/);
  assert.doesNotMatch(consoleSource, /"Acoes"|"pt-BR": "Estrategia"/);
});
