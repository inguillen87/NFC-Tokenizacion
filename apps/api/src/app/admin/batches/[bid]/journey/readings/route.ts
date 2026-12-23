export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { checkAdminWithPermission, getAdminActor, getAdminTenantAccess } from "../../../../../../lib/auth";
import { json } from "../../../../../../lib/http";
import { sql } from "../../../../../../lib/db";
import { logAuditEvent } from "../../../../../../lib/audit-logger";
import { JourneyError, appendJourneyReadings } from "../../../../../../lib/product-journey";

const PERMISSION = "batch.product.configure";
const NO_STORE = { "cache-control": "no-store" };

async function findBatch(req: Request, bid: string) {
  const { forcedTenantSlug } = getAdminTenantAccess(req);
  const rows = forcedTenantSlug
    ? await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug, b.sdm_config->'sun'->'journey' AS journey FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} AND t.slug = ${forcedTenantSlug} LIMIT 2`
    : await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug, b.sdm_config->'sun'->'journey' AS journey FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} LIMIT 2`;
  return rows.length === 1 ? rows[0] : null;
}

// Ingesta de lecturas de sensores: un gateway IoT suma puntos a una métrica de una etapa sin reenviar toda la historia.
// Cuerpo: { stage, metric, points: [{ t, v }], label?, unit?, target?, device?, source? }.
export async function POST(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, PERMISSION);
  if (auth) return auth;
  const { bid } = await context.params;
  const body = await req.json().catch(() => null);
  // Si dos envíos llegan juntos, el segundo reintenta sobre la versión ya actualizada en vez de pisarla.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const batch = await findBatch(req, bid);
    if (!batch) return json({ ok: false, reason: "batch_not_found" }, 404, NO_STORE);
    let result;
    try {
      result = appendJourneyReadings(batch.journey, body);
    } catch (error) {
      if (error instanceof JourneyError) return json({ ok: false, reason: error.reason }, error.status, NO_STORE);
      throw error;
    }
    const serialized = JSON.stringify(result.journey);
    if (serialized.length > 400_000) return json({ ok: false, reason: "journey_too_large" }, 413, NO_STORE);
    const previous = typeof (batch.journey as Record<string, unknown>)?.updatedAt === "string" ? String((batch.journey as Record<string, unknown>).updatedAt) : null;
    const updated = await sql`
      UPDATE batches SET sdm_config = jsonb_set(sdm_config, '{sun,journey}', ${serialized}::jsonb, true)
      WHERE id = ${batch.id} AND (sdm_config->'sun'->'journey'->>'updatedAt') IS NOT DISTINCT FROM ${previous}
      RETURNING id`;
    if (!updated.length) continue;
    await logAuditEvent({
      actorId: getAdminActor(req).id || null, tenantId: String(batch.tenant_id), action: "product_journey_readings_appended",
      resourceType: "batch", resourceId: String(batch.id), beforeData: null,
      afterData: { stage: result.stage, metric: result.metric, received: result.received, added: result.added, total: result.total, created: result.created },
    });
    return json({ ok: true, stage: result.stage, metric: result.metric, received: result.received, added: result.added, total: result.total, created: result.created }, 200, NO_STORE);
  }
  return json({ ok: false, reason: "journey_busy" }, 409, NO_STORE);
}
