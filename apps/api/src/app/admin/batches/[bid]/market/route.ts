export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { batchTargetCountries, countryCode, MAX_TARGET_COUNTRIES, normalizeTargetCountries } from "@product/core";
import { logAuditEvent } from "../../../../../lib/audit-logger";
import { checkAdminWithPermission, getAdminActor, getAdminTenantAccess } from "../../../../../lib/auth";
import { sql } from "../../../../../lib/db";
import { json } from "../../../../../lib/http";

/**
 * Países donde se vende el lote. Es un dato de distribución, no parte de la ficha pública: por eso también se puede
 * cambiar en los lotes que usan revisión editorial. Sólo escribe estas claves y deja el resto de la configuración igual.
 */
export async function PUT(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, "batch.product.configure");
  if (auth) return auth;
  const { bid } = await context.params;
  const body = await req.json().catch(() => null) as { target_countries?: unknown } | null;
  const requested = body?.target_countries;
  if (!Array.isArray(requested)) return json({ ok: false, reason: "market_countries_required" }, 400);
  if (requested.length > MAX_TARGET_COUNTRIES) return json({ ok: false, reason: "market_countries_limit", max: MAX_TARGET_COUNTRIES }, 422);
  if (requested.some((item) => countryCode(item) === null)) return json({ ok: false, reason: "market_country_invalid" }, 422);
  const targets = normalizeTargetCountries(requested);

  const { forcedTenantSlug } = getAdminTenantAccess(req);
  const rows = forcedTenantSlug
    ? await sql`SELECT b.id, b.tenant_id, b.sdm_config FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} AND t.slug = ${forcedTenantSlug} LIMIT 2`
    : await sql`SELECT b.id, b.tenant_id, b.sdm_config FROM batches b WHERE b.bid = ${bid} LIMIT 2`;
  if (!rows[0]) return json({ ok: false, reason: "batch_not_found" }, 404);
  if (rows.length > 1) return json({ ok: false, reason: "DUPLICATE_BID" }, 409);

  const before = batchTargetCountries(rows[0].sdm_config);
  // Los campos anteriores quedan alineados para lo que todavía los lee.
  const patch = { target_countries: targets, target_country: targets.length === 1 ? targets[0] : null, target_market: targets.join(", ") || null };
  const updated = await sql`
    UPDATE batches SET sdm_config = COALESCE(sdm_config, '{}'::jsonb) || ${JSON.stringify(patch)}::jsonb
    WHERE id = ${rows[0].id}
    RETURNING bid`;
  if (!updated[0]) return json({ ok: false, reason: "batch_not_found" }, 404);

  await logAuditEvent({
    actorId: getAdminActor(req).id || null,
    tenantId: String(rows[0].tenant_id),
    action: "batch_market_updated",
    resourceType: "batch",
    resourceId: String(rows[0].id),
    beforeData: { target_countries: before },
    afterData: { target_countries: targets },
  });
  return json({ ok: true, bid, target_countries: targets }, 200, { "cache-control": "no-store" });
}
export const POST = PUT;
