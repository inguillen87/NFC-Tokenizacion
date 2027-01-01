export type PassportTab = "producto" | "origen" | "estado" | "servicios";

export const PASSPORT_TABS: readonly { id: PassportTab; label: string }[] = [
  { id: "producto", label: "Producto" },
  { id: "origen", label: "Origen" },
  { id: "estado", label: "Estado" },
  { id: "servicios", label: "Servicios" },
];

/**
 * Sección que hay que abrir para un enlace interno. `null` deja la vista como está:
 * el destino está fuera de las secciones (por ejemplo, el resultado de la lectura).
 */
export function passportTabForAnchor(id: string, panel: string | undefined, exists: boolean): PassportTab | null {
  if (panel) return PASSPORT_TABS.find((item) => item.id === panel)?.id ?? null;
  // Las herramientas del consumidor se montan a pedido, así que su ancla puede no existir todavía.
  return id && !exists ? "servicios" : null;
}
