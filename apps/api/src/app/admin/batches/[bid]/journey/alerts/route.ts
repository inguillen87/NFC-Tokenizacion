export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
import { checkAdminWithPermission, getAdminActor, getAdminTenantAccess } from "../../../../../../lib/auth";
import { json } from "../../../../../../lib/http";
import { sql } from "../../../../../../lib/db";
import { logAuditEvent } from "../../../../../../lib/audit-logger";
import { journeyAlertEmail, journeyMailReady, maskEmail, sendJourneyMail } from "../../../../../../lib/journey-alert";
import { claimJourneyAlert, journeyAlertRecipients, journeyPanelUrl } from "../../../../../../lib/journey-alert-notify";

const PERMISSION = "batch.product.configure";
const NO_STORE = { "cache-control": "no-store" };

async function findBatch(req: Request, bid: string) {
  const forced = getAdminTenantAccess(req).forcedTenantSlug || null;
  const rows = await sql`
    SELECT b.id::text AS id, b.tenant_id::text AS tenant_id, t.slug AS tenant_slug, t.name AS tenant_name,
      (b.sdm_config->'sun'->'journey_alerts'->>'enabled') = 'true' AS enabled, b.sdm_config->'sun'->'journey' IS NOT NULL AS has_journey
    FROM batches b JOIN tenants t ON t.id = b.tenant_id
    WHERE b.bid = ${bid} AND (${forced}::text IS NULL OR t.slug = ${forced}) LIMIT 2`;
  return rows.length === 1 ? rows[0] : null;
}

export async function GET(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, PERMISSION);
  if (auth) return auth;
  const batch = await findBatch(req, (await context.params).bid);
  if (!batch) return json({ ok: false, reason: "batch_not_found" }, 404, NO_STORE);
  const recipients = await journeyAlertRecipients(String(batch.tenant_id));
  return json({ ok: true, enabled: Boolean(batch.enabled), mailReady: journeyMailReady(), recipients: recipients.map(maskEmail) }, 200, NO_STORE);
}

// { enabled: boolean } prende o apaga los avisos. { test: true } manda una prueba solo a quien la pide.
export async function POST(req: Request, context: { params: Promise<{ bid: string }> }) {
  const auth = await checkAdminWithPermission(req, PERMISSION);
  if (auth) return auth;
  const { bid } = await context.params;
  const body = await req.json().catch(() => null) as { enabled?: unknown; test?: unknown } | null;
  const batch = await findBatch(req, bid);
  if (!batch) return json({ ok: false, reason: "batch_not_found" }, 404, NO_STORE);
  if (!batch.has_journey) return json({ ok: false, reason: "journey_not_found" }, 409, NO_STORE);
  const actor = getAdminActor(req);
  if (body?.test === true) {
    if (!journeyMailReady()) return json({ ok: false, reason: "mail_not_configured" }, 503, NO_STORE);
    if (!actor.email) return json({ ok: false, reason: "actor_email_missing" }, 409, NO_STORE);
    if (!(await claimJourneyAlert(String(batch.id), "test", 2, false))) return json({ ok: false, reason: "test_too_soon" }, 429, NO_STORE);
    const accepted = await sendJourneyMail([actor.email], journeyAlertEmail({ tenantName: String(batch.tenant_name), bid, panelUrl: journeyPanelUrl(String(batch.tenant_slug), bid), alert: null }));
    return accepted ? json({ ok: true, sentTo: maskEmail(actor.email) }, 200, NO_STORE) : json({ ok: false, reason: "mail_rejected" }, 502, NO_STORE);
  }
  if (typeof body?.enabled !== "boolean") return json({ ok: false, reason: "invalid_body" }, 400, NO_STORE);
  await sql`
    UPDATE batches SET sdm_config = jsonb_set(sdm_config, '{sun,journey_alerts}', COALESCE(sdm_config->'sun'->'journey_alerts', '{}'::jsonb) || jsonb_build_object('enabled', ${body.enabled}::boolean), true)
    WHERE id = ${batch.id}::uuid`;
  await logAuditEvent({ actorId: actor.id || null, tenantId: String(batch.tenant_id), action: "product_journey_alerts_updated", resourceType: "batch", resourceId: String(batch.id), beforeData: { enabled: Boolean(batch.enabled) }, afterData: { enabled: body.enabled } });
  return json({ ok: true, enabled: body.enabled }, 200, NO_STORE);
}
