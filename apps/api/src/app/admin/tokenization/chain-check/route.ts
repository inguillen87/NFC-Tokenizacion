export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

import { checkAdmin, checkAdminPermission, getAdminTenantScope } from "../../../../lib/auth";
import { effectiveTenantFilter } from "../../../../lib/admin-tenant-filter";
import { adminCriticalRateLimitIdentity, enforceCriticalRateLimit } from "../../../../lib/critical-rate-limit";
import { json } from "../../../../lib/http";
import { sql } from "../../../../lib/db";
import { checkCertificatesOnChain, type ChainCheckRow } from "../../../../lib/polygon-chain-check";

const noStore = { "cache-control": "private, no-store" };

/** Lee en Polygon los certificados ya emitidos de la empresa. No escribe en la red ni en la base. */
export async function GET(req: Request): Promise<Response> {
  const auth = await checkAdmin(req);
  if (auth) return auth;
  const permission = checkAdminPermission(req, "tokenization:read");
  if (permission) return permission;
  const limited = await enforceCriticalRateLimit(req, { rateClass: "observability_read", ...adminCriticalRateLimitIdentity(req) });
  if (limited) return limited;

  const tenant = effectiveTenantFilter({
    forcedTenantSlug: getAdminTenantScope(req).forcedTenantSlug,
    requestedTenantSlug: new URL(req.url).searchParams.get("tenant"),
  }) || null;
  try {
    const rows = await sql/*sql*/`
      SELECT tr.id, tr.bid, tr.uid_hex, tr.token_id, tr.tx_hash, tr.external_ref
      FROM tokenization_requests tr
      JOIN tenants tn ON tn.id = tr.tenant_id
      WHERE (${tenant}::text IS NULL OR tn.slug = ${tenant})
        AND tr.token_id IS NOT NULL
        AND lower(tr.network) = 'polygon-amoy'
      ORDER BY tr.requested_at DESC
      LIMIT 60
    ` as ChainCheckRow[];
    const { observedAt, node, checks } = await checkCertificatesOnChain(rows);
    return json({ ok: true, network: "polygon-amoy", observed_at: observedAt, node, checks }, 200, noStore);
  } catch (error) {
    console.error("[admin_tokenization_chain_check]", error instanceof Error ? error.message : "unavailable");
    return json({ ok: false, reason: "tokenization_chain_check_unavailable" }, 503, noStore);
  }
}
