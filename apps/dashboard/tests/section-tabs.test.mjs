import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { flowPath } from "../src/lib/read-flow-path.ts";

const read = (name) => readFile(new URL(`../src/components/${name}`, import.meta.url), "utf8");

test("las pestañas no desmontan formularios, se usan con teclado y se imprimen completas", async () => {
  const [tabs, css] = await Promise.all([read("section-tabs.tsx"), read("section-tabs.module.css")]);
  assert.match(tabs, /hidden=\{tab\.id !== active\}/);
  assert.match(tabs, /role="tablist"/);
  assert.match(tabs, /"ArrowRight"/);
  assert.match(tabs, /hashchange/, "un enlace a una sección oculta abre su pestaña");
  assert.match(css, /@media print \{[^@]*\.panel\[hidden\] \{ display: block; \}/);
});

test("Analítica e integraciones conservan todas sus secciones dentro de pestañas", async () => {
  const [analytics, sdk] = await Promise.all([read("analytics-panels.tsx"), read("sdk-admin-console.tsx")]);
  const view = analytics.slice(analytics.indexOf('<SectionTabs label="Secciones de Analítica"'));
  for (const title of ["kpis.trendTitle", "Qué pasó con cada lectura", "Mensajes y señales de riesgo", "Distribución geográfica declarada", "Dispositivos", "Señales comerciales agregadas", "Escenarios comerciales avanzados", "Abrir mapa y fuentes", "Muestra de eventos del período", "Productos más leídos", "Semáforo de riesgo", "Modelos con más riesgo", "Recorrido del tag", "Puntos reportados por UID", "Definiciones y denominadores", "Síntesis calculada"]) assert.ok(view.includes(title), title);
  const console_ = sdk.slice(sdk.indexOf('<SectionTabs label="Secciones de integración"'));
  for (const id of ["integration-readiness-title", "quickstart-title", "create-sdk-key", "claim-policy-title", "webhook-create-title", "webhook-list-title", "delivery-list-title"]) assert.ok(console_.includes(`id="${id}"`), id);
  // El secreto que se ve una sola vez queda fuera de las pestañas: nunca puede pasar inadvertido.
  assert.ok(sdk.indexOf("{webhookOneTimeSecret ? (") < sdk.indexOf('<SectionTabs label="Secciones de integración"'));
});

test("el diagrama de lecturas dibuja curvas que se inclinan con el cursor", () => {
  assert.equal(flowPath(100, 40), "M128 100.0C264 100.0 264 40.0 400 40.0");
  assert.equal(flowPath(100, 40, 10), "M128 100.0C264 110.0 264 50.0 400 40.0");
});
