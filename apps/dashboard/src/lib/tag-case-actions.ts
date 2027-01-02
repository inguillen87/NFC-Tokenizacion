import type { DashboardIncident, DashboardIncidentStatus } from "./incident-workflow";
import type { TagCase } from "./tag-cases";

type Linked = NonNullable<TagCase["incident"]>;

const FAILURES: Readonly<Record<string, string>> = {
  incident_event_already_open_conflict: "Otra persona del equipo ya abrió este caso. Actualizá la pantalla para ver cómo sigue.",
  stale_version: "Otra persona del equipo cambió este caso. Actualizá la pantalla para ver cómo sigue.",
  incident_actor_identity_invalid: "No pudimos confirmar quién sos. Volvé a entrar y repetí la acción.",
};

export function caseActionFailure(status: number, reason: unknown) {
  const code = String(reason ?? "");
  if (FAILURES[code]) return FAILURES[code];
  if (status === 401 || status === 403) return "Tu cuenta puede ver los casos, pero no cerrarlos. Pedile ese permiso a quien administra la empresa.";
  if (status === 429) return "Hubo demasiados cambios seguidos. Esperá un momento y repetilo.";
  return "No se pudo guardar. El caso quedó como estaba.";
}

async function send(path: string, body: unknown, headers: Record<string, string> = {}): Promise<Linked> {
  let response: Response;
  try {
    response = await fetch(path, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Sin conexión: el caso quedó como estaba.");
  }
  const payload = await response.json().catch(() => null) as { ok?: boolean; reason?: string; incident?: DashboardIncident } | null;
  if (!response.ok || payload?.ok !== true || !payload.incident) throw new Error(caseActionFailure(response.status, payload?.reason));
  const { id, status, version, eventId } = payload.incident;
  return { id, status, version, eventId: String(eventId) };
}

const isOpen = (incident: Linked | null) => incident !== null && incident.status !== "resolved" && incident.status !== "dismissed";

function move(item: TagCase, incident: Linked, status: DashboardIncidentStatus, reason: string) {
  return send(`/api/admin/incidents/${encodeURIComponent(incident.id)}`, { tenantSlug: item.tenant, expectedVersion: incident.version, status, reason }, { "idempotency-key": crypto.randomUUID() });
}

function open(item: TagCase, reason: string) {
  return send("/api/admin/incidents", {
    tenantSlug: item.tenant, eventId: item.lastRiskId, severity: item.tone === "bad" ? "high" : item.tone === "warn" ? "medium" : "low",
    title: `${item.headline} · ${item.product}`.slice(0, 160), summary: [item.explain, ...item.why].join(" ").slice(0, 4000), reason,
  });
}

/** El registro llegó a abrirse y falló el paso siguiente: se informa así, con el registro, para que el próximo intento siga desde ahí. */
export class CaseLeftOpen extends Error {
  constructor(readonly incident: Linked, cause: unknown) {
    super("El caso quedó abierto, pero falta el último paso. Probá de nuevo.", { cause });
  }
}

async function openThenMove(item: TagCase, status: DashboardIncidentStatus, reason: string) {
  const incident = await open(item, reason);
  return move(item, incident, status, reason).catch((cause) => { throw new CaseLeftOpen(incident, cause); });
}

/** Deja asentado quién lo revisó y por qué; el ticket que se crea queda cerrado en el mismo paso. */
export async function reviewTagCase(item: TagCase, reason: string) {
  return isOpen(item.incident) ? move(item, item.incident!, "dismissed", reason) : openThenMove(item, "dismissed", reason);
}

/** Abre el caso para trabajarlo: aparece también en la cola de soporte. */
export async function followTagCase(item: TagCase, reason: string) {
  if (!isOpen(item.incident)) return openThenMove(item, "investigating", reason);
  return item.incident!.status === "investigating" ? item.incident! : move(item, item.incident!, "investigating", reason);
}

/** Vuelve atrás una revisión. */
export function reopenTagCase(item: TagCase) {
  if (!item.incident) throw new Error("Este caso no tiene una revisión para deshacer.");
  return move(item, item.incident, "investigating", "Se reabrió desde el tablero de casos.");
}
