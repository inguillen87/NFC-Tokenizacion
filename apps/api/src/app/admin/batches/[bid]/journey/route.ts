export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { checkAdminWithPermission, getAdminActor, getAdminTenantAccess } from "../../../../../lib/auth";
import { json } from "../../../../../lib/http";
import { sql } from "../../../../../lib/db";
import { logAuditEvent } from "../../../../../lib/audit-logger";
import { JourneyError, normalizeJourney } from "../../../../../lib/product-journey";
import QRCode from "qrcode";
import { productUrls } from "@product/config";

const PERMISSION = "batch.product.configure";
const NO_STORE = { "cache-control": "no-store" };

async function findBatch(req: Request, bid: string) {
  const { forcedTenantSlug } = getAdminTenantAccess(req);
  const rows = forcedTenantSlug
    ? await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug, b.sdm_config->'sun'->'journey' AS journey FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} AND t.slug = ${forcedTenantSlug} LIMIT 2`
    : await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug, b.sdm_config->'sun'->'journey' AS journey FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} LIMIT 2`;
  return rows.length === 1 ? rows[0] : null;
}

export async function GET(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, PERMISSION);
  if (auth) return auth;
  const batch = await findBatch(req, (await context.params).bid);
  if (!batch) return json({ ok: false, reason: "batch_not_found" }, 404, NO_STORE);
  const publicPath = `/historia/${batch.tenant_slug}/${encodeURIComponent((await context.params).bid)}`;
  // QR de la página pública, para imprimir en contraetiqueta, caja o folleto. No reemplaza al tap NFC: solo abre la historia.
  const qrSvg = await QRCode.toString(new URL(publicPath, productUrls.web).toString(), { type: "svg", errorCorrectionLevel: "M", margin: 4, width: 512 }).catch(() => null);
  return json({ ok: true, journey: batch.journey ?? null, publicPath, qrSvg }, 200, NO_STORE);
}

// Guarda la historia completa (la empresa o una integración IoT con permiso de configuración del lote).
export async function POST(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, PERMISSION);
  if (auth) return auth;
  const { bid } = await context.params;
  const body = await req.json().catch(() => null);
  let journey;
  try {
    journey = normalizeJourney(body);
  } catch (error) {
    if (error instanceof JourneyError) return json({ ok: false, reason: error.reason }, error.status, NO_STORE);
    throw error;
  }
  const serialized = JSON.stringify(journey);
  if (serialized.length > 400_000) return json({ ok: false, reason: "journey_too_large" }, 413, NO_STORE);
  const batch = await findBatch(req, bid);
  if (!batch) return json({ ok: false, reason: "batch_not_found" }, 404, NO_STORE);
  await sql`
    UPDATE batches SET sdm_config = jsonb_set(
      jsonb_set(COALESCE(sdm_config, '{}'::jsonb), '{sun}', COALESCE(sdm_config->'sun', '{}'::jsonb), true),
      '{sun,journey}', ${serialized}::jsonb, true)
    WHERE id = ${batch.id}`;
  await logAuditEvent({
    actorId: getAdminActor(req).id || null, tenantId: String(batch.tenant_id), action: journey.published ? "product_journey_published" : "product_journey_saved",
    resourceType: "batch", resourceId: String(batch.id), beforeData: null,
    afterData: { stages: journey.stages.map((s) => ({ key: s.key, source: s.source, metrics: s.metrics.length })) },
  });
  return json({ ok: true, stages: journey.stages.length, publicPath: `/historia/${batch.tenant_slug}/${encodeURIComponent(bid)}` }, 200, NO_STORE);
}
