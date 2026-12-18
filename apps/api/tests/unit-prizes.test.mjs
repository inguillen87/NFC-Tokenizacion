import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeCampaignInput, unitDrawScore, unitWinsByDraw, drawCommitment, newDrawSecret, newRedemptionCode, normalizeRedemptionCode, claimUnitPrize, redeemUnitPrize } from "../src/lib/unit-prizes.ts";

test("botellas doradas: exige bases y participación gratuita (Lealtad Comercial)", () => {
  const base = { mode: "golden", prizeKind: "tasting", prizeTitle: "Degustación para 2", winRateBps: 500, winnersTotal: 50 };
  assert.throws(() => normalizeCampaignInput(base), /legal_terms_required_for_golden/);
  assert.throws(() => normalizeCampaignInput({ ...base, legalTermsUrl: "https://balmec.example/bases" }), /free_entry_channel_required_for_golden/);
  assert.throws(() => normalizeCampaignInput({ ...base, legalTermsUrl: "http://inseguro", freeEntryChannel: "x" }), /legal_terms_url_invalid/);
  const ok = normalizeCampaignInput({ ...base, legalTermsUrl: "https://balmec.example/bases", freeEntryChannel: "Pedí tu código gratis en balmec.example/participar" });
  assert.equal(ok.winRateBps, 500);
  assert.equal(normalizeCampaignInput({ mode: "batch_all", prizeKind: "event", prizeTitle: "Cata de lanzamiento" }).winRateBps, null);
  assert.throws(() => normalizeCampaignInput({ mode: "batch_all", prizeKind: "points", prizeTitle: "Puntos" }), /points_value_required/);
});

test("el sorteo es fijo por botella, ronda la tasa pedida y se audita con el compromiso", () => {
  const { secret, commitment } = newDrawSecret();
  assert.equal(commitment, drawCommitment(secret));
  assert.equal(unitDrawScore(secret, "04a1b2"), unitDrawScore(secret, "04A1B2"));
  let wins = 0;
  for (let i = 0; i < 20000; i += 1) if (unitWinsByDraw(secret, i.toString(16).padStart(14, "0"), 1000)) wins += 1;
  assert.ok(wins > 1700 && wins < 2300, `ganadores ${wins} de 20000 al 10%`);
});

