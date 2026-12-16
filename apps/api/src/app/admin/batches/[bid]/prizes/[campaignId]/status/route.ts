export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { checkAdmin, checkAdminPermission, getAdminActor } from "../../../../../../../lib/auth";
import { json } from "../../../../../../../lib/http";
import { sql } from "../../../../../../../lib/db";
import { logAuditEvent } from "../../../../../../../lib/audit-logger";
import { campaignView, findScopedBatch } from "../../../../../../../lib/unit-prizes-admin";

const NEXT: Record<string, string[]> = { draft: ["active", "ended"], active: ["paused", "ended"], paused: ["active", "ended"], ended: [] };

// Activar, pausar o cerrar. Al cerrar, el secreto del sorteo queda visible para auditar contra el compromiso publicado.
export async function POST(req: Request, context: { params: Promise<{ bid: string; campaignId: string }> }) {
  const auth = await checkAdmin(req, ["super_admin", "tenant_admin", "tenant_operator"]);
  if (auth) return auth;
  const permission = checkAdminPermission(req, "rewards:write");
  if (permission) return permission;
  const { bid, campaignId } = await context.params;
  const body = await req.json().catch(() => null);
  const status = String(body?.status || "");
  const batch = await findScopedBatch(req, bid, typeof body?.tenant === "string" ? body.tenant : null);
  if (!batch) return json({ ok: false, error: "batch_not_found" }, 404);
  const [current] = await sql`SELECT * FROM unit_prize_campaigns WHERE id = ${campaignId} AND batch_id = ${batch.id} LIMIT 1`;
  if (!current) return json({ ok: false, error: "campaign_not_found" }, 404);
  if (!(NEXT[current.status] || []).includes(status)) return json({ ok: false, error: "status_transition_invalid" }, 409);
  if (status === "active") {
    const [other] = await sql`SELECT id FROM unit_prize_campaigns WHERE batch_id = ${batch.id} AND status = 'active' AND id <> ${campaignId} LIMIT 1`;
    if (other) return json({ ok: false, error: "another_campaign_active" }, 409);
  }
  const [row] = await sql`
    UPDATE unit_prize_campaigns SET status = ${status}, updated_at = now(), ends_at = CASE WHEN ${status} = 'ended' THEN COALESCE(ends_at, now()) ELSE ends_at END
    WHERE id = ${campaignId} AND status = ${current.status} RETURNING *`;
  if (!row) return json({ ok: false, error: "campaign_changed_retry" }, 409);
  const actor = getAdminActor(req);
  await logAuditEvent({ actorId: actor.id || null, tenantId: String(batch.tenant_id), action: `unit_prize_campaign_${status}`, resourceType: "unit_prize_campaign", resourceId: String(row.id), beforeData: { status: current.status }, afterData: { status } });
  return json({ ok: true, campaign: campaignView(row) }, 200, { "cache-control": "no-store" });
}
