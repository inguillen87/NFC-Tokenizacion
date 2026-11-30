export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { sql } from "../../../../lib/db";
import { PRODUCT_MEDIA_ID_PATTERN, sniffProductMediaType } from "../../../../lib/product-media";

const NOT_FOUND_HEADERS = { "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" };

/**
 * Sirve una imagen pública del producto. El id es aleatorio (uuid) y el contenido es inmutable,
 * así que se cachea por un año. El tipo se vuelve a verificar por los bytes antes de responder.
 */
export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!PRODUCT_MEDIA_ID_PATTERN.test(String(id || ""))) return new Response("Not found", { status: 404, headers: NOT_FOUND_HEADERS });

  const rows = await sql/*sql*/`
    SELECT encode(bytes, 'base64') AS b64, sha256
    FROM product_media_files
    WHERE id = ${id}::uuid
    LIMIT 1
  `.catch(() => []);
  const row = rows[0];
  if (!row?.b64) return new Response("Not found", { status: 404, headers: NOT_FOUND_HEADERS });

  const bytes = Buffer.from(String(row.b64).replace(/\s/g, ""), "base64");
  const contentType = sniffProductMediaType(bytes);
  if (!contentType) return new Response("Not found", { status: 404, headers: NOT_FOUND_HEADERS });

  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": contentType,
      "content-length": String(bytes.length),
      "cache-control": "public, max-age=31536000, immutable",
      etag: `"${row.sha256}"`,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "cross-origin-resource-policy": "cross-origin",
    },
  });
}
