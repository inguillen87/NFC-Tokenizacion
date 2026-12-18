export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { checkAdmin, checkAdminPermission, getAdminActor } from "../../../../../lib/auth";
import { json } from "../../../../../lib/http";
import { sql } from "../../../../../lib/db";
import { logAuditEvent } from "../../../../../lib/audit-logger";
import { isMissingRelationError, newDrawSecret, normalizeCampaignInput, UnitPrizeError } from "../../../../../lib/unit-prizes";
import { campaignView, findScopedBatch, prizeClaimView, prizeDailySeries } from "../../../../../lib/unit-prizes-admin";

const NO_STORE = { "cache-control": "no-store" };

export async function GET(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdmin(req, ["super_admin", "tenant_admin", "tenant_operator"]);
  if (auth) return auth;
  const permission = checkAdminPermission(req, "rewards:read");
  if (permission) return permission;
  const { bid } = await context.params;
  const batch = await findScopedBatch(req, bid, new URL(req.url).searchParams.get("tenant"));
  if (!batch) return json({ ok: false, error: "batch_not_found" }, 404, NO_STORE);
  try {
    const rows = await sql`
      SELECT p.*, count(c.id) AS claims, count(c.id) FILTER (WHERE c.outcome = 'won') AS won, count(c.id) FILTER (WHERE c.status = 'redeemed') AS redeemed
      FROM unit_prize_campaigns p LEFT JOIN unit_prize_claims c ON c.campaign_id = p.id
      WHERE p.batch_id = ${batch.id} GROUP BY p.id ORDER BY p.created_at DESC LIMIT 20`;
    // Actividad diaria de los últimos 30 días (fecha de Argentina) para el gráfico del panel. Solo conteos, sin UID.
    const daily = rows.length ? await sql`
      SELECT campaign_id, d, sum(taps) AS taps, sum(won) AS won, sum(redeemed) AS redeemed FROM (
        SELECT campaign_id, to_char(created_at AT TIME ZONE 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD') AS d, 1 AS taps, (outcome = 'won')::int AS won, 0 AS redeemed
          FROM unit_prize_claims WHERE batch_id = ${batch.id} AND created_at > now() - interval '31 days'
        UNION ALL
        SELECT campaign_id, to_char(redeemed_at AT TIME ZONE 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD') AS d, 0, 0, 1
          FROM unit_prize_claims WHERE batch_id = ${batch.id} AND status = 'redeemed' AND redeemed_at > now() - interval '31 days'
      ) x GROUP BY campaign_id, d` : [];
    // Últimos premios entregados por campaña (hasta 12 c/u), para que el mostrador vea qué falta canjear.
    const recent = rows.length ? await sql`
      SELECT campaign_id, uid_hex, redemption_code, status, created_at, redeemed_at FROM (
        SELECT c.*, row_number() OVER (PARTITION BY campaign_id ORDER BY created_at DESC) AS rn
        FROM unit_prize_claims c WHERE batch_id = ${batch.id} AND outcome = 'won') x
      WHERE rn <= 12 ORDER BY created_at DESC` : [];
    return json({ ok: true, available: true, campaigns: rows.map((row) => ({ ...campaignView(row), recent: recent.filter((x) => x.campaign_id === row.id).map(prizeClaimView), daily: prizeDailySeries(daily.filter((x) => x.campaign_id === row.id) as Array<{ d: string }>) })) }, 200, NO_STORE);
  } catch (error) {
    if (isMissingRelationError(error)) return json({ ok: true, available: false, campaigns: [] }, 200, NO_STORE);
    throw error;
  }
}

export async function POST(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdmin(req, ["super_admin", "tenant_admin", "tenant_operator"]);
  if (auth) return auth;
  const permission = checkAdminPermission(req, "rewards:write");
  if (permission) return permission;
  const { bid } = await context.params;
  const body = await req.json().catch(() => null);
  let input;
  try {
    input = normalizeCampaignInput(body);
  } catch (error) {
    if (error instanceof UnitPrizeError) return json({ ok: false, error: error.reason }, error.status, NO_STORE);
    throw error;
  }
  const batch = await findScopedBatch(req, bid, typeof body?.tenant === "string" ? body.tenant : null);
  if (!batch) return json({ ok: false, error: "batch_not_found" }, 404, NO_STORE);
  const { secret, commitment } = newDrawSecret();
  const actor = getAdminActor(req);
  try {
    const [row] = await sql`
      INSERT INTO unit_prize_campaigns (tenant_id, batch_id, mode, prize_kind, prize_title, prize_description, points_value, win_rate_bps, winners_total, winners_remaining,
        draw_secret, draw_commitment, legal_terms_url, free_entry_channel, redeem_until, ends_at, created_by)
      VALUES (${batch.tenant_id}, ${batch.id}, ${input.mode}, ${input.prizeKind}, ${input.prizeTitle}, ${input.prizeDescription}, ${input.pointsValue}, ${input.winRateBps},
        ${input.winnersTotal}, ${input.winnersTotal}, ${secret}, ${commitment}, ${input.legalTermsUrl}, ${input.freeEntryChannel}, ${input.redeemUntil}, ${input.endsAt}, ${actor.id || null})
      RETURNING *`;
    await logAuditEvent({ actorId: actor.id || null, tenantId: String(batch.tenant_id), action: "unit_prize_campaign_created", resourceType: "unit_prize_campaign", resourceId: String(row.id), beforeData: null, afterData: { ...campaignView(row), drawSecret: undefined } });
    return json({ ok: true, campaign: campaignView(row) }, 201, NO_STORE);
  } catch (error) {
    if (isMissingRelationError(error)) return json({ ok: false, error: "prizes_not_enabled_yet" }, 503, NO_STORE);
    throw error;
  }
}
