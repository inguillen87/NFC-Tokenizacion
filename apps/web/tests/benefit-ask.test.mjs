import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { askForBenefit, benefitNeeds, rewardReach } from "../src/app/me/_components/consumer-reward-reach.ts";
import { buildConsumerRewardsModel } from "../src/app/me/_components/consumer-rewards-model.ts";
import { buildConsumerOrders, openBenefitAsks } from "../src/app/me/orders/orders-model.ts";

const A = "age_verification_required", B = "brand_conditions_review", P = "insufficient_program_points";
const row = (n, cost, reasons, extra = {}) => ({ id: `bbbbbbbb-0000-4000-8000-00000000000${n}`, title: `Beneficio ${n}`, tenant_slug: "uno", tenant_name: "Bodega Uno", program_name: "Club", program_points_balance: 300, points_cost: cost, state: "reported", catalog_state: "reported", claim_id: null, can_claim: false, claim_unavailable_reasons: reasons, ...extra });
const items = (...rows) => buildConsumerRewardsModel({ ok: true, items: rows }, "2027-01-02T12:00:00Z").items;

test("se ofrece pedirlo sólo si alcanza y lo que falta lo comprueba la marca", () => {
  const [ok, short, locked, claimed] = items(row(1, 120, [A, B]), row(2, 120, [A, P]), row(3, 520, [A], { state: "locked", catalog_state: "locked" }), row(4, 50, [A], { claim_id: "c1", claim_status: "redeemed", points_spent: 50 }));
  assert.deepEqual(benefitNeeds(ok), [A, B]);
  for (const item of [short, locked, claimed]) assert.equal(benefitNeeds(item), null);
});

test("dice para cuántos alcanza y cuánto falta para el siguiente", () => {
  const list = items(row(1, 120, [A]), row(2, 90, [A]), row(3, 800, [P], { state: "locked", catalog_state: "locked" }), row(4, 520, [P], { state: "locked", catalog_state: "locked" }));
  assert.deepEqual(rewardReach(list, "uno", 300), { ready: 2, next: { title: "Beneficio 4", missing: 220 } });
  for (const [tenant, balance] of [["dos", 300], ["uno", 540], ["uno", null]]) assert.deepEqual(rewardReach(list, tenant, balance), { ready: 0, next: null });
});

test("un beneficio ya pedido no se ofrece dos veces y uno terminado se puede volver a pedir", () => {
  const order = (id, status, n) => ({ id, status, created_at: "2027-01-02T10:00:00Z", tenant_slug: "uno", reward: { id: `BBBBBBBB-0000-4000-8000-00000000000${n}`, points: 10, spent_at: null } });
  const { orders } = buildConsumerOrders({ ok: true, items: [order("1", "requested", 1), order("2", "contacted", 2), order("3", "completed", 3)] });
  assert.equal(orders.length, 3, "cada beneficio va en su propio pedido");
  assert.deepEqual(openBenefitAsks(orders), { "bbbbbbbb-0000-4000-8000-000000000001": "requested", "bbbbbbbb-0000-4000-8000-000000000002": "contacted" });
});

test("se envía una sola vez y una respuesta perdida no se repite", async () => {
  const original = globalThis.fetch; let calls = 0;
  try {
    globalThis.fetch = async (url, init) => { calls += 1; assert.equal(url, "/api/consumer/rewards/x/ask"); assert.equal(init.body, '{"note":"El sábado"}'); return Response.json({ ok: true }, { status: 201 }); };
    assert.deepEqual(await askForBenefit({ id: "x" }, " El sábado "), { ok: true });
    globalThis.fetch = async () => { calls += 1; throw new TypeError("red"); };
    assert.match((await askForBenefit({ id: "x" }, "")).message, /Mis pedidos/);
    assert.equal(calls, 2);
  } finally { globalThis.fetch = original; }
});

test("la tarjeta usa el pedido y la pantalla consulta los que ya están abiertos", () => {
  const source = (path) => readFileSync(new URL(`../src/app/me/rewards/${path}`, import.meta.url), "utf8");
  assert.match(source("rewards-client.tsx"), /needs \? <BenefitAsk/); assert.match(source("page.tsx"), /openBenefitAsks/); assert.match(source("benefit-ask.module.css"), /prefers-reduced-motion/);
});
