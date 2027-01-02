export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { checkAdminWithPermission, getAdminActor, getAdminTenantAccess } from "../../../../../lib/auth";
import { json } from "../../../../../lib/http";
import { sql } from "../../../../../lib/db";
import { logAuditEvent } from "../../../../../lib/audit-logger";
import QRCode from "qrcode";
import { batchTargetCountries } from "@product/core";
import { sanitizeWineElabelDraft, wineElabelPublishProblems } from "../../../../../lib/wine-elabel";

const PUBLIC_WEB = "https://nexid.lat";

const PERMISSION = "batch.product.configure";

async function findBatch(req: Request, bid: string) {
  const { forcedTenantSlug } = getAdminTenantAccess(req);
  const rows = forcedTenantSlug
    ? await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug, b.sdm_config->'sun' AS sun, b.sdm_config->'target_countries' AS target_countries, COALESCE(b.sdm_config->>'target_country', b.sdm_config->>'target_market') AS target_country FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} AND t.slug = ${forcedTenantSlug} LIMIT 2`
    : await sql`SELECT b.id, b.tenant_id, t.slug AS tenant_slug, b.sdm_config->'sun' AS sun, b.sdm_config->'target_countries' AS target_countries, COALESCE(b.sdm_config->>'target_country', b.sdm_config->>'target_market') AS target_country FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} LIMIT 2`;
  if (rows.length === 0) return { error: json({ ok: false, reason: "batch_not_found" }, 404) };
  if (rows.length > 1) return { error: json({ ok: false, reason: "DUPLICATE_BID" }, 409) };
  return { batch: rows[0] };
}

export async function GET(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, PERMISSION);
  if (auth) return auth;
  const { bid } = await context.params;
  const found = await findBatch(req, bid);
  if (found.error) return found.error;
  const sun = (found.batch.sun || {}) as Record<string, any>;
  const publicPath = `/e/${found.batch.tenant_slug}/${encodeURIComponent(bid)}`;
  // QR para imprimir en la etiqueta: corrección de errores M y margen de 4 módulos.
  const qrSvg = await QRCode.toString(PUBLIC_WEB + publicPath, { type: "svg", errorCorrectionLevel: "M", margin: 4, width: 512 }).catch(() => null);
  return json({ ok: true, bid, tenant: found.batch.tenant_slug, elabel: sun.elabel ?? null, product: { name: sun.product?.name ?? null, alcohol: sun.product?.alcohol ?? null, bottle: sun.product?.bottle ?? null }, publicPath, qrSvg, markets: batchTargetCountries(found.batch) }, 200, { "cache-control": "no-store" });
}

export async function PUT(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, PERMISSION);
  if (auth) return auth;
  const { bid } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ ok: false, reason: "invalid_body" }, 400);
  const found = await findBatch(req, bid);
  if (found.error) return found.error;

  const before = ((found.batch.sun || {}) as Record<string, any>).elabel ?? null;
  const draft = sanitizeWineElabelDraft(body);
  if (draft.published) {
    const problems = wineElabelPublishProblems(draft, ((found.batch.sun || {}) as Record<string, any>).product?.name);
    if (problems.length) return json({ ok: false, reason: "wine_elabel_incomplete", problems }, 422);
  }

  await sql`
    UPDATE batches
    SET sdm_config = jsonb_set(
      jsonb_set(COALESCE(sdm_config, '{}'::jsonb), '{sun}', COALESCE(sdm_config->'sun', '{}'::jsonb), true),
      '{sun,elabel}', ${JSON.stringify(draft)}::jsonb, true)
    WHERE id = ${found.batch.id}`;

  await logAuditEvent({
    actorId: getAdminActor(req).id || null,
    tenantId: String(found.batch.tenant_id),
    action: draft.published ? "wine_elabel_published" : "wine_elabel_saved",
    resourceType: "batch",
    resourceId: String(found.batch.id),
    beforeData: before,
    afterData: draft,
  });

  return json({ ok: true, elabel: draft, publicPath: `/e/${found.batch.tenant_slug}/${encodeURIComponent(bid)}` }, 200, { "cache-control": "no-store" });
}
export const POST = PUT;
