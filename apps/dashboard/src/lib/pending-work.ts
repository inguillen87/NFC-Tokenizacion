import type { DashboardDestinationKey } from "./dashboard-destination-policy";
import type { DashboardIncident } from "./incident-workflow";
import { buildMarketCases, parseMarketCoverage } from "./market-coverage";
import { buildTagCases, type CaseEventRow } from "./tag-cases";

export type PendingKey = "orders" | "cases" | "tickets" | "leads" | "reviews" | "certificates";
export type PendingItem = { key: PendingKey; status: "ready" | "unavailable"; total: number | null; oldest: string | null };
export const PENDING_WORK_EVENT = "nexid:pending-work";
/** Una pantalla acaba de resolver algo: se vuelve a contar. */
export const PENDING_CHANGED_EVENT = "nexid:pending-changed";

type Copy = { destination: DashboardDestinationKey; name: string; one: string; many: string; action: string; hash?: string };
/** El orden es el de atención cuando todo es igual de viejo: primero una persona que espera, después lo interno. */
export const PENDING_COPY: Readonly<Record<PendingKey, Copy>> = {
  orders: { destination: "orderRequests", name: "Pedidos", one: "1 persona espera respuesta por su pedido", many: "{n} personas esperan respuesta por su pedido", action: "Responder" },
  tickets: { destination: "leadsTickets", name: "Consultas", one: "1 consulta de soporte sin resolver", many: "{n} consultas de soporte sin resolver", action: "Atender" },
  cases: { destination: "riskAnalytics", name: "Etiquetas", one: "1 etiqueta o lote con algo raro para revisar", many: "{n} etiquetas o lotes con algo raro para revisar", action: "Revisar" },
  leads: { destination: "leadsTickets", name: "Interesados", one: "1 interesado nuevo en las últimas dos semanas", many: "{n} interesados nuevos en las últimas dos semanas", action: "Ver" },
  reviews: { destination: "experiences", name: "Opiniones", one: "1 opinión espera tu revisión", many: "{n} opiniones esperan tu revisión", action: "Revisar" },
  certificates: { destination: "tokenization", name: "Certificados", one: "1 certificado sin terminar", many: "{n} certificados sin terminar", action: "Ver" },
};
const ORDER = Object.keys(PENDING_COPY) as PendingKey[];
const DAY = 86_400_000;

export const pendingLabel = (item: PendingItem) => item.total === 1 ? PENDING_COPY[item.key].one : PENDING_COPY[item.key].many.replace("{n}", (item.total ?? 0).toLocaleString("es-AR"));
export const pendingDays = (item: Pick<PendingItem, "oldest">, now: number) => item.oldest ? Math.max(0, Math.floor((now - Date.parse(item.oldest)) / DAY)) : 0;
/** Lo que lleva más de dos días esperando se marca; lo nuevo no alarma. */
export const isLate = (item: Pick<PendingItem, "oldest">, now: number) => pendingDays(item, now) >= 2;

export function parsePendingWork(value: unknown): PendingItem[] | null {
  const body = value as { ok?: unknown; items?: unknown } | null;
  if (body?.ok !== true || !Array.isArray(body.items)) return null;
  return body.items.flatMap((raw): PendingItem[] => {
    const row = raw as Record<string, unknown> | null;
    const key = ORDER.find((name) => name === row?.key);
    if (!row || !key) return [];
    const total = Number(row.total);
    if (row.status !== "ready" || !Number.isSafeInteger(total) || total < 0) return [{ key, status: "unavailable", total: null, oldest: null }];
    return [{ key, status: "ready", total, oldest: typeof row.oldest === "string" && !Number.isNaN(Date.parse(row.oldest)) ? row.oldest : null }];
  });
}

/** Los casos salen de la misma regla que la pantalla de riesgos: lo que acá se cuenta es lo que allá se ve. */
export function countOpenCases(events: unknown, incidents: unknown, coverage: unknown): PendingItem {
  const rows = (events as { rows?: unknown } | null)?.rows;
  if (!Array.isArray(rows)) return { key: "cases", status: "unavailable", total: null, oldest: null };
  const linked = (incidents as { incidents?: unknown } | null)?.incidents;
  const known = Array.isArray(linked) ? linked as DashboardIncident[] : [];
  const open = [...buildTagCases(rows as CaseEventRow[], known), ...buildMarketCases(parseMarketCoverage(coverage).batches, known)].filter((item) => item.state === "open");
  const oldest = open.map((item) => item.lastRiskAt).filter((at) => !Number.isNaN(Date.parse(at))).sort()[0] ?? null;
  return { key: "cases", status: "ready", total: open.length, oldest: oldest ? new Date(oldest).toISOString() : null };
}

export function pendingView(items: readonly PendingItem[]) {
  const sorted = [...items].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  return {
    todo: sorted.filter((item) => item.status === "ready" && item.total),
    clear: sorted.filter((item) => item.status === "ready" && !item.total),
    failed: sorted.filter((item) => item.status === "unavailable"),
  };
}

export function pendingSummary(items: readonly PendingItem[]): { tone: "good" | "warn" | "calm"; title: string; text: string } {
  const { todo, failed } = pendingView(items);
  if (todo.length) return { tone: "calm", title: todo.length === 1 ? "Hay una cosa para resolver" : `Hay ${todo.length} cosas para resolver`, text: "Tocá una para ir directo." };
  if (failed.length) return { tone: "warn", title: "No pudimos revisar todo", text: "Lo que sí respondió está al día." };
  return { tone: "good", title: "Está todo al día", text: "Cuando algo necesite una respuesta tuya, aparece acá." };
}

type Snapshot = { items: PendingItem[] | null; loading: boolean; at: number };
const EMPTY: Snapshot = { items: null, loading: false, at: 0 };
let snapshot = EMPTY;
let scope = "";
const listeners = new Set<() => void>();
const publish = (next: Snapshot) => { snapshot = next; for (const listener of listeners) listener(); };
export const subscribePending = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const pendingSnapshot = () => snapshot;
export const pendingServerSnapshot = () => EMPTY;

const read = async (path: string) => {
  try {
    const response = await fetch(`/api/admin/${path}`, { cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(15_000) });
    if (!response.ok || response.headers.get("x-nexid-data-mode") === "demo") return null;
    return await response.json() as unknown;
  } catch { return null; }
};

export type PendingAccess = { key: string; cases: boolean; incidents: boolean; others: readonly PendingKey[] };
/** Una sola carga a la vez; lo ya leído sigue a la vista mientras se actualiza. Cambiar de cuenta empieza de cero. */
export async function loadPendingWork(access: PendingAccess, maxAge = 0) {
  if (scope !== access.key) { scope = access.key; publish(EMPTY); }
  if (snapshot.loading || (snapshot.items && Date.now() - snapshot.at < maxAge)) return;
  publish({ ...snapshot, loading: true });
  const [counts, cases] = await Promise.all([
    access.others.length ? read("pending-work").then((body) => parsePendingWork(body) ?? access.others.map((key): PendingItem => ({ key, status: "unavailable", total: null, oldest: null }))) : [],
    access.cases ? Promise.all([read("events?range=30d&limit=250&source=real"), access.incidents ? read("incidents?limit=100") : null, read("market-coverage?days=90")]).then(([events, incidents, coverage]) => [countOpenCases(events, incidents, coverage)]) : [],
  ]);
  if (scope !== access.key) return;
  publish({ items: [...counts, ...cases], loading: false, at: Date.now() });
}
