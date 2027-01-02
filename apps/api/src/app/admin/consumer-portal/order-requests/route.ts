export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { cleanBrandReply, MAX_ORDERS_PER_CHANGE, orderStatus, storedOrderStatuses } from "@product/core";
import { logAuditEvent } from "../../../../lib/audit-logger";
import { checkAdminPermission, checkAdminWithPermission, getAdminActor, getAdminTenantScope } from "../../../../lib/auth";
import { json } from "../../../../lib/http";
import { sql } from "../../../../lib/db";
import { ensureConsumerPortalSchema } from "../../../../lib/commercial-runtime-schema";

function cleanTenant(value: string | null) {
  return String(value || "").trim().toLowerCase();
}

function isMissingRelation(error: unknown) {
  const code = String((error as { code?: unknown })?.code || "");
  const message = error instanceof Error ? error.message : String(error || "");
  return code === "42P01" || /relation .* does not exist|does not exist/i.test(message);
}

async function listOrderRequests(tenant: string) {
  if (tenant) {
    return sql/*sql*/`
      SELECT o.*, t.slug AS tenant_slug, t.name AS tenant_name, c.email, c.phone, c.display_name, p.title AS product_title, p.image_url AS product_image_url
      FROM tenants t
      JOIN marketplace_order_requests o ON o.tenant_id = t.id
      JOIN consumers c ON c.id = o.consumer_id
      LEFT JOIN marketplace_products p ON p.id = o.marketplace_product_id
      WHERE t.slug = ${tenant}
      ORDER BY o.created_at DESC
      LIMIT 500
    `;
  }

  return sql/*sql*/`
    SELECT o.*, t.slug AS tenant_slug, t.name AS tenant_name, c.email, c.phone, c.display_name, p.title AS product_title, p.image_url AS product_image_url
    FROM tenants t
    JOIN marketplace_order_requests o ON o.tenant_id = t.id
    JOIN consumers c ON c.id = o.consumer_id
    LEFT JOIN marketplace_products p ON p.id = o.marketplace_product_id
    ORDER BY o.created_at DESC
    LIMIT 500
  `;
}

export async function GET(req: Request) {
  const auth = await checkAdminWithPermission(req, "consumers.read_pii");
  if (auth) return auth;
  const scope = getAdminTenantScope(req);
  const tenant = scope.forcedTenantSlug || cleanTenant(new URL(req.url).searchParams.get("tenant"));

  await ensureConsumerPortalSchema();
  try {
    const rows = await listOrderRequests(tenant);
    return json({ ok: true, tenant: tenant || "all", items: rows });
  } catch (error) {
    if (!isMissingRelation(error)) throw error;
    await ensureConsumerPortalSchema();
    const rows = await listOrderRequests(tenant);
    return json({ ok: true, tenant: tenant || "all", items: rows, recoveredSchema: true });
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Responde uno o varios pedidos juntos (un carrito son varias filas). Cada fila cambia sólo si sigue en el estado que la
 * persona estaba viendo: si otra persona del equipo la movió antes, se informa y no se pisa.
 * Un pedido que retiró quien lo hizo no se reabre desde el panel.
 * No envía mensajes, no cobra, no reserva stock y no otorga puntos.
 */
export async function PATCH(req: Request) {
  const auth = await checkAdminWithPermission(req, "marketplace:write");
  if (auth) return auth;
  const personal = checkAdminPermission(req, "consumers.read_pii");
  if (personal) return personal;
  const body = await req.json().catch(() => null) as { ids?: unknown; status?: unknown; expected?: unknown; reply?: unknown } | null;
  const ids = Array.isArray(body?.ids) ? [...new Set(body.ids.map((id) => String(id).toLowerCase()))] : [];
  const status = orderStatus(body?.status);
  const expected = orderStatus(body?.expected);
  if (!ids.length || ids.some((id) => !UUID_RE.test(id))) return json({ ok: false, reason: "order_ids_invalid" }, 400);
  if (ids.length > MAX_ORDERS_PER_CHANGE) return json({ ok: false, reason: "order_ids_limit", max: MAX_ORDERS_PER_CHANGE }, 422);
  if (!status || !expected || status === expected) return json({ ok: false, reason: "order_status_invalid" }, 400);

  const scope = getAdminTenantScope(req);
  const tenant = scope.forcedTenantSlug || "";
  const now = new Date().toISOString();
  // Sin «reply» se conserva lo que ya se le había dicho; con «reply» vacío se borra. Volver a «nuevo» lo borra siempre:
  // deshacer tiene que deshacer todo.
  const reply = cleanBrandReply(body?.reply);
  const touchesReply = status === "requested" || body?.reply !== undefined;
  const change = JSON.stringify({
    ...(touchesReply ? { brand_reply: reply && status !== "requested" ? { text: reply, at: now } : null } : {}),
    cancelled_by: status === "cancelled" ? "brand" : null,
  });
  await ensureConsumerPortalSchema();
  let updated: Array<Record<string, unknown>>;
  try {
    updated = await sql/*sql*/`
      UPDATE marketplace_order_requests o
      SET status = ${status},
          updated_at = ${now}::timestamptz,
          source_context_json = COALESCE(o.source_context_json, '{}'::jsonb) || ${change}::jsonb
            || jsonb_build_object('status_at', COALESCE(NULLIF(o.source_context_json->'status_at', 'null'::jsonb), '{}'::jsonb) || jsonb_build_object(${status}::text, ${now}::text))
      FROM tenants t
      WHERE t.id = o.tenant_id
        AND o.id = ANY(${ids}::uuid[])
        AND (${tenant} = '' OR t.slug = ${tenant})
        AND LOWER(o.status) = ANY(${storedOrderStatuses(expected)}::text[])
        AND o.source_context_json->>'cancelled_by' IS DISTINCT FROM 'customer'
      RETURNING o.id, o.status, o.updated_at, o.source_context_json, o.tenant_id
    ` as Array<Record<string, unknown>>;
  } catch (error) {
    // Un índice impide dos pedidos abiertos del mismo producto: reabrir este chocaría con uno más nuevo.
    if (String((error as { code?: unknown })?.code || "") === "23505") return json({ ok: false, reason: "order_open_duplicate" }, 409);
    throw error;
  }
  if (!updated.length) return json({ ok: false, reason: "order_changed" }, 409);

  const actor = getAdminActor(req).id || null;
  await Promise.all(updated.map((row) => logAuditEvent({
    actorId: actor,
    tenantId: String(row.tenant_id),
    action: "order_request_status_updated",
    resourceType: "marketplace_order_request",
    resourceId: String(row.id),
    beforeData: { status: expected },
    afterData: { status, replied: Boolean(reply) },
  })));
  const changed = new Set(updated.map((row) => String(row.id)));
  return json({
    ok: true,
    status,
    updated: updated.map((row) => ({ id: row.id, status: row.status, updated_at: row.updated_at, source_context_json: row.source_context_json })),
    skipped: ids.filter((id) => !changed.has(id)),
  }, 200, { "cache-control": "no-store" });
}
