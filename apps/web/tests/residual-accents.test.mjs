import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");

test("el asistente responde en castellano con tildes y eñes", async () => {
  const route = await read("app/api/assistant/chat/route.ts");
  for (const good of ["Versión corta: en nexID", "campañas QR/NFC", "señal digital principal", "Sí, NFC se puede leer sin internet", "tecnologías integrables", "mostrá tres momentos", "También registré tu consulta"]) {
    assert.ok(route.includes(good), good);
  }
  // «campanas» y «senal» eran palabras distintas (o inexistentes), no solo una tilde faltante.
  assert.doesNotMatch(route, /campanas QR|senal digital|Version corta|Tambien guarde|Recomendacion:/);
  assert.match(route, /Recomendação: 215 para escala simples/);
  assert.match(route, /Também registrei sua consulta/);
});

test("los textos que quedaban sin tilde en demo, calculadora y pasaporte están corregidos", async () => {
  const [demoLab, calculator, landing, sun, cta] = await Promise.all([
    read("app/(public)/demo-lab/demo-lab-client.tsx"),
    read("components/calculator-section.tsx"),
    read("components/landing-sections.tsx"),
    read("app/sun/page.tsx"),
    read("app/sun/cta-actions.tsx"),
  ]);
  assert.doesNotMatch(demoLab, /\bsenal(es)?\b/, "«señal», no «senal»");
  assert.match(demoLab, /Los checks offline del mensaje mantienen el flujo sin señal\./);
  assert.match(demoLab, /Certificado ou ownership aparece só depois/);
  assert.match(calculator, /o número-chave é venda faturável/);
  assert.match(calculator, /querem evidência digital, dados consentidos e benefícios pós-toque/);
  assert.match(calculator, /evidencia\/política de compra/);
  assert.match(calculator, /evidência\/política de compra/);
  assert.match(landing, /La entrada más económica/);
  assert.match(landing, /productos de rotación/);
  assert.match(sun, /retail\/exportación\. Profesionaliza trazabilidad, no es anti-clon por sí solo\./);
  assert.doesNotMatch(cta, /por si sola/);
});
