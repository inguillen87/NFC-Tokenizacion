export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { checkAdmin, checkAdminPermission, getAdminActor, getAdminTenantScope } from "../../../../lib/auth";
import { sql } from "../../../../lib/db";
import { json } from "../../../../lib/http";
import { decodeProductMedia, productMediaKind, productMediaPublicUrl } from "../../../../lib/product-media";

function cleanText(value: unknown) {
  return String(value || "").trim();
}

/**
 * Sube una imagen del producto (foto, etiqueta, tag aplicado) y devuelve su dirección pública.
 * Pide "Editar producto" (batch.product.configure) o tokenization:write, igual que guardar la ficha.
 */
export async function POST(req: Request) {
  const auth = await checkAdmin(req);
  if (auth) return auth;
  const permission = checkAdminPermission(req, "batch.product.configure") && checkAdminPermission(req, "tokenization:write");
  if (permission) return permission;

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const { forcedTenantSlug } = getAdminTenantScope(req);
  const tenantSlug = forcedTenantSlug || cleanText(body.tenantSlug || body.tenant);
  if (!tenantSlug) return json({ ok: false, error: "tenant_required" }, 400);

  const decoded = decodeProductMedia(body.dataBase64 || body.data);
  if (!decoded.ok) return json({ ok: false, error: decoded.error }, decoded.error === "image_too_large" ? 413 : 400);
  const kind = productMediaKind(body.kind);

  const tableRows = await sql/*sql*/`SELECT to_regclass('public.product_media_files') IS NOT NULL AS ready`;
  if (!tableRows[0]?.ready) return json({ ok: false, error: "product_media_storage_unavailable" }, 503);

  const tenantRows = await sql/*sql*/`SELECT id FROM tenants WHERE slug = ${tenantSlug} LIMIT 1`;
  const tenantId = tenantRows[0]?.id;
  if (!tenantId) return json({ ok: false, error: "tenant_not_found" }, 404);

  const actor = getAdminActor(req);
  const rows = await sql/*sql*/`
    INSERT INTO product_media_files (tenant_id, content_type, byte_size, sha256, bytes, kind, created_by)
    VALUES (${tenantId}, ${decoded.contentType}, ${decoded.bytes.length}, ${decoded.sha256}, decode(${decoded.bytes.toString("hex")}, 'hex'), ${kind}, ${actor.email || actor.id || null})
    ON CONFLICT (tenant_id, sha256) DO UPDATE SET kind = COALESCE(product_media_files.kind, EXCLUDED.kind)
    RETURNING id, content_type, byte_size
  `;
  const row = rows[0];
  if (!row?.id) return json({ ok: false, error: "product_media_not_saved" }, 500);

  return json({
    ok: true,
    id: String(row.id),
    url: productMediaPublicUrl(String(row.id)),
    contentType: row.content_type,
    byteSize: Number(row.byte_size),
  });
}
