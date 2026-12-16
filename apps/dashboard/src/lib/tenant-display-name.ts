// Nombre legible de una empresa a partir de su identificador (slug).
// Un solo lugar para que ninguna pantalla muestre "demobodega" en vez de "Bodega Balmec".

const KNOWN_TENANT_NAMES: Record<string, string> = {
  demobodega: "Bodega Balmec",
  bodegabalmec: "Bodega Balmec",
  "bodega-balmec": "Bodega Balmec",
};

export function humanizeTenantSlug(slug: string) {
  return slug
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/(^|\s)(\p{L})/gu, (_match, space: string, letter: string) => `${space}${letter.toUpperCase()}`);
}

/**
 * Devuelve el nombre para mostrar de una empresa.
 * - Sin identificador (o "all") → `fallback`.
 * - Identificador conocido → su nombre comercial.
 * - Otro → el identificador humanizado ("mi-bodega" → "Mi Bodega").
 */
export function tenantDisplayName(slug?: string | null, fallback = "Todas las empresas") {
  const raw = String(slug ?? "").trim();
  const normalized = raw.toLowerCase();
  if (!normalized || normalized === "all") return fallback;
  return KNOWN_TENANT_NAMES[normalized] ?? humanizeTenantSlug(raw);
}

/** Solo reemplaza identificadores conocidos; un nombre ya escrito por una persona queda igual. */
export function knownTenantName(value?: string | null) {
  const raw = String(value ?? "");
  return KNOWN_TENANT_NAMES[raw.trim().toLowerCase()] ?? raw;
}
