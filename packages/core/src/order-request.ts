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

/**
 * Beneficios que el sistema no puede habilitar solo: hace falta que alguien de la marca compruebe algo (la edad, una condición).
 * En vez de un cartel sin salida, la persona se lo pide a la marca y el pedido entra al mismo escritorio.
 */
export const BENEFIT_NEEDS = ["age_verification_required", "brand_conditions_review"] as const;
export type BenefitNeed = (typeof BENEFIT_NEEDS)[number];
export type BenefitAsk = { id: string; points: number; needs: BenefitNeed[]; spentAt: string | null };
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Sólo si lo único que falta lo resuelve una persona de la marca. Faltar puntos o cupos no se arregla pidiéndolo. */
export function askableNeeds(reasons: unknown): BenefitNeed[] | null {
  if (!Array.isArray(reasons) || !reasons.length) return null;
  const needs = BENEFIT_NEEDS.filter((need) => reasons.includes(need));
  return reasons.every((reason) => (BENEFIT_NEEDS as readonly unknown[]).includes(reason)) ? needs : null;
}

/** Datos del beneficio guardados junto al pedido. Si no están completos no es un pedido de beneficio. */
export function readBenefitAsk(context: unknown): BenefitAsk | null {
  const reward = context && typeof context === "object" && !Array.isArray(context) ? (context as Record<string, unknown>).reward : null;
  if (!reward || typeof reward !== "object" || Array.isArray(reward)) return null;
  const { id, points_cost: points, needs, spent_at: spentAt } = reward as Record<string, unknown>;
  if (typeof id !== "string" || !UUID.test(id) || typeof points !== "number" || !Number.isSafeInteger(points) || points < 0) return null;
  return { id: id.toLowerCase(), points, needs: BENEFIT_NEEDS.filter((need) => Array.isArray(needs) && needs.includes(need)), spentAt: instant(spentAt) };
}
