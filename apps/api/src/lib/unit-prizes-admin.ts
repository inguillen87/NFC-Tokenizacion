import { getAdminTenantScope } from "./auth";
import { sql } from "./db";

export async function findScopedBatch(req: Request, bid: string, requestedTenant: string | null) {
  const { forcedTenantSlug } = getAdminTenantScope(req);
  const tenant = forcedTenantSlug || requestedTenant || null;
  const rows = tenant
    ? await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} AND t.slug = ${tenant} LIMIT 2`
    : await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} LIMIT 2`;
  if (rows.length !== 1) return null;
  return rows[0];
}

/** Lo que el panel puede ver: nunca el secreto del sorteo mientras la campaña siga abierta. */
export function campaignView(row: Record<string, any>) {
  return {
    id: row.id, mode: row.mode, status: row.status, prizeKind: row.prize_kind, prizeTitle: row.prize_title, prizeDescription: row.prize_description,
    pointsValue: row.points_value, winRatePercent: row.win_rate_bps == null ? null : Number(row.win_rate_bps) / 100,
    winnersTotal: row.winners_total, winnersRemaining: row.winners_remaining, drawCommitment: row.draw_commitment,
    drawSecret: row.status === "ended" ? row.draw_secret : null,
    legalTermsUrl: row.legal_terms_url, freeEntryChannel: row.free_entry_channel, redeemUntil: row.redeem_until, endsAt: row.ends_at,
    createdAt: row.created_at,
    stats: { claims: Number(row.claims || 0), won: Number(row.won || 0), redeemed: Number(row.redeemed || 0) },
  };
}

