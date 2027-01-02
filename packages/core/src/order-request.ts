/**
 * Pedidos del catálogo: una persona le pide un producto a una marca y la marca responde.
 * No es una compra ni reserva stock: el estado dice en qué quedó la conversación, nada más.
 */
export const ORDER_STATUSES = ["requested", "contacted", "completed", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const MAX_BRAND_REPLY = 280;
export const MAX_ORDERS_PER_CHANGE = 100;

/** Nombres que quedaron guardados con el tiempo y quieren decir lo mismo. */
const STORED: Record<OrderStatus, readonly string[]> = {
  requested: ["requested", "new", "pending", "open"],
  contacted: ["contacted", "qualified"],
  completed: ["completed"],
  cancelled: ["cancelled"],
};

export function orderStatus(value: unknown): OrderStatus | null {
  const text = String(value ?? "").trim().toLowerCase();
  return ORDER_STATUSES.find((status) => STORED[status].includes(text)) ?? null;
}
export const storedOrderStatuses = (status: OrderStatus): string[] => [...STORED[status]];

/** Lo que la marca le deja dicho a la persona: texto plano, corto y en un renglón. */
export function cleanBrandReply(value: unknown): string | null {
  const text = String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.slice(0, MAX_BRAND_REPLY) : null;
}

export type OrderTrail = { reply: string | null; repliedAt: string | null; at: Partial<Record<OrderStatus, string>>; cancelledBy: "brand" | "customer" | null };
const instant = (value: unknown) => { const date = new Date(String(value ?? "")); return value && !Number.isNaN(date.getTime()) ? date.toISOString() : null; };

/** Recorrido guardado junto al pedido. Un dato que no está queda sin informar: no se reconstruye. */
export function orderTrail(context: unknown): OrderTrail {
  const source = context && typeof context === "object" && !Array.isArray(context) ? context as Record<string, unknown> : {};
  const reply = source.brand_reply && typeof source.brand_reply === "object" ? source.brand_reply as Record<string, unknown> : {};
  const stamps = source.status_at && typeof source.status_at === "object" ? source.status_at as Record<string, unknown> : {};
  const at: OrderTrail["at"] = {};
  for (const status of ORDER_STATUSES) { const moment = instant(stamps[status]); if (moment) at[status] = moment; }
  return { reply: cleanBrandReply(reply.text), repliedAt: instant(reply.at), at, cancelledBy: source.cancelled_by === "brand" || source.cancelled_by === "customer" ? source.cancelled_by : null };
}
