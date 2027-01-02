import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readPeriodChanges } from "../src/lib/period-changes.ts";
import { groupOrders, sendOrderChange } from "../src/lib/order-desk.ts";
import { requiredPermissionForAdminResource } from "../src/lib/permission-policy.ts";

const build = (extra = {}) => readPeriodChanges({ ok: true, days: 30, touches: { now: 20, before: 10 }, units: { now: 4, before: 2 }, countries: [], places: [], products: [], members: null, ...extra });
const ids = (data) => data.changes.map((change) => change.id);

test("la frase compara con el período anterior y un contrato roto no se muestra como cero", () => {
  const data = build();
  assert.equal(data.title, "20 toques válidos en los últimos 30 días"); assert.match(data.text, /^10 más que en los 30 días anteriores\. En 4 unidades distintas\.$/); assert.equal(data.tone, "good");
  assert.equal(build({ touches: { now: 1, before: 0 }, units: { now: 1, before: 0 } }).title, "1 toque válido en los últimos 30 días");
  assert.match(build({ touches: { now: 0, before: 0 } }).title, /^Sin toques válidos/);
  assert.equal(build({ touches: { now: 3, before: 12 } }).tone, "warn"); assert.equal(build({ touches: { now: 1, before: 3 } }).tone, "calm");
  for (const broken of [null, {}, { ok: true }, { ok: true, days: 5, touches: { now: 1, before: 1 }, units: { now: 1, before: 1 } }, { ok: true, days: 7, touches: { now: "x", before: 1 }, units: { now: 1, before: 1 } }]) assert.equal(readPeriodChanges(broken), null);
});

test("con pocos toques no se habla de crecimiento ni de que algo se apagó", () => {
  assert.deepEqual(ids(build({ places: [{ country: "AR", city: "Mendoza", now: 4, before: 1 }], products: [{ bid: "L", name: "Malbec", now: 0, before: 4 }] })), []);
  const data = build({ places: [{ country: "AR", city: "Mendoza", now: 12, before: 5 }], products: [{ bid: "L", name: "Malbec", now: 0, before: 6 }] });
  assert.deepEqual(ids(data), ["quiet", "surge"]); assert.equal(data.changes[0].action.bid, "L"); assert.equal(data.changes[1].title, "Mendoza creció");
});

test("«primera vez» exige historia previa y ningún toque anterior en el año", () => {
  const brazil = { country: "BR", now: 3, before: 0, ever: 0 };
  assert.deepEqual(ids(build({ countries: [brazil], places: [{ country: "BR", city: "São Paulo", now: 3, before: 0 }] })), ["country"]);
  assert.deepEqual(ids(build({ countries: [{ ...brazil, ever: 2 }] })), []);
  assert.deepEqual(ids(build({ touches: { now: 3, before: 0 }, countries: [brazil] })), []);
});

test("las personas nuevas sólo aparecen si la cuenta puede verlas", () => {
  assert.deepEqual(ids(build()), []); assert.match(build({ members: { now: 2, before: 0 } }).changes[0].title, /^2 personas nuevas/);
  assert.equal(requiredPermissionForAdminResource("GET", "analytics/changes"), "analytics:read");
});

test("un beneficio pedido va solo, dice qué comprobar y se descuenta sólo a pedido", async () => {
  const reward = { id: "bbbbbbbb-0000-4000-8000-000000000001", points_cost: 120, needs: ["age_verification_required"] };
  const row = (id, extra) => ({ id, consumer_id: "1", status: "requested", email: "a@example.com", product_title: id, tenant_slug: "uno", created_at: "2027-01-02T10:00:00Z", source_context_json: {}, ...extra });
  const groups = groupOrders([row("a", { source_context_json: { reward } }), row("b"), row("c")]);
  assert.deepEqual(groups.map((group) => [group.lines.length, group.benefit?.points ?? null]).sort(), [[1, 120], [2, null]]);
  const original = globalThis.fetch; const sent = [];
  try {
    globalThis.fetch = async (_url, init) => { sent.push(JSON.parse(init.body)); return Response.json({ ok: true, updated: [{ source_context_json: { reward: { ...reward, spent_at: "2027-01-02T11:00:00Z" } } }], skipped: [] }); };
    assert.equal((await sendOrderChange({ ids: ["a"], status: "completed", expected: "requested", spend: true })).benefit.spentAt, "2027-01-02T11:00:00.000Z");
    await sendOrderChange({ ids: ["a"], status: "completed", expected: "requested" });
    assert.equal(sent[0].spend, true); assert.ok(!("spend" in sent[1]));
    globalThis.fetch = async () => Response.json({ ok: false, reason: "benefit_points_short" }, { status: 409 });
    await assert.rejects(sendOrderChange({ ids: ["a"], status: "completed", expected: "requested", spend: true }), /No se descontó nada/);
  } finally { globalThis.fetch = original; }
});

test("la actividad busca un período con datos hasta que la persona elige uno", () => {
  const source = readFileSync(new URL("../src/components/tenant-engagement-panel.tsx", import.meta.url), "utf8");
  assert.match(source, /parsed\.matched === 0 && !choseRangeRef\.current && wider/); assert.match(source, /no hubo actividad: te mostramos/);
  assert.match(readFileSync(new URL("../src/components/tag-cases-board.module.css", import.meta.url), "utf8"), /\.list \{ position: relative;/);
});
