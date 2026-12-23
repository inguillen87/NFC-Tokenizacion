export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getConsumerFromRequest } from "../../../lib/consumer-auth";
import { json } from "../../../lib/http";
import { sql } from "../../../lib/db";
import { ensureConsumerPortalSchema } from "../../../lib/commercial-runtime-schema";
export async function GET(req: Request) {
  await ensureConsumerPortalSchema();
  const consumer = await getConsumerFromRequest(req);
  if (!consumer) return json({ ok: false, error: "unauthorized" }, 401);
  const rows = await sql/*sql*/`
    SELECT t.id AS tenant_id, t.slug, t.name, m.status, COALESCE(lm.points_balance, m.points_balance) AS points_balance, COALESCE(lm.lifetime_points, m.lifetime_points) AS lifetime_points, m.joined_at,
      COALESCE((SELECT jsonb_object_agg(scope, granted) FROM consumer_tenant_consents c WHERE c.tenant_id = t.id AND c.consumer_id = ${consumer.id}), '{}'::jsonb) AS consents
    FROM tenant_consumer_memberships m
    JOIN tenants t ON t.id = m.tenant_id
    LEFT JOIN loyalty_members lm ON lm.program_id = m.loyalty_program_id AND lm.consumer_id = m.consumer_id AND lm.tenant_id = m.tenant_id
    WHERE m.consumer_id = ${consumer.id}
    ORDER BY m.updated_at DESC
  `;
  return json({ ok: true, items: rows });
}
