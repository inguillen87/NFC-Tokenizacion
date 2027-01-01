/** Estados que la API entrega en inglés y el panel muestra en castellano. Lo desconocido se deja tal cual. */
const STATUS_ES: Record<string, string> = {
  active: "Activo",
  inactive: "Inactivo",
  pending: "Pendiente",
  draft: "Borrador",
  archived: "Archivado",
  paused: "Pausado",
  open: "Abierto",
  closed: "Cerrado",
  new: "Nuevo",
  expired: "Vencido",
  cancelled: "Cancelado",
  canceled: "Cancelado",
  revoked: "Revocado",
  redeemed: "Canjeado",
  blocked: "Bloqueado",
  retired: "Retirado",
  completed: "Completado",
  scheduled: "Programado",
  rejected: "Rechazado",
  approved: "Aprobado",
  unknown: "Sin dato",
};

export function statusLabelEs(value: unknown, fallback = "Estado no informado"): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return fallback;
  return STATUS_ES[raw.toLowerCase()] ?? raw;
}

/** Códigos que la API entrega en snake_case: si no hay traducción, se muestran legibles ("algo_nuevo" → "Algo nuevo"). */
function humanizeCode(raw: string): string {
  const words = raw.replace(/[_-]+/g, " ").trim().toLowerCase();
  return words ? words[0].toUpperCase() + words.slice(1) : raw;
}

const OFFER_VISIBILITY_ES: Record<string, string> = {
  tenant_members_only: "Solo miembros del club",
  verified_tappers: "Personas con tap verificado",
  nexid_network: "Red nexID",
  invited_segment: "Segmento invitado",
  global_network: "Toda la red",
};

const OFFER_TYPE_ES: Record<string, string> = {
  points_boost: "Puntos extra",
  request_to_buy: "Pedido de compra",
  cross_sell: "Venta cruzada",
  experience_booking: "Reserva de experiencia",
  vip_access: "Acceso VIP",
  assisted_checkout: "Compra asistida",
  discount: "Descuento",
  p2p_resale: "Reventa entre personas",
  resale: "Reventa",
};

/** A quién se le muestra una oferta del marketplace. */
export function offerVisibilityLabelEs(value: unknown): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return OFFER_VISIBILITY_ES.global_network;
  return OFFER_VISIBILITY_ES[raw.toLowerCase()] ?? humanizeCode(raw);
}

/** Qué tipo de oferta es. */
export function offerTypeLabelEs(value: unknown): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return OFFER_TYPE_ES.discount;
  return OFFER_TYPE_ES[raw.toLowerCase()] ?? humanizeCode(raw);
}

/** Para `DataTable`: cada estado conocido en minúsculas y mayúsculas, como puede llegar de la API. */
export const STATUS_MAP_ES: Record<string, string> = Object.fromEntries(
  Object.entries(STATUS_ES).flatMap(([code, label]) => [[code, label], [code.toUpperCase(), label]]),
);
