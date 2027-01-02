export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { storedOrderStatuses } from "@product/core";
import { effectiveTenantFilter } from "../../../lib/admin-tenant-filter";
import { checkAdmin, checkAdminPermission, getAdminTenantScope } from "../../../lib/auth";
import { sql } from "../../../lib/db";
import { json } from "../../../lib/http";

/** Los interesados no se pueden marcar como atendidos: se cuentan sólo los recientes para que el aviso se apague solo. */
const LEAD_DAYS = 14;
type Counted = Array<{ total: number | string; oldest: string | null }>;
type Source = { key: string; permissions: readonly string[]; read: (tenant: string) => Promise<unknown> };

/** Cada fuente pide el permiso de quien la puede resolver. Sólo viajan cantidades y fechas: ningún dato personal. */
const SOURCES: readonly Source[] = [
  { key: "orders", permissions: ["marketplace:write", "consumers.read_pii"], read: (tenant) => sql/*sql*/`
    SELECT count(DISTINCT (o.tenant_id, o.consumer_id))::int AS total, min(o.created_at) AS oldest
    FROM marketplace_order_requests o JOIN tenants t ON t.id = o.tenant_id
    WHERE LOWER(o.status) = ANY(${storedOrderStatuses("requested")}::text[]) AND (${tenant} = '' OR t.slug = ${tenant})` },
  { key: "leads", permissions: ["leads.manage"], read: (tenant) => sql/*sql*/`
    SELECT count(*)::int AS total, min(l.created_at) AS oldest
    FROM leads l LEFT JOIN tenants t ON t.id = l.tenant_id
    WHERE l.status = 'new' AND l.created_at > now() - make_interval(days => ${LEAD_DAYS}::int) AND (${tenant} = '' OR t.slug = ${tenant})` },
  { key: "tickets", permissions: ["leads.manage"], read: (tenant) => sql/*sql*/`
    SELECT count(*)::int AS total, min(k.created_at) AS oldest
    FROM tickets k LEFT JOIN tenants t ON t.id = k.tenant_id
    WHERE k.status = 'open' AND (${tenant} = '' OR t.slug = ${tenant})` },
  { key: "reviews", permissions: ["consumer_experiences.moderate"], read: (tenant) => sql/*sql*/`
    SELECT count(*)::int AS total, min(e.created_at) AS oldest
    FROM consumer_product_experiences e JOIN tenants t ON t.id = e.tenant_id
    WHERE e.moderation_status IN ('pending', 'needs_brand_response') AND (${tenant} = '' OR t.slug = ${tenant})` },
  { key: "certificates", permissions: ["tokenization:write"], read: (tenant) => sql/*sql*/`
    SELECT count(*)::int AS total, min(r.requested_at) AS oldest
    FROM tokenization_requests r LEFT JOIN tenants t ON t.id = r.tenant_id
    WHERE r.status IN ('pending', 'reconciling', 'failed') AND (${tenant} = '' OR t.slug = ${tenant})` },
];

/** Qué espera una respuesta de esta persona. Una fuente que falla se informa como no disponible: nunca como cero. */
export async function GET(req: Request) {
  const auth = await checkAdmin(req);
  if (auth) return auth;
  const { forcedTenantSlug } = getAdminTenantScope(req);
  const tenant = effectiveTenantFilter({ forcedTenantSlug, requestedTenantSlug: new URL(req.url).searchParams.get("tenant") });
  const allowed = SOURCES.filter((source) => source.permissions.every((permission) => checkAdminPermission(req, permission) === null));
  const items = await Promise.all(allowed.map(async (source) => {
    try {
      const [row] = await source.read(tenant) as Counted;
      const total = Number(row?.total);
      if (!Number.isSafeInteger(total) || total < 0) throw new Error("count_invalid");
      const oldest = row?.oldest ? new Date(row.oldest) : null;
      return { key: source.key, status: "ready", total, oldest: total && oldest && !Number.isNaN(oldest.getTime()) ? oldest.toISOString() : null };
    } catch (error) {
      console.error("[admin_pending_work]", source.key, error instanceof Error ? error.message : "unknown");
      return { key: source.key, status: "unavailable", total: null, oldest: null };
    }
  }));
  return json({ ok: true, tenant: tenant || null, items }, 200, { "cache-control": "private, no-store" });
}
