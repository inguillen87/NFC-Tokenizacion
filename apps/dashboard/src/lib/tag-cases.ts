import { classifyEventRiskBucket, isEventSecurityRisk } from "@product/core";
import type { DashboardIncident } from "./incident-workflow";
import type { MarketCoverage } from "./market-coverage";

/**
 * Casos: junta las lecturas de una misma etiqueta y dice qué pudo pasar, con la evidencia a la vista.
 *
 * La clave es el número de toque que el chip escribe en cada lectura y que nunca repite. Si varias lecturas traen el
 * mismo número, nadie volvió a tocar la etiqueta: se volvió a abrir el mismo enlace. Es una explicación probable, no
 * una sentencia: cada caso dice también qué no sabemos.
 */
export type CaseReading = {
  id: string;
  at: string;
  counter: number | null;
  /** touch: toque real · repeat: enlace ya usado · rejected: firma o etiqueta rechazada · seal: señal del sello · other */
  kind: "touch" | "repeat" | "rejected" | "seal" | "other";
  risk: boolean;
  device: string;
  place: string;
};
export type CaseKind = "same-link" | "spreading-link" | "bad-signature" | "inactive" | "seal" | "market" | "other";
export type CaseState = "open" | "following" | "reviewed";
export type TagCase = {
  key: string;
  uid: string;
  bid: string;
  tenant: string;
  product: string;
  kind: CaseKind;
  tone: "calm" | "warn" | "bad";
  headline: string;
  explain: string;
  why: string[];
  unknown: string;
  next: string;
  readings: CaseReading[];
  riskCount: number;
  lastRiskId: string;
  lastRiskAt: string;
  state: CaseState;
  incident: Pick<DashboardIncident, "id" | "status" | "version" | "eventId"> | null;
  /** Lecturas de alerta posteriores a la última revisión. */
  again: number;
  /** Sólo en los casos de mercado: son de un lote entero, no de una etiqueta. */
  market?: MarketCoverage;
};
/** Va en el título del registro: distingue un caso de mercado de uno de etiqueta que comparten la misma lectura. */
export const MARKET_CASE_MARK = "fuera de su mercado";
export type CaseEventRow = {
  id: number | string;
  tenantSlug?: string | null;
  bid?: string | null;
  uidHex?: string | null;
  productName?: string | null;
  result?: string | null;
  verdict?: string | null;
  reason?: string | null;
  readCounter?: number | null;
  createdAt: string;
  location?: { city?: string | null; country?: string | null } | null;
  device?: { os?: string | null; browser?: string | null; deviceType?: string | null } | null;
};

const known = (value?: string | null) => { const text = String(value ?? "").trim(); return text && !/^(unknown|no informad|sin zona|n\/a|-)/i.test(text) ? text : ""; };
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const list = (items: string[]) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;
const DEVICE_TYPE: Readonly<Record<string, string>> = { mobile: "celular", tablet: "tableta", desktop: "computadora" };

export function caseDevice(device: CaseEventRow["device"]) {
  const os = known(device?.os);
  const type = DEVICE_TYPE[String(device?.deviceType ?? "").toLowerCase()] ?? "";
  // «Desktop» sin sistema ni navegador es lo que queda cuando el equipo no se identifica: no se cuenta como uno más.
  if (!os && !known(device?.browser)) return "";
  return [os || known(device?.browser), type && `(${type})`].filter(Boolean).join(" ");
}

function readingKind(row: CaseEventRow): CaseReading["kind"] {
  const bucket = classifyEventRiskBucket({ verdict: row.verdict, result: row.result, reason: row.reason });
  return bucket === "valid" ? "touch" : bucket === "duplicate_replay" ? "repeat" : bucket === "tamper" ? "seal" : bucket === "invalid" || bucket === "revoked" ? "rejected" : "other";
}

export function caseDateTime(at: string) {
  const date = new Date(at);
  return Number.isNaN(date.getTime()) ? "sin fecha" : date.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }).replace(", ", " a las ");
}

