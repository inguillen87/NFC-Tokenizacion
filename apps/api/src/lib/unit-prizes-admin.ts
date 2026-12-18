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


export type PrizeDailyPoint = { d: string; taps: number; won: number; redeemed: number };

/** Serie diaria continua (días sin actividad en cero) para los últimos `days` días, en fecha de Argentina. */
export function prizeDailySeries(rows: Array<{ d: string; taps?: unknown; won?: unknown; redeemed?: unknown }>, days = 30, now = new Date()): PrizeDailyPoint[] {
  const byDay = new Map<string, PrizeDailyPoint>();
  for (const r of rows) {
    const d = String(r.d).slice(0, 10);
    const cur = byDay.get(d) || { d, taps: 0, won: 0, redeemed: 0 };
    cur.taps += Number(r.taps || 0); cur.won += Number(r.won || 0); cur.redeemed += Number(r.redeemed || 0);
    byDay.set(d, cur);
  }
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(now);
  const base = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(base - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return byDay.get(d) || { d, taps: 0, won: 0, redeemed: 0 };
  });
}

export type PrizeClaimRow = { at: string; unit: string; status: "pending" | "redeemed"; redeemedAt: string | null; code: string };

/** Reclamo para el panel: la unidad y el código van enmascarados; el código completo solo lo tiene quien ganó. */
export function prizeClaimView(row: Record<string, unknown>): PrizeClaimRow {
  const uid = String(row.uid_hex || "").toUpperCase(), code = String(row.redemption_code || "");
  const iso = (v: unknown) => { const t = v instanceof Date ? v.getTime() : Date.parse(String(v || "")); return Number.isFinite(t) ? new Date(t).toISOString() : null; };
  return {
    at: iso(row.created_at) || "", unit: uid.length > 4 ? `···${uid.slice(-4)}` : "···",
    status: row.status === "redeemed" ? "redeemed" : "pending", redeemedAt: iso(row.redeemed_at),
    code: code.length > 4 ? `${code.slice(0, 3)}···${code.slice(-2)}` : "···",
  };
}
