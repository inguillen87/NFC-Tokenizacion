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

  const memberships = await sql/*sql*/`
    SELECT t.slug, t.name, COALESCE(lm.points_balance, m.points_balance) AS points_balance, COALESCE(lm.lifetime_points, m.lifetime_points) AS lifetime_points, m.joined_at
    FROM tenant_consumer_memberships m
    JOIN tenants t ON t.id = m.tenant_id
    LEFT JOIN loyalty_members lm ON lm.program_id = m.loyalty_program_id AND lm.consumer_id = m.consumer_id AND lm.tenant_id = m.tenant_id
    WHERE m.consumer_id = ${consumer.id}
    ORDER BY m.updated_at DESC
    LIMIT 20
  `;
  const products = await sql/*sql*/`
    SELECT product_name, brand_name, ownership_status, created_at
    FROM consumer_products
    WHERE consumer_id = ${consumer.id}
    ORDER BY updated_at DESC
    LIMIT 12
  `;

  return json({ ok: true, passport: { consumer, memberships, products } });
}
