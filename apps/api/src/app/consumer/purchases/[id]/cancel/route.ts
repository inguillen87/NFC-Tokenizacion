export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { storedOrderStatuses } from "@product/core";
import { getConsumerFromRequest } from "../../../../../lib/consumer-auth";
import { enforceCriticalRateLimit } from "../../../../../lib/critical-rate-limit";
import { json } from "../../../../../lib/http";
import { sql } from "../../../../../lib/db";
import { ensureConsumerPortalSchema } from "../../../../../lib/commercial-runtime-schema";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** «Ya no lo necesito»: la persona retira su propio pedido mientras siga abierto. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const consumer = await getConsumerFromRequest(req);
  if (!consumer) return json({ ok: false, error: "unauthorized" }, 401);
  const limited = await enforceCriticalRateLimit(req, { rateClass: "public_write", tenantId: "consumer", subjectId: `consumer:${consumer.id}:order-cancel` });
  if (limited) return limited;
  const { id } = await params;
  if (!UUID_RE.test(id)) return json({ ok: false, error: "order_not_found" }, 404);
  await ensureConsumerPortalSchema();
  const now = new Date().toISOString();
  const open = [...storedOrderStatuses("requested"), ...storedOrderStatuses("contacted")];
  const rows = await sql/*sql*/`
    UPDATE marketplace_order_requests
    SET status = 'cancelled',
        updated_at = ${now}::timestamptz,
        source_context_json = COALESCE(source_context_json, '{}'::jsonb) || jsonb_build_object(
          'cancelled_by', 'customer',
          'status_at', COALESCE(NULLIF(source_context_json->'status_at', 'null'::jsonb), '{}'::jsonb) || jsonb_build_object('cancelled', ${now}::text))
    WHERE id = ${id}::uuid AND consumer_id = ${consumer.id} AND LOWER(status) = ANY(${open}::text[])
    RETURNING id
  `;
  if (!rows[0]) return json({ ok: false, error: "order_not_open" }, 409);
  return json({ ok: true, id, status: "cancelled", cancelled_by: "customer", at: now }, 200, { "cache-control": "no-store" });
}
