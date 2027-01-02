import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { askableNeeds, readBenefitAsk } from "@product/core";
import { benefitAskObstacle, returnBenefitAsk, spendBenefitAsk } from "../src/lib/benefit-ask-points.ts";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
const ID = "BBBBBBBB-0000-4000-8000-000000000001";
const A = "age_verification_required", B = "brand_conditions_review";

test("sólo se puede pedir lo que resuelve una persona de la marca", () => {
  assert.deepEqual(askableNeeds([B, A]), [A, B]);
  for (const reasons of [[], null, "x", [A, "insufficient_program_points"], ["availability_review"], [A, "otro"]]) assert.equal(askableNeeds(reasons), null);
});

test("un pedido sin datos completos del beneficio no se trata como beneficio", () => {
  assert.deepEqual(readBenefitAsk({ reward: { id: ID, points_cost: 120, needs: [A, "otro"] } }), { id: ID.toLowerCase(), points: 120, needs: [A], spentAt: null });
  for (const reward of [null, [], { id: "1", points_cost: 1 }, { id: ID, points_cost: "120" }, { id: ID, points_cost: -1 }, { id: ID }]) assert.equal(readBenefitAsk({ reward }), null);
  assert.equal(readBenefitAsk(null), null);
});

const capture = () => { const calls = []; const query = async (strings, ...values) => { calls.push({ text: strings.join("?"), values }); return []; }; return { calls, query }; };
const input = { orderId: ID.toLowerCase(), tenant: "uno", from: ["requested"], now: "2027-01-02T10:00:00.000Z", change: "{}" };

test("descontar bloquea el pedido y el saldo, exige puntos y cupo, y no repite", async () => {
  const { calls, query } = capture();
  await spendBenefitAsk(query, input);
  const [{ text, values }] = calls;
  assert.match(text, /FOR UPDATE OF o/); assert.match(text, /FOR UPDATE OF reward, member/);
  assert.match(text, /member\.points_balance >= ask\.points/); assert.match(text, /reward\.stock_remaining IS NULL OR reward\.stock_remaining > 0/);
  assert.match(text, /'\{reward,spent_at\}' IS NULL/); assert.match(text, /IS DISTINCT FROM 'customer'/); assert.match(text, /'REWARD_REDEEMED'::points_source, -points/);
  assert.match(text, /FROM locked, updated_member, updated_reward/, "el pedido sólo se cierra si se movieron los puntos");
  assert.ok(values.includes("uno"));
});

test("devolver exige que se haya descontado antes y usa el mismo importe", async () => {
  const { calls, query } = capture();
  await returnBenefitAsk(query, { ...input, from: ["completed"], status: "contacted" });
  assert.match(calls[0].text, /'\{reward,spent_at\}' IS NOT NULL/); assert.match(calls[0].text, /'ADMIN_ADJUSTMENT'::points_source, points/); assert.match(calls[0].text, /- 'spent_at'/);
});

test("el motivo de no poder descontar se dice sin adivinar", async () => {
  const say = (row) => benefitAskObstacle(async () => row ? [row] : [], input);
  assert.equal(await say({ short: true, no_stock: true }), "benefit_points_short");
  assert.equal(await say({ short: false, no_stock: true }), "benefit_out_of_stock");
  assert.equal(await say(null), "order_changed");
});

test("pedir un beneficio no toca puntos ni cupos, y el servidor decide si se puede pedir", async () => {
  const ask = await read("app/consumer/rewards/[rewardId]/ask/route.ts");
  const order = ["enforceConsumerMutationOrigin(req)", "getConsumerFromRequest(req)", "enforceCriticalRateLimit(req", "getPrivateConsumerRewardsSnapshot(", "askableNeeds(item.claim_unavailable_reasons)", "INSERT INTO marketplace_order_requests"].map((text) => ask.lastIndexOf(text));
  assert.ok(order.every((at, index) => at > 0 && (index === 0 || at > order[index - 1])), order.join());
  assert.match(ask, /NOT EXISTS/); assert.doesNotMatch(ask, /points_ledger|UPDATE /);
});

test("el panel descuenta de a un beneficio, a pedido expreso, y un cambio común no pisa uno ya descontado", async () => {
  const route = await read("app/admin/consumer-portal/order-requests/route.ts");
  assert.match(route, /body\?\.spend === true/); assert.match(route, /ids\.length !== 1 \|\| status !== "completed"/);
  assert.match(route, /\{reward,spent_at\}' IS NULL\s+RETURNING/);
});

test("qué cambió cuenta toques físicos válidos y no devuelve etiquetas ni personas", async () => {
  const route = await read("app/admin/analytics/changes/route.ts");
  assert.match(route, /checkAdminWithPermission\(req, "analytics:read"\)/); assert.match(route, /effectiveTenantFilter/);
  assert.match(route, /cmac_ok IS TRUE/); assert.match(route, /REPLAY_SUSPECT/); assert.match(route, /checkAdminPermission\(req, "crm:read"\)/);
  const answer = route.slice(route.indexOf("return json({\n    ok: true"));
  assert.doesNotMatch(answer, /uid|email|lat|lng/);
});
