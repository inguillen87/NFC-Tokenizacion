export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { checkAdmin, checkAdminPermission, getAdminActor, getAdminTenantScope } from "../../../../lib/auth";
import { json } from "../../../../lib/http";
import { sql } from "../../../../lib/db";
import { logAuditEvent } from "../../../../lib/audit-logger";
import { redeemUnitPrize, UnitPrizeError } from "../../../../lib/unit-prizes";

// Canje en el mostrador o en el evento: el operador escanea o tipea el código del cupón.
export async function POST(req: Request) {
  const auth = await checkAdmin(req, ["super_admin", "tenant_admin", "tenant_operator"]);
  if (auth) return auth;
  const permission = checkAdminPermission(req, "rewards:validate");
  if (permission) return permission;
  const body = await req.json().catch(() => null);
  const { forcedTenantSlug } = getAdminTenantScope(req);
  const actor = getAdminActor(req);
  try {
    const result = await redeemUnitPrize(sql as never, { tenantSlug: forcedTenantSlug || null, code: String(body?.code || ""), actor: actor.id || "operator" });
    await logAuditEvent({ actorId: actor.id || null, tenantId: null, action: "unit_prize_redeemed", resourceType: "unit_prize_claim", resourceId: String(result.redeemed.redemption_code), beforeData: null, afterData: { prize: result.redeemed.prize_title } });
    return json({ ok: true, prize: { title: result.redeemed.prize_title, kind: result.redeemed.prize_kind, pointsValue: result.redeemed.points_value }, redeemedAt: result.redeemed.redeemed_at }, 200, { "cache-control": "no-store" });
  } catch (error) {
    if (error instanceof UnitPrizeError) return json({ ok: false, error: error.reason }, error.status, { "cache-control": "no-store" });
    throw error;
  }
}
