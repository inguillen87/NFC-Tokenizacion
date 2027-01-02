export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { orderStatus, orderTrail, readBenefitAsk } from "@product/core";
import { getConsumerFromRequest } from "../../../lib/consumer-auth";
import { json } from "../../../lib/http";
import { sql } from "../../../lib/db";
import { ensureConsumerPortalSchema } from "../../../lib/commercial-runtime-schema";

/** Pedidos de la persona con la sesión abierta, con lo que respondió cada marca. Nunca devuelve datos internos del pedido. */
export async function GET(req: Request) {
  await ensureConsumerPortalSchema();
  const consumer = await getConsumerFromRequest(req);
  if (!consumer) return json({ ok: false, error: 'unauthorized' }, 401);
  const rows = await sql/*sql*/`
    SELECT o.id, o.status, o.quantity, o.created_at, o.updated_at, o.source_context_json, o.marketplace_product_id,
      COALESCE(p.title, o.source_context_json #>> '{reward,title}') AS product_title, p.image_url AS product_image_url, t.slug AS tenant_slug,
      COALESCE(NULLIF(b.display_name, ''), t.name) AS brand_name
    FROM marketplace_order_requests o
    LEFT JOIN marketplace_products p ON p.id = o.marketplace_product_id
    JOIN tenants t ON t.id = o.tenant_id
    LEFT JOIN marketplace_brand_profiles b ON b.tenant_id = o.tenant_id
    WHERE o.consumer_id = ${consumer.id}
    ORDER BY o.created_at DESC
    LIMIT 200
  `;
  const items = rows.map(({ source_context_json: context, ...row }: Record<string, unknown>) => {
    const trail = orderTrail(context);
    const ask = readBenefitAsk(context);
    return { ...row, reward: ask ? { id: ask.id, points: ask.points, spent_at: ask.spentAt } : null, status: orderStatus(row.status) ?? row.status, reply: trail.reply, replied_at: trail.repliedAt, status_at: trail.at, cancelled_by: trail.cancelledBy };
  });
  return json({ ok: true, items }, 200, { "cache-control": "no-store" });
}
