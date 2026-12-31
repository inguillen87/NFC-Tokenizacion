/**
 * Prepara la edición de la configuración de un lote con control de concurrencia optimista.
 *
 * `previousJson` es la foto exacta de lo que había en la base y se usa en el WHERE del UPDATE.
 * `next` es una copia PROFUNDA para modificar. Con una copia superficial, `next.sun` y el original
 * comparten el mismo objeto: al completar `sun.product`, `sun.origin` o `sun.telemetry` se alteraba
 * también el original, la comparación con la base nunca coincidía y el guardado respondía 409
 * ("product_configuration_changed") para siempre en los lotes con `sun` parcial.
 */
export function snapshotBatchConfigForUpdate(stored: unknown): { previousJson: string | null; next: Record<string, any> } {
  const previousJson = stored === null || stored === undefined ? null : JSON.stringify(stored);
  const isObject = Boolean(stored) && typeof stored === "object" && !Array.isArray(stored);
  const next = isObject ? (JSON.parse(previousJson as string) as Record<string, any>) : {};
  return { previousJson, next };
}
