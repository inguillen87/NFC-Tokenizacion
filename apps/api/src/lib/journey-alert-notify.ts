import { sql } from "./db";
import { journeyAlertEmail, newJourneyAlert, sendJourneyMail } from "./journey-alert";
import type { ProductJourney } from "./product-journey";

export const journeyPanelUrl = (tenantSlug: string, bid: string) => `https://app.nexid.lat/batches/${encodeURIComponent(bid)}/journey?tenant=${encodeURIComponent(tenantSlug)}`;

/** Solo administradores activos de la propia empresa: no se aceptan direcciones libres. */
export async function journeyAlertRecipients(tenantId: string): Promise<string[]> {
  const rows = await sql`
    SELECT DISTINCT lower(u.email) AS email FROM users u JOIN memberships m ON m.user_id = u.id
    WHERE m.tenant_id = ${tenantId}::uuid AND m.role::text = 'tenant_admin' AND u.admin_status::text = 'active'
    ORDER BY 1 LIMIT 5`;
  return rows.map((r) => String(r.email || "")).filter((e) => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(e) && !/\.(local|localhost|test|invalid|example)$/.test(e));
}

/** Reserva atómica del envío: devuelve true solo si las alertas están activas y pasó el tiempo mínimo para esa clave. */
export async function claimJourneyAlert(batchId: string, key: string, minutes: number, requireEnabled = true): Promise<boolean> {
  const rows = await sql`
    UPDATE batches SET sdm_config = jsonb_set(sdm_config, '{sun,journey_alerts}',
      COALESCE(sdm_config->'sun'->'journey_alerts', '{}'::jsonb) || jsonb_build_object('last',
        COALESCE(sdm_config->'sun'->'journey_alerts'->'last', '{}'::jsonb) || jsonb_build_object(${key}::text, floor(extract(epoch FROM now()))::bigint)), true)
    WHERE id = ${batchId}::uuid
      AND (${!requireEnabled}::boolean OR (sdm_config->'sun'->'journey_alerts'->>'enabled') = 'true')
      AND COALESCE((sdm_config->'sun'->'journey_alerts'->'last'->>${key}::text)::bigint, 0) <= extract(epoch FROM now()) - ${minutes * 60}::int
    RETURNING id`;
  return rows.length === 1;
}

/** Nunca lanza: un problema de correo no puede hacer fallar la ingesta de lecturas ya guardadas. */
export async function notifyJourneyAlert(input: { batchId: string; tenantId: string; tenantSlug: string; tenantName: string; bid: string; before: unknown; after: ProductJourney; stage: string; metric: string }) {
  try {
    const alert = newJourneyAlert(input.before, input.after, input.stage, input.metric);
    if (!alert || !(await claimJourneyAlert(input.batchId, `${input.stage}:${input.metric}`, 60))) return;
    const recipients = await journeyAlertRecipients(input.tenantId);
    const accepted = await sendJourneyMail(recipients, journeyAlertEmail({ tenantName: input.tenantName, bid: input.bid, panelUrl: journeyPanelUrl(input.tenantSlug, input.bid), alert }));
    console.log("[journey_alert]", JSON.stringify({ batchId: input.batchId, stage: input.stage, metric: input.metric, recipients: recipients.length, accepted }));
  } catch (error) {
    console.error("[journey_alert_failed]", error instanceof Error ? error.name : "unknown");
  }
}
