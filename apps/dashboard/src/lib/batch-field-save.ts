import type { BatchWorkRow } from "./batch-workbench";
import { productConfigSaveFailureMessage } from "./product-config-errors";

export type EditableBatchField = "name" | "sku";

/** Guarda un solo dato del producto de un lote. Rechaza con el motivo en palabras de la persona. */
export async function saveBatchField(row: Pick<BatchWorkRow, "bid">, field: EditableBatchField, value: string) {
  let response: Response;
  try {
    response = await fetch(`/api/admin/batches/${encodeURIComponent(row.bid)}/product-config`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(field === "name" ? { product_name: value } : { sku: value || null }),
    });
  } catch {
    throw new Error("Sin conexión: el cambio no se guardó.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.ok !== true) throw new Error(productConfigSaveFailureMessage(response.status, result?.reason));
}