const PLACE_LIMIT = "La ciudad se estima por la red y puede fallar. Tampoco sabemos quién abrió el enlace.";
const TEXT: Record<Exclude<CaseKind, "market">, Pick<TagCase, "headline" | "explain" | "next" | "unknown">> = {
  "same-link": {
    headline: "Se volvió a abrir un enlace ya usado",
    explain: "Lo más probable: alguien recargó la página o guardó el enlace. Nadie volvió a tocar la etiqueta.",
    next: "No hace falta bloquear nada: el chip sigue sirviendo. Si fuiste vos o tu equipo, marcalo como revisado.",
    unknown: PLACE_LIMIT,
  },
  "spreading-link": {
    headline: "Un mismo enlace circula por varios equipos",
    explain: "Puede ser un enlace reenviado a muchas personas. También se vería así una etiqueta falsa grabada con esta dirección.",
    next: "Pedile una foto del envase a quien lo reportó y tocá la etiqueta original: si genera un número nuevo, el original está sano.",
    unknown: PLACE_LIMIT,
  },
  "bad-signature": {
    headline: "Se rechazó una dirección que no pasa el control",
    explain: "La firma no coincide con la de tus chips, o la etiqueta está dada de baja. También pasa si el enlace se cortó al copiarlo.",
    next: "Una sola vez suele ser un enlace cortado. Si se repite, pedí ver el envase antes de sacar conclusiones.",
    unknown: "No podemos ver el envase: una firma rechazada no dice por sí sola que el producto sea falso.",
  },
  inactive: {
    headline: "Tocaron una etiqueta que no está activa",
    explain: "La etiqueta existe pero todavía no se habilitó, o no figura en el lote.",
    next: "Si ya está en la calle, activala. Si no debería estar, separá esa unidad.",
    unknown: PLACE_LIMIT,
  },
  seal: {
    headline: "La etiqueta avisa que el sello se abrió",
    explain: "Es lo esperable después de la venta. Antes de la venta, no.",
    next: "Fijate si esta unidad ya se vendió. Si no, separala y revisá el envase.",
    unknown: "El chip informa el estado del sello, no quién lo abrió ni cuándo.",
  },
  other: {
    headline: "Hay una señal para mirar",
    explain: "La lectura no entra en los casos conocidos.",
    next: "Abrí la etiqueta y revisá su historial.",
    unknown: PLACE_LIMIT,
  },
};