test("códigos de canje legibles, únicos y tolerantes al tipeo", () => {
  const codes = new Set(Array.from({ length: 2000 }, () => newRedemptionCode()));
  assert.equal(codes.size, 2000);
  const code = [...codes][0];
  assert.match(code, /^NX-[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
  assert.equal(normalizeRedemptionCode(code.toLowerCase().replace(/-/g, " ")), code);
  assert.equal(normalizeRedemptionCode("NX-00000-11111"), null);
});

function fakeDb({ campaign, claims = [] }) {
  const state = { campaign, claims };
  const sql = async (strings, ...v) => {
    const q = strings.join("?");
    if (q.includes("FROM unit_prize_campaigns") && q.includes("status = 'active'")) return state.campaign && state.campaign.status === "active" ? [state.campaign] : [];
    if (q.startsWith("SELECT outcome")) return state.claims.filter((c) => c.campaign_id === v[0] && c.uid_hex === v[1]);
    if (q.includes("winners_remaining = winners_remaining - 1")) { if (state.campaign.winners_remaining > 0) { state.campaign.winners_remaining -= 1; return [{}]; } return []; }
    if (q.includes("INSERT INTO unit_prize_claims")) {
      if (state.claims.some((c) => c.campaign_id === v[0] && c.uid_hex === v[3])) return [];
      const row = { campaign_id: v[0], uid_hex: v[3], outcome: v[5], redemption_code: v[6], status: "issued" };
      state.claims.push(row); return [row];
    }
    if (q.includes("UPDATE unit_prize_claims c SET status = 'redeemed'")) {
      const row = state.claims.find((c) => c.redemption_code === v[1] && c.status === "issued");
      if (!row) return [];
      row.status = "redeemed"; return [{ redemption_code: row.redemption_code, prize_title: "Degustación", prize_kind: "tasting", points_value: null }];
    }
    if (q.includes("SELECT c.status, c.redeemed_at")) { const row = state.claims.find((c) => c.redemption_code === v[0]); return row ? [{ status: row.status, tenant_slug: "demobodega" }] : []; }
    throw new Error("query no esperada: " + q);
  };
  return { sql, state };
}

test("lote premiado: cada botella gana una vez y repetir el tap devuelve el mismo cupón", async () => {
  const { sql } = fakeDb({ campaign: { id: "c1", status: "active", mode: "batch_all", prize_kind: "tasting", prize_title: "Degustación" } });
  const a = await claimUnitPrize(sql, { tenantId: "t", batchId: "b", uidHex: "04aa", eventId: "e1" });
  const b = await claimUnitPrize(sql, { tenantId: "t", batchId: "b", uidHex: "04AA", eventId: "e2" });
  assert.equal(a.status, "won");
  assert.equal(b.code, a.code);
});

test("botellas doradas: nunca se entregan más premios que el cupo", async () => {
  const { secret } = newDrawSecret();
  const { sql, state } = fakeDb({ campaign: { id: "c2", status: "active", mode: "golden", win_rate_bps: 10000, winners_remaining: 3, draw_secret: secret, prize_kind: "event", prize_title: "Evento" } });
  const results = [];
  for (let i = 0; i < 6; i += 1) results.push(await claimUnitPrize(sql, { tenantId: "t", batchId: "b", uidHex: `04${i}`, eventId: `e${i}` }));
  assert.equal(results.filter((r) => r.status === "won").length, 3);
  assert.equal(state.campaign.winners_remaining, 0);
});

test("un cupón se canjea una sola vez", async () => {
  const { sql } = fakeDb({ campaign: { id: "c3", status: "active", mode: "batch_all", prize_kind: "tasting", prize_title: "Degustación" } });
  const won = await claimUnitPrize(sql, { tenantId: "t", batchId: "b", uidHex: "04bb", eventId: "e" });
  assert.equal((await redeemUnitPrize(sql, { tenantSlug: "demobodega", code: won.code, actor: "op" })).ok, true);
  await assert.rejects(() => redeemUnitPrize(sql, { tenantSlug: "demobodega", code: won.code, actor: "op" }), /redemption_code_already_used/);
  await assert.rejects(() => redeemUnitPrize(sql, { tenantSlug: "otra", code: won.code, actor: "op" }), /not_found|already_used/);
});

test("rutas: tap fresco para reclamar, permisos de premios y secreto oculto hasta el cierre", () => {
  const claim = readFileSync(new URL("../src/app/mobile/passport/[eventId]/prize/route.ts", import.meta.url), "utf8");
  assert.match(claim, /consumeSunFreshHandoff\(req, body, \{/);
  assert.match(claim, /"unit_prize_claim"/);
  const admin = readFileSync(new URL("../src/lib/unit-prizes-admin.ts", import.meta.url), "utf8");
  assert.match(admin, /drawSecret: row\.status === "ended" \? row\.draw_secret : null/);
  const redeem = readFileSync(new URL("../src/app/admin/prizes/redeem/route.ts", import.meta.url), "utf8");
  assert.match(redeem, /"rewards:validate"/);
  const migration = readFileSync(new URL("../db/migrations/20261216130000_0128_unit_prize_campaigns.sql", import.meta.url), "utf8");
  assert.match(migration, /UNIQUE \(campaign_id, uid_hex\)/);
});

test("serie diaria de premios: continua, en ceros los días sin actividad y termina hoy (Argentina)", async () => {
  const { prizeDailySeries } = await import("../src/lib/unit-prizes-admin.ts");
  const s = prizeDailySeries([{ d: "2026-12-15", taps: "3", won: "1" }, { d: "2026-12-15", redeemed: 1 }, { d: "2026-11-01", taps: 9 }], 7, new Date("2026-12-17T01:30:00Z"));
  assert.equal(s.length, 7);
  assert.equal(s.at(-1).d, "2026-12-16");
  assert.deepEqual(s.at(-2), { d: "2026-12-15", taps: 3, won: 1, redeemed: 1 });
  assert.equal(s.reduce((n, p) => n + p.taps, 0), 3);
});

test("el reclamo de premio no rompe con ids de tap numéricos (events.id es bigint, la columna es uuid)", async () => {
  const { claimEventUuid, claimUnitPrize } = await import("../src/lib/unit-prizes.ts");
  assert.equal(claimEventUuid("184467"), null);
  assert.equal(claimEventUuid(184467), null);
  assert.equal(claimEventUuid("3f2b8c1e-9d4a-4f6b-8a1c-2e5d7f9b0c3a"), "3f2b8c1e-9d4a-4f6b-8a1c-2e5d7f9b0c3a");
  const inserts = [];
  const sql = async (strings, ...values) => {
    const q = strings.join("?");
    if (q.includes("FROM unit_prize_campaigns")) return [{ id: "c1", mode: "batch_all", prize_title: "Degustación", prize_kind: "tasting" }];
    if (q.includes("INSERT INTO unit_prize_claims")) { inserts.push(values); return [{ outcome: "won", redemption_code: values[6] }]; }
    return [];
  };
  const r = await claimUnitPrize(sql, { tenantId: "t", batchId: "b", uidHex: "04aa", eventId: "184467" });
  assert.equal(r.status, "won");
  assert.equal(inserts[0][4], null); // nunca un id numérico en la columna uuid
});

test("el panel ve los reclamos con unidad y código enmascarados", async () => {
  const { prizeClaimView } = await import("../src/lib/unit-prizes-admin.ts");
  const v = prizeClaimView({ uid_hex: "0487856a0b1090", redemption_code: "NX-ABCDE-FGHJK", status: "issued", created_at: new Date("2026-12-17T11:42:00Z"), redeemed_at: null });
  assert.deepEqual(v, { at: "2026-12-17T11:42:00.000Z", unit: "···1090", status: "pending", redeemedAt: null, code: "NX-···JK" });
  assert.equal(JSON.stringify(v).includes("ABCDE"), false);
  assert.equal(prizeClaimView({ status: "redeemed", redeemed_at: "2026-12-18T10:00:00Z" }).status, "redeemed");
});
