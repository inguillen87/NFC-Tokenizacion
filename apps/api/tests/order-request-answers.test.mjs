import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { cleanBrandReply, orderStatus, orderTrail, storedOrderStatuses } from "@product/core";

const read = (path) => readFile(new URL(`../src/app/${path}`, import.meta.url), "utf8");
const admin = await read("admin/consumer-portal/order-requests/route.ts");
const list = await read("consumer/purchases/route.ts");
const cancel = await read("consumer/purchases/[id]/cancel/route.ts");
const pending = await read("admin/pending-work/route.ts");

test("los estados guardados con otros nombres se leen igual y lo desconocido no se inventa", () => {
  for (const name of ["requested", "new", "PENDING", " open "]) assert.equal(orderStatus(name), "requested");
  assert.equal(orderStatus("qualified"), "contacted");
  assert.equal(orderStatus("shipped"), null); assert.equal(orderStatus(null), null);
  assert.deepEqual(storedOrderStatuses("contacted"), ["contacted", "qualified"]);
});

test("la respuesta de la marca es texto plano y corto, y un dato que falta no se reconstruye", () => {
  assert.equal(cleanBrandReply("  Hola\n\u0000 Ana  "), "Hola Ana");
  assert.equal(cleanBrandReply("a".repeat(900)).length, 280);
  assert.equal(cleanBrandReply("   "), null);
  assert.deepEqual(orderTrail(null), { reply: null, repliedAt: null, at: {}, cancelledBy: null });
  assert.deepEqual(orderTrail({ event_id: "9", brand_reply: null, status_at: { contacted: "no es fecha" }, cancelled_by: "otro" }), { reply: null, repliedAt: null, at: {}, cancelledBy: null });
  assert.equal(orderTrail({ status_at: { completed: "2027-01-02T10:00:00Z" } }).at.completed, "2027-01-02T10:00:00.000Z");
});

test("responder pide los dos permisos antes de leer el cuerpo, respeta la empresa y no pisa un cambio ajeno", () => {
  const patch = admin.slice(admin.indexOf("export async function PATCH"));
  const order = ['checkAdminWithPermission(req, "marketplace:write")', 'checkAdminPermission(req, "consumers.read_pii")', "req.json()", "ensureConsumerPortalSchema()", "UPDATE marketplace_order_requests"].map((text) => patch.indexOf(text));
  assert.ok(order.every((at, index) => at >= 0 && (index === 0 || at > order[index - 1])), order.join());
  assert.match(patch, /t\.slug = \$\{tenant\}/); assert.match(patch, /scope\.forcedTenantSlug/);
  assert.match(patch, /LOWER\(o\.status\) = ANY\(\$\{storedOrderStatuses\(expected\)\}/);
  assert.match(patch, /cancelled_by' IS DISTINCT FROM 'customer'/);
  assert.match(patch, /order_open_duplicate/); assert.match(patch, /order_request_status_updated/);
  assert.doesNotMatch(patch, /INSERT INTO|sendEmail|awardPoints|points_ledger/);
});

test("la persona ve y cancela sólo lo suyo, y nunca recibe datos internos del pedido", () => {
  assert.match(list, /o\.consumer_id = \$\{consumer\.id\}/); assert.match(list, /source_context_json: context, \.\.\.row/);
  assert.doesNotMatch(list, /contact_json|consumer_message/);
  assert.match(cancel, /consumer_id = \$\{consumer\.id\}/); assert.match(cancel, /enforceCriticalRateLimit/);
  assert.ok(cancel.indexOf("unauthorized") < cancel.indexOf("UPDATE marketplace_order_requests"));
});

test("los pendientes sólo cuentan: cada fuente con su permiso, sin datos personales y sin cero falso", () => {
  for (const permission of ["marketplace:write", "consumers.read_pii", "leads.manage", "consumer_experiences.moderate", "tokenization:write"]) assert.ok(pending.includes(`"${permission}"`), permission);
  assert.doesNotMatch(pending, /email|phone|contact|display_name/);
  assert.match(pending, /status: "unavailable", total: null/);
  assert.match(pending, /effectiveTenantFilter/); assert.doesNotMatch(pending, /INSERT|UPDATE|DELETE/);
});