function explainCase(readings: CaseReading[], rows: CaseEventRow[]): Pick<TagCase, "tone" | "why"> & { kind: Exclude<CaseKind, "market"> } {
  const risks = readings.filter((reading) => reading.risk);
  const rejected = risks.filter((reading) => reading.kind === "rejected");
  const repeats = risks.filter((reading) => reading.kind === "repeat");
  const seal = risks.filter((reading) => reading.kind === "seal");
  const devices = (items: CaseReading[]) => [...new Set(items.map((item) => item.device).filter(Boolean))];
  const places = (items: CaseReading[]) => [...new Set(items.map((item) => item.place).filter(Boolean))];
  const lastTouch = readings.filter((reading) => reading.kind === "touch").at(-1);

  if (rejected.length) {
    const where = places(rejected);
    return {
      kind: "bad-signature", tone: rejected.length >= 3 ? "bad" : "warn",
      why: [
        `${plural(rejected.length, "lectura rechazada", "lecturas rechazadas")} por el control del servidor.`,
        devices(rejected).length ? `Desde ${list(devices(rejected))}.` : "El equipo no se identificó.",
        where.length ? `Zona estimada: ${list(where)}.` : "",
      ].filter(Boolean),
    };
  }
  if (repeats.length) {
    const counters = [...new Set(repeats.map((item) => item.counter).filter((value): value is number => value !== null))].sort((a, b) => a - b);
    const origin = counters.length === 1 ? readings.find((reading) => reading.kind === "touch" && reading.counter === counters[0]) : undefined;
    const equipment = devices(repeats);
    const where = places(repeats);
    // Con equipos identificados alcanza con tres; si no se identifican, pesan la cantidad de zonas o un volumen alto.
    const spreading = equipment.length >= 3 || where.length >= 3 || repeats.length >= 20;
    const later = lastTouch && Date.parse(lastTouch.at) > Date.parse(repeats.at(-1)!.at);
    return {
      kind: spreading ? "spreading-link" : "same-link", tone: spreading ? "warn" : "calm",
      why: [
        counters.length === 1 ? `${repeats.length === 1 ? "La lectura repetida trae" : `Las ${repeats.length} lecturas repetidas traen`} el toque n.º ${counters[0]}. El chip nunca repite un número, así que es el mismo enlace.`
          : counters.length ? `Son ${repeats.length} lecturas con toques que ya se habían usado: n.º ${list(counters.map(String))}.`
            : `${plural(repeats.length, "lectura", "lecturas")} con un enlace que ya se había usado.`,
        origin ? `El toque original fue el ${caseDateTime(origin.at)}${origin.device ? `, desde ${origin.device}` : ""}.` : "El toque original es anterior a este período.",
        equipment.length ? `Se volvió a abrir desde ${list(equipment)}.` : "El equipo no se identificó.",
        later ? `Después la etiqueta se tocó con normalidad (toque n.º ${lastTouch.counter ?? "sin dato"}).` : "",
      ].filter(Boolean),
    };
  }
  if (seal.length) return { kind: "seal", tone: "warn", why: [`${plural(seal.length, "lectura informa", "lecturas informan")} el sello abierto o dañado.`, `La última fue el ${caseDateTime(seal.at(-1)!.at)}.`] };
  const inactive = rows.some((row) => /NOT_ACTIVE|NOT_REGISTERED/i.test(`${row.result} ${row.verdict}`));
  return { kind: inactive ? "inactive" : "other", tone: "warn", why: [`${plural(risks.length, "lectura", "lecturas")} con esta señal.`] };
}

export const CLOSED_INCIDENTS: ReadonlySet<string> = new Set(["resolved", "dismissed"]);
const TONE_ORDER = { bad: 0, warn: 1, calm: 2 } as const;
const STATE_ORDER = { open: 0, following: 1, reviewed: 2 } as const;

