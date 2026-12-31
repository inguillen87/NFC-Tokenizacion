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
  unknown: "Sin dato",
};

export function statusLabelEs(value: unknown, fallback = "Estado no informado"): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return fallback;
  return STATUS_ES[raw.toLowerCase()] ?? raw;
}
