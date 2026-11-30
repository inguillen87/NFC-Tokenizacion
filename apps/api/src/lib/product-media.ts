import { createHash } from "node:crypto";

export const PRODUCT_MEDIA_MAX_BYTES = 3 * 1024 * 1024;
export const PRODUCT_MEDIA_KINDS = ["product", "label", "tag", "gallery"] as const;
export type ProductMediaKind = (typeof PRODUCT_MEDIA_KINDS)[number];
export type ProductMediaContentType = "image/jpeg" | "image/png" | "image/webp";

/**
 * Detecta el tipo por los bytes, no por el nombre ni por lo que declare el cliente.
 * SVG y cualquier otro formato quedan fuera: una imagen pública nunca debe poder ejecutar código.
 */
export function sniffProductMediaType(bytes: Uint8Array): ProductMediaContentType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8
    && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "image/png";
  if (
    bytes.length >= 12
    && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "image/webp";
  return null;
}

export type DecodedProductMedia =
  | { ok: true; bytes: Buffer; contentType: ProductMediaContentType; sha256: string }
  | { ok: false; error: "image_required" | "image_too_large" | "unsupported_image_type" };

export function decodeProductMedia(input: unknown): DecodedProductMedia {
  const raw = String(input || "").trim().replace(/^data:[^,]*,/, "");
  if (!raw || !/^[A-Za-z0-9+/=\s]+$/.test(raw)) return { ok: false, error: "image_required" };
  // Corte antes de decodificar: 4 caracteres base64 = 3 bytes.
  if (Math.floor((raw.replace(/\s/g, "").length * 3) / 4) > PRODUCT_MEDIA_MAX_BYTES + 3) return { ok: false, error: "image_too_large" };
  const bytes = Buffer.from(raw, "base64");
  if (!bytes.length) return { ok: false, error: "image_required" };
  if (bytes.length > PRODUCT_MEDIA_MAX_BYTES) return { ok: false, error: "image_too_large" };
  const contentType = sniffProductMediaType(bytes);
  if (!contentType) return { ok: false, error: "unsupported_image_type" };
  return { ok: true, bytes, contentType, sha256: createHash("sha256").update(bytes).digest("hex") };
}

export function productMediaKind(value: unknown): ProductMediaKind | null {
  const kind = String(value || "").trim().toLowerCase();
  return (PRODUCT_MEDIA_KINDS as readonly string[]).includes(kind) ? (kind as ProductMediaKind) : null;
}

export function productMediaPublicUrl(id: string) {
  const base = String(process.env.NEXT_PUBLIC_API_URL || process.env.API_BASE_URL || "https://api.nexid.lat").replace(/\/+$/, "");
  return `${base}/public/product-media/${id}`;
}

export const PRODUCT_MEDIA_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