export function buildTagCases(rows: readonly CaseEventRow[], incidents: readonly DashboardIncident[] = []): TagCase[] {
  const groups = new Map<string, CaseEventRow[]>();
  for (const row of rows) {
    const uid = String(row.uidHex ?? "").trim().toUpperCase();
    if (!uid || Number.isNaN(Date.parse(row.createdAt))) continue;
    const key = `${row.tenantSlug ?? ""}:${uid}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const cases: TagCase[] = [];
  for (const [key, group] of groups) {
    const ordered = [...group].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || Number(a.id) - Number(b.id));
    const readings = ordered.map((row): CaseReading => ({
      id: String(row.id), at: new Date(row.createdAt).toISOString(), kind: readingKind(row),
      // El chip cuenta desde 1: un cero es «la lectura no trajo número».
      counter: Number.isSafeInteger(row.readCounter) && Number(row.readCounter) > 0 ? Number(row.readCounter) : null,
      risk: isEventSecurityRisk({ verdict: row.verdict, result: row.result, reason: row.reason }),
      device: caseDevice(row.device), place: [known(row.location?.city), known(row.location?.country)].filter(Boolean).join(", "),
    }));
    const risks = readings.filter((reading) => reading.risk);
    if (!risks.length) continue;
    const last = risks.at(-1)!;
    const ids = new Set(readings.map((reading) => reading.id));
    const incident = incidents.filter((item) => ids.has(String(item.eventId)) && !String(item.title ?? "").includes(MARKET_CASE_MARK)).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0] ?? null;
    const reviewedAt = incident && CLOSED_INCIDENTS.has(incident.status) ? Date.parse(incident.resolvedAt || incident.updatedAt) : Number.NaN;
    const again = Number.isNaN(reviewedAt) ? 0 : risks.filter((reading) => Date.parse(reading.at) > reviewedAt).length;
    const result = explainCase(readings, ordered);
    const newest = ordered.at(-1)!;
    cases.push({
      key, uid: String(newest.uidHex).toUpperCase(), bid: String(newest.bid ?? ""), tenant: String(newest.tenantSlug ?? ""),
      product: ordered.map((row) => known(row.productName)).filter(Boolean).at(-1) || "Producto sin nombre",
      ...TEXT[result.kind], ...result,
      readings, riskCount: risks.length, lastRiskId: last.id, lastRiskAt: last.at,
      state: !incident ? "open" : !CLOSED_INCIDENTS.has(incident.status) ? "following" : again ? "open" : "reviewed",
      incident: incident ? { id: incident.id, status: incident.status, version: incident.version, eventId: incident.eventId } : null,
      again,
    });
  }
  return sortTagCases(cases);
}

export function sortTagCases(cases: readonly TagCase[]) {
  return [...cases].sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || TONE_ORDER[a.tone] - TONE_ORDER[b.tone] || Date.parse(b.lastRiskAt) - Date.parse(a.lastRiskAt));
}

/** La respuesta en una frase. */
export function tagCasesSummary(cases: readonly TagCase[], limitReached = false) {
  const open = cases.filter((item) => item.state === "open");
  const markets = open.filter((item) => item.market).length;
  const readings = open.reduce((total, item) => total + (item.market ? 0 : item.riskCount), 0);
  const sample = limitReached ? " Miramos las lecturas más recientes; puede haber más." : "";
  if (!open.length) return { tone: "good" as const, title: "Nada para revisar", text: `${cases.length ? "Los casos de este período ya están revisados o en seguimiento." : "Ninguna etiqueta tuvo señales de alerta y ningún lote apareció donde no se vende."}${sample}` };
  const calm = open.every((item) => item.tone === "calm");
  const grouped = markets === open.length ? (markets === 1 ? `Un lote se tocó en un país donde no se vende.` : `${markets} lotes se tocaron en países donde no se venden.`)
    : markets ? `${plural(open.length - markets, "etiqueta con señales raras", "etiquetas con señales raras")} y ${plural(markets, "lote fuera", "lotes fuera")} de su mercado.`
    : readings === 1 ? "Es una sola lectura." : `Son ${readings} lecturas, ${open.length === 1 ? "todas de la misma unidad" : `agrupadas en ${open.length} casos`}.`;
  return {
    tone: calm ? "calm" as const : "warn" as const,
    title: `${markets ? plural(open.length, "caso", "casos") : plural(open.length, "etiqueta", "etiquetas")} para revisar`,
    text: `${grouped}${calm && markets < open.length ? " Ninguna etiqueta parece una copia." : ""}${sample}`,
  };
}

/** Resumen listo para pegar en un mensaje. No incluye la dirección de la lectura. */
export function tagCaseReport(item: TagCase) {
  return [`${item.headline} · ${item.product}`, item.market ? `Lote ${item.bid}` : `Etiqueta ${item.uid} · lote ${item.bid}`, item.explain, ...item.why.map((line) => `- ${line}`), `Qué hacer: ${item.next}`, `Qué no sabemos: ${item.unknown}`].join("\n");
}

/** Motivos de un toque para cerrar un caso, según lo que pasó. */
export const REVIEW_REASONS: Readonly<Record<CaseKind, readonly string[]>> = {
  "same-link": ["Fuimos nosotros", "Fue el cliente", "Ya lo resolvimos"],
  "spreading-link": ["Era un enlace reenviado", "Revisamos el envase", "Ya lo resolvimos"],
  "bad-signature": ["Era un enlace cortado", "Revisamos el envase", "Ya lo resolvimos"],
  inactive: ["Ya la activamos", "La separamos", "Ya lo resolvimos"],
  seal: ["Ya estaba vendida", "La separamos", "Revisamos el envase"],
  market: ["Fue un viaje o regalo", "Lo hablamos con el distribuidor", "Ya lo resolvimos"],
  other: ["La revisamos", "Ya lo resolvimos"],
};
