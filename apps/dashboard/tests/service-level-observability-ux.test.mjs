import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const read=p=>readFile(new URL(p,import.meta.url),"utf8");
const [page,model,reader,center,runbooks,shell,destinations,permissions]=await Promise.all([
  "../src/app/(app)/service-levels/page.tsx","../src/lib/usage-health-model.ts","../src/lib/usage-health-read.ts","../src/components/usage-health-center.tsx","../src/lib/usage-health-runbooks.ts","../src/components/dashboard-shell.tsx","../src/lib/dashboard-destination-policy.ts","../src/lib/permission-policy.ts",
].map(read));
test("SLO console accepts only persisted non-demo schema through its extracted validator",()=>{
  assert.match(model,/p.schemaVersion===\"nexid\.service-levels\.v1\"/);
  for(const marker of ['provenance.source===\"persisted_database_aggregates\"','provenance.synthetic===false','provenance.fixtures===false','provenance.demoExcluded===true'])assert.ok(model.includes(marker));
  assert.match(reader,/headers.get\("x-nexid-data-mode"\)===\"demo\"/);
  assert.match(reader,/if\(demo\)return/);assert.match(page,/demo:Boolean\(session.isDemo\)/);
});
test("unavailable sources stay explicit rather than becoming zero KPI fixtures",()=>{
  for(const text of ["El tablero no sustituye esa ausencia con ceros ni datos simulados","No se muestran métricas de demostración como si fueran SLOs","No se infiere un estado saludable"])assert.ok(center.includes(text));
  assert.doesNotMatch(page+model+reader,/demoSnapshot|fixtureSnapshot|fallbackSnapshot/);
});
test("response guides are preserved and candidate alerts are not automated paging",()=>{
  for(const name of ["sun-adjudication","canonical-event-outbox","webhook-delivery","incident-response","polygon-queue","iota-queue"])assert.ok(runbooks.includes(name));
  assert.match(center,/Paging automático requiere conectar el endpoint/);
  assert.match(runbooks,/No reemitir mint ambiguo/);assert.match(runbooks,/No volver a publicar una transacción ambigua/);
});
test("page, navigation and BFF enforce analytics read without adding polling",()=>{
  assert.match(page,/requireDashboardDestination\("serviceLevels"\)/);assert.match(shell,/destination: "serviceLevels"/);
  assert.match(destinations,/serviceLevels:\s*\{ href: "\/service-levels", requiredPermissions: \["analytics:read"\] \}/);
  assert.match(permissions,/normalizedPath === "observability\/service-levels"/);assert.match(permissions,/return "analytics:read"/);
  assert.doesNotMatch(center,/setInterval|EventSource|localStorage/);assert.match(center,/if\(!canExport\|\|!snapshot\)return/);
});

test("whoever runs the business reads what to do first; engineering notes stay folded for support", async () => {
  const { SERVICE_CATALOG, STATE_LABEL } = await import("../src/lib/usage-health-catalog.ts");
  const { healthLink } = await import("../src/components/usage-health-map.tsx").catch(() => ({ healthLink: null }));
  const jargon = /\b(?:SUN|SLO|snapshot|webhook|endpoint|backlog|outbox|watermark|SDK|runbook|nonce|lease|persisti|persisten)\w*/i;
  for (const [id, entry] of Object.entries(SERVICE_CATALOG)) for (const key of ["title", "caption", "next", "action"]) { assert.ok(entry[key].length > 5, `${id}.${key}`); assert.doesNotMatch(entry[key], jargon, `${id}.${key}`); }
  for (const label of Object.values(STATE_LABEL)) assert.doesNotMatch(label, jargon);
  assert.match(SERVICE_CATALOG.polygon_queue.next, /No pidas de nuevo uno que ya salió/, "la precaución contra duplicados también está en castellano");
  assert.match(center, /<summary>Guía para soporte técnico<\/summary><p>\{guide\.firstResponse\}<\/p><p>\{guide\.escalation\}<\/p>/);
  assert.match(center, /Mirarlo acá no abre un caso ni manda avisos/);
  if (healthLink) { assert.equal(healthLink([50, 50]), "M500 170 Q 500 170 500 170"); assert.notEqual(healthLink([16, 25], .5, .5), healthLink([16, 25])); }
});

test("waiting times read like a person would say them", async () => {
  const { signalValue } = await import("../src/lib/usage-health-units.ts");
  assert.deepEqual([signalValue(3, "count"), signalValue(45, "seconds"), signalValue(600, "seconds"), signalValue(5400, "seconds"), signalValue(16713360, "seconds")], ["3", "45 s", "10 min", "1,5 h", "193 días"]);
});
