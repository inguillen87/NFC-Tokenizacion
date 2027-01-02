import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { agoLabel, contactLinks, groupOrders, orderDeskSummary, ordersIn, readOrderMessage, sendOrderChange, staleOrders } from "../src/lib/order-desk.ts";
import { countOpenCases, isLate, parsePendingWork, pendingLabel, pendingSummary, pendingView } from "../src/lib/pending-work.ts";
import { requiredPermissionForAdminResource } from "../src/lib/permission-policy.ts";
import { buildActionCommands } from "../src/lib/command-center.ts";

const now = Date.parse("2027-01-02T15:00:00Z");
const ago = (hours) => new Date(now - hours * 3_600_000).toISOString();
const row = (id, extra = {}) => ({ id, consumer_id: "1", status: "requested", email: "ana@example.com", phone: "+5492615550101", product_title: `Producto ${id}`, quantity: 1, tenant_slug: "uno", tenant_name: "Bodega Uno", source_context_json: {}, created_at: ago(1), ...extra });

test("lo que se pidió junto es un solo pedido; otra persona, otro día u otro estado son otro", () => {
  const groups = groupOrders([row("a"), row("b", { created_at: ago(1.05) }), row("c", { consumer_id: "2" }), row("d", { created_at: ago(30) }), row("e", { status: "contacted" })]);
  assert.deepEqual(groups.map((group) => group.lines.map((line) => line.id)).sort(), [["a", "b"], ["c"], ["d"], ["e"]]);
  const cart = groupOrders([row("a", { consumer_message: "Lista de solicitudes cart-x1. Cantidad: 1." }), row("b", { consumer_message: "Lista de solicitudes cart-x1. Cantidad: 2.", created_at: ago(40) }), row("c", { consumer_message: "Lista de solicitudes cart-x2. Cantidad: 2." })]);
  assert.equal(cart.length, 2);
});

test("el texto que arma el sitio se muestra como dato y lo que escribió la persona, como mensaje", () => {
  assert.deepEqual(readOrderMessage("Carrito cart-ab12. Método elegido: MercadoPago. Total estimado: ARS 48.000."), { message: null, facts: [{ label: "Pago que prefiere", value: "MercadoPago" }, { label: "Total que vio en el sitio", value: "ARS 48.000" }] });
  assert.deepEqual(readOrderMessage("¿Llegan el viernes?"), { message: "¿Llegan el viernes?", facts: [] });
  assert.deepEqual(readOrderMessage(null), { message: null, facts: [] });
});

test("una fila con un estado desconocido no se cuenta como pedido nuevo y una foto que no es https no se muestra", () => {
  assert.equal(groupOrders([row("a", { status: "shipped" })]).length, 0);
  assert.equal(groupOrders([row("a", { product_image_url: "javascript:alert(1)" })])[0].lines[0].image, null);
  assert.equal(groupOrders([row("a", { product_image_url: "//otro.example/foto.jpg" })])[0].lines[0].image, null);
  assert.equal(groupOrders([row("a", { product_image_url: "/media/malbec.jpg" })])[0].lines[0].image, "https://nexid.lat/media/malbec.jpg");
});

test("primero el que más espera; el resumen y los viejos salen de la misma lista", () => {
  const groups = groupOrders([row("a"), row("b", { consumer_id: "2", created_at: ago(24 * 200) }), row("c", { consumer_id: "3", status: "contacted" })]);
  assert.equal(ordersIn(groups, "requested")[0].lines[0].id, "b");
  assert.deepEqual(staleOrders(groups, now).map((group) => group.lines[0].id), ["b"]);
  const summary = orderDeskSummary(groups, now);
  assert.equal(summary.tone, "warn"); assert.match(summary.title, /2 pedidos esperan/); assert.match(summary.text, /hace 7 meses/); assert.match(summary.text, /1 en conversación/);
  assert.equal(orderDeskSummary(groupOrders([row("a", { status: "completed" })]), now).tone, "good");
  assert.equal(agoLabel("", now), "fecha no informada"); assert.equal(agoLabel(ago(0), now), "recién");
});

