import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { buildLoyaltyCard, loyaltyCardState, loyaltyObjectId, loyaltySaveClaims } from "../src/lib/google-wallet-loyalty.ts";
import { patchWalletObject } from "../src/lib/google-wallet-signer.ts";

const ISSUER = "3388000000000000000";
const base = { tenantSlug: "demobodega", tenantName: "Bodega Balmec", programName: "Club Terroir", pointsName: "Uvas", membershipId: "6f1c0f0e-0000-4000-8000-000000000001", balance: 50, lifetime: 130, next: { title: "Degustación para dos", cost: 80 }, available: { title: "10% de bienvenida", cost: 30 }, locale: "es" };

test("la tarjeta muestra saldo, acumulado y cuánto falta para el próximo beneficio", () => {
  const { loyaltyClass, loyaltyObject } = buildLoyaltyCard(ISSUER, base);
  assert.equal(loyaltyClass.id, `${ISSUER}.club_demobodega`);
  assert.equal(loyaltyObject.classId, loyaltyClass.id);
  assert.deepEqual(loyaltyObject.loyaltyPoints, { label: "Uvas", balance: { int: 50 } });
  assert.deepEqual(loyaltyObject.secondaryLoyaltyPoints.balance, { int: 130 });
  assert.match(loyaltyObject.textModulesData[0].body, /Ya te alcanza para: 10% de bienvenida \(30 Uvas\)\. Te faltan 30 Uvas para: Degustación para dos\./);
  assert.ok(!("barcode" in loyaltyObject));
});

test("sin beneficios publicados no promete nada y los saldos inválidos no rompen", () => {
  const s = loyaltyCardState({ ...base, next: null, available: null, balance: -5, lifetime: Number.NaN });
  assert.match(s.textModulesData[0].body, /todavía no publicó/);
  assert.equal(s.loyaltyPoints.balance.int, 0);
  assert.equal(s.secondaryLoyaltyPoints.balance.int, 0);
});

test("los beneficios con requisitos se avisan sin prometerlos ni decir que no existen", () => {
  const only = loyaltyCardState({ ...base, next: null, available: null, restricted: 4 }).textModulesData[0].body;
  assert.match(only, /requisitos/); assert.doesNotMatch(only, /todavía no publicó|Ya te alcanza/);
  assert.match(loyaltyCardState({ ...base, restricted: 1 }).textModulesData[0].body, /Te faltan 30 Uvas.*requisitos/);
});

test("un voucher reservado se anuncia primero y solo, sin decir que no hay beneficios", () => {
  assert.equal(loyaltyCardState({ ...base, next: null, available: null, vouchers: 1 }).textModulesData[0].body, "Tenés 1 voucher reservado para usar.");
  assert.match(loyaltyCardState({ ...base, vouchers: 2 }).textModulesData[0].body, /^Tenés 2 vouchers reservados para usar\. Ya te alcanza/);
});

test("la identidad es estable y opaca: ni cuenta ni membresía aparecen en el pase", () => {
  assert.equal(loyaltyObjectId(ISSUER, base.membershipId), loyaltyObjectId(ISSUER, base.membershipId));
  const raw = JSON.stringify(loyaltySaveClaims("sa@x.iam.gserviceaccount.com", buildLoyaltyCard(ISSUER, base)));
  assert.ok(!raw.includes(base.membershipId));
  assert.ok(!/accountName|accountId/.test(raw));
});

const config = { issuerId: ISSUER, serviceAccountEmail: "sa@x.iam.gserviceaccount.com", projectNumber: "1", poolId: "vercel", providerId: "vercel" };
const google = (statuses, calls) => async (url, init) => {
  calls.push({ url, method: init.method, body: JSON.parse(init.body) });
  if (url.includes("sts.")) return new Response('{"access_token":"fed"}');
  if (url.includes("generateAccessToken")) return new Response('{"accessToken":"acc"}');
  return new Response("{}", { status: statuses.shift() });
};

test("actualiza la tarjeta guardada e ignora la que nunca se guardó", async () => {
  const calls = [];
  assert.equal(await patchWalletObject(config, "t", "loyaltyObject", `${ISSUER}.member_a`, { a: 1 }, google([200], calls)), "updated");
  assert.equal(calls[2].method, "PATCH");
  assert.deepEqual(calls[1].body.scope, ["https://www.googleapis.com/auth/wallet_object.issuer"]);
  assert.equal(await patchWalletObject(config, "t", "loyaltyObject", `${ISSUER}.member_a`, {}, google([404], [])), "not_saved");
  await assert.rejects(() => patchWalletObject(config, "t", "loyaltyObject", `${ISSUER}.member_a`, {}, google([500], [])), /wallet_patch_failed_500/);
  await assert.rejects(() => patchWalletObject(config, "t", "loyaltyObject", "999.member_a", {}, google([200], [])), /out_of_scope/);
});

test("si Google rechaza el aviso, el saldo se actualiza igual", async () => {
  const calls = [];
  assert.equal(await patchWalletObject(config, "t", "loyaltyObject", `${ISSUER}.member_a`, { a: 1, notifyPreference: "X" }, google([400, 200], calls)), "updated");
  assert.deepEqual(calls.at(-1).body, { a: 1 });
});

test("la billetera y la tarjeta leen el saldo del libro de puntos, no la copia que queda vieja al canjear", async () => {
  for (const file of ["app/consumer/wallet/route.ts", "app/consumer/brands/route.ts", "app/consumer/passport/route.ts", "lib/google-wallet-loyalty-service.ts"]) {
    const source = await readFile(new URL(`../src/${file}`, import.meta.url), "utf8");
    assert.match(source, /COALESCE\(lm\.points_balance, m\.points_balance\)/, file);
    assert.match(source, /LEFT JOIN loyalty_members lm ON lm\.program_id = [^\n]+ AND lm\.consumer_id = m\.consumer_id AND lm\.tenant_id = m\.tenant_id/, file);
  }
});

test("emitir la tarjeta exige sesión del titular y rechaza otros orígenes", async () => {
  const source = await readFile(new URL("../src/app/consumer/wallet/google/loyalty/route.ts", import.meta.url), "utf8");
  const post = source.slice(source.indexOf("export async function POST"));
  assert.ok(post.indexOf("enforceConsumerMutationOrigin") < post.indexOf("getConsumerFromRequest"));
  assert.ok(post.indexOf("getConsumerFromRequest") < post.indexOf("readLoyaltyCard"));
  assert.ok(!/body\.(consumerId|balance|points)/.test(post));
});

test("el recibo de puntos del tap solo afirma puntos nuevos si el libro los registró", async () => {
  const route = await readFile(new URL("../src/app/mobile/passport/[eventId]/consumer/claim-points/route.ts", import.meta.url), "utf8");
  assert.ok(route.indexOf("consumeSunFreshHandoff") < route.indexOf("claimPointsForConsumer("), "la lectura vigente se exige antes de sumar");
  assert.match(route, /const status = awarded && Number\.isSafeInteger\(points\) && points > 0 \? "added"/);
  assert.match(route, /points: status === "added" \? points : 0/);
  assert.match(route, /const \{ member: _member, \.\.\.receipt \} = result/, "la ficha del socio no viaja en la respuesta");
});
