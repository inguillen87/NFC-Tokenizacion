import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildConsumerOrders, cancelConsumerOrder, isOpenOrder, ordersSummary } from "../src/app/me/orders/orders-model.ts";

const at = (minutes) => new Date(Date.parse("2027-01-02T12:00:00Z") - minutes * 60_000).toISOString();
const row = (id, extra = {}) => ({ id, status: "requested", quantity: 1, created_at: at(0), product_title: `Producto ${id}`, tenant_slug: "uno", brand_name: "Bodega Uno", status_at: {}, reply: null, ...extra });

test("lo que se pidió junto a una marca se ve como un pedido; una falla nunca se ve como lista vacía", () => {
  const { orders } = buildConsumerOrders({ ok: true, items: [row("a"), row("b", { created_at: at(2) }), row("c", { tenant_slug: "dos" }), row("d", { created_at: at(900) })] });
  assert.deepEqual(orders.map((order) => order.lines.map((line) => line.id)), [["a", "b"], ["c"], ["d"]]);
  for (const broken of [null, { ok: false }, { ok: true }, { ok: true, items: [row("a", { status: "shipped" })] }, { ok: true, items: [null] }]) assert.equal(buildConsumerOrders(broken).status, "unavailable");
  assert.deepEqual(buildConsumerOrders({ ok: true, items: [] }), { status: "ready", orders: [] });
});

test("la frase de arriba dice quién respondió y no promete stock ni entrega", () => {
  const build = (...items) => buildConsumerOrders({ ok: true, items }).orders;
  assert.match(ordersSummary(build(row("a", { status: "contacted", reply: "Te escribimos." }), row("b", { tenant_slug: "dos", brand_name: "Olivar Dos" }))).title, /^Bodega Uno te respondió$/);
  assert.match(ordersSummary(build(row("a", { status: "contacted" }))).title, /ya está con tu pedido/);
  assert.match(ordersSummary(build(row("a"))).text, /todavía no respondió/);
  assert.match(ordersSummary(build(row("a"), row("b", { created_at: at(900) }))).title, /le llegaron a la marca$/);
  assert.equal(ordersSummary(build(row("a", { status: "cancelled" }))).title, "No tenés pedidos en curso");
  assert.ok(isOpenOrder({ status: "contacted" })); assert.ok(!isOpenOrder({ status: "completed" }));
});

test("cancelar avisa si quedó a medias o si la marca lo cambió antes", async () => {
  const original = globalThis.fetch; const order = { lines: [{ id: "a" }, { id: "b" }] };
  try {
    const urls = []; globalThis.fetch = async (url) => { urls.push(url); return Response.json({ ok: true }); };
    await cancelConsumerOrder(order); assert.deepEqual(urls, ["/api/consumer/purchases/a/cancel", "/api/consumer/purchases/b/cancel"]);
    globalThis.fetch = async () => Response.json({ ok: false }, { status: 409 });
    await assert.rejects(cancelConsumerOrder(order), /acaba de cambiar/);
    let first = true; globalThis.fetch = async () => { const ok = first; first = false; return Response.json({ ok }, { status: ok ? 200 : 500 }); };
    await assert.rejects(cancelConsumerOrder(order), /Se canceló un producto y faltó el resto/);
  } finally { globalThis.fetch = original; }
});

test("«Mis pedidos» está en el menú, en la portada y en el catálogo", () => {
  const source = (path) => readFileSync(new URL(`../src/app/me/${path}`, import.meta.url), "utf8");
  assert.match(source("_components/portal-navigation.tsx"), /href: "\/me\/orders", label: "Mis pedidos"/);
  assert.match(source("_components/me-portal-interactive-client.tsx"), /home-open-orders/);
  assert.match(source("marketplace/marketplace-grid-client.tsx"), /Ver en qué está/);
  assert.match(source("orders/orders.module.css"), /prefers-reduced-motion/);
});