test("WhatsApp sólo con número internacional y el saludo nombra lo que pidió", () => {
  const [group] = groupOrders([row("a", { quantity: 2 })]);
  assert.match(decodeURIComponent(contactLinks(group).whatsapp), /^https:\/\/wa\.me\/5492615550101\?text=.*Bodega Uno.*2 × Producto a/);
  assert.equal(contactLinks(groupOrders([row("a", { phone: "2615550101" })])[0]).whatsapp, null);
});

test("sin respuesta nueva no se pisa la anterior; los rechazos se explican", async () => {
  const original = globalThis.fetch; const calls = [];
  try {
    globalThis.fetch = async (url, init) => { calls.push([url, init.method, JSON.parse(init.body)]); return Response.json({ ok: true, updated: [{ id: "a", source_context_json: { brand_reply: { text: "Hola" } } }], skipped: [] }); };
    assert.equal((await sendOrderChange({ ids: ["a"], status: "completed", expected: "contacted" })).trail.reply, "Hola");
    assert.ok(!("reply" in calls[0][2])); assert.equal(calls[0][1], "PATCH");
    globalThis.fetch = async () => Response.json({ ok: false, reason: "order_changed" }, { status: 409 });
    await assert.rejects(sendOrderChange({ ids: ["a"], status: "completed", expected: "contacted" }), /cambió mientras/);
    globalThis.fetch = async () => Response.json({ ok: false }, { status: 403 });
    await assert.rejects(sendOrderChange({ ids: ["a"], status: "completed", expected: "contacted" }), /no responderlos/);
  } finally { globalThis.fetch = original; }
});

test("responder un pedido pide permiso de escritura y leerlo, el de datos personales", () => {
  assert.equal(requiredPermissionForAdminResource("PATCH", "consumer-portal/order-requests"), "marketplace:write");
  assert.equal(requiredPermissionForAdminResource("GET", "consumer-portal/order-requests"), "consumers.read_pii");
});

test("los pendientes distinguen nada para hacer de no pudimos mirar", () => {
  assert.equal(parsePendingWork({ ok: false }), null);
  const items = parsePendingWork({ ok: true, items: [{ key: "leads", status: "ready", total: 0 }, { key: "orders", status: "ready", total: 1, oldest: ago(72) }, { key: "tickets", status: "ready", total: "x" }, { key: "nuevo", status: "ready", total: 4 }] });
  assert.deepEqual(items.map((item) => [item.key, item.status]), [["leads", "ready"], ["orders", "ready"], ["tickets", "unavailable"]]);
  const view = pendingView(items);
  assert.deepEqual([view.todo.length, view.clear.length, view.failed.length], [1, 1, 1]);
  assert.match(pendingLabel(view.todo[0]), /^1 persona espera/); assert.ok(isLate(view.todo[0], now));
  assert.equal(pendingSummary(items.filter((item) => item.key === "leads")).tone, "good");
  assert.equal(pendingSummary(items.filter((item) => item.key === "tickets")).tone, "warn");
  assert.equal(countOpenCases(null, null, null).status, "unavailable");
  assert.deepEqual(countOpenCases({ rows: [] }, null, null), { key: "cases", status: "ready", total: 0, oldest: null });
});

test("la ventana de pendientes está en el marco, en la portada y en el buscador, y la tabla con exportación se conserva", () => {
  const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  assert.match(source("components/dashboard-shell.tsx"), /<PendingWorkDrawer access=\{pendingAccess\}/);
  assert.match(source("components/executive-realtime-crm.tsx"), /<PendingWorkTrigger surface="crm"/);
  assert.ok(!buildActionCommands("es-AR").some((item) => item.id === "do-pending"));
  assert.ok(buildActionCommands("es-AR", { pending: true }).some((item) => item.id === "do-pending"));
  const page = source("app/(app)/consumer-network/order-requests/page.tsx");
  assert.match(page, /<OrderDesk/); assert.match(page, /Tabla y exportación/); assert.match(page, /<DataTable/);
  for (const css of ["components/order-desk.module.css", "components/pending-work.module.css"]) assert.match(source(css), /prefers-reduced-motion/);
});
