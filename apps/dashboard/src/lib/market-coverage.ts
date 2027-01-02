import { countryCode, normalizeTargetCountries } from "@product/core";
import type { DashboardIncident } from "./incident-workflow";
import { countryName, marketSummary } from "./markets";
import { caseDateTime, CLOSED_INCIDENTS, MARKET_CASE_MARK, type TagCase } from "./tag-cases";

export type MarketCountry = {
  country: string; units: number; touches: number; confirmed: number; cities: string[];
  firstAt: string | null; lastAt: string | null; lastEventId: string; eventIds: string[]; outside: boolean;
};
export type MarketCoverage = { bid: string; tenant: string; product: string; targets: string[]; countries: MarketCountry[]; units: number; outsideUnits: number; withoutCountry: number };
export type MarketCoverageSource = { available: boolean; batches: MarketCoverage[] };

const number = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : 0;
const strings = (value: unknown, max: number) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, max) : [];

/** Lee la respuesta del servidor sin suponer nada: lo que no se reconoce no se muestra. */
export function parseMarketCoverage(payload: unknown): MarketCoverageSource {
  const body = payload as { ok?: unknown; batches?: unknown } | null;
  if (!body || body.ok !== true || !Array.isArray(body.batches)) return { available: false, batches: [] };
  const batches = (body.batches as Record<string, unknown>[]).flatMap((row): MarketCoverage[] => {
    if (!row || typeof row.bid !== "string" || !row.bid) return [];
    const countries = (Array.isArray(row.countries) ? row.countries as Record<string, unknown>[] : []).flatMap((item): MarketCountry[] => {
      const country = countryCode(item?.country);
      if (!country || !number(item.touches)) return [];
      return [{
        country, units: number(item.units), touches: number(item.touches), confirmed: number(item.confirmed), cities: strings(item.cities, 3),
        firstAt: typeof item.firstAt === "string" ? item.firstAt : null, lastAt: typeof item.lastAt === "string" ? item.lastAt : null,
        lastEventId: typeof item.lastEventId === "string" ? item.lastEventId : "", eventIds: strings(item.eventIds, 50), outside: item.outside === true,
      }];
    });
    return [{ bid: row.bid, tenant: String(row.tenant ?? ""), product: String(row.product ?? ""), targets: normalizeTargetCountries(row.targets), countries, units: number(row.units), outsideUnits: number(row.outsideUnits), withoutCountry: number(row.withoutCountry) }];
  });
  return { available: true, batches };
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Un caso por lote que apareció donde no se vende. Una unidad suele ser un viaje; varias juntas merecen una llamada. */
export function buildMarketCases(batches: readonly MarketCoverage[], incidents: readonly DashboardIncident[] = []): TagCase[] {
  return batches.flatMap((batch): TagCase[] => {
    const outside = batch.countries.filter((item) => item.outside && item.lastEventId);
    if (!batch.targets.length || !outside.length) return [];
    const units = Math.max(1, batch.outsideUnits);
    const most = Math.max(...outside.map((item) => item.units));
    const confirmed = outside.reduce((total, item) => total + item.confirmed, 0);
    const last = outside.reduce((a, b) => Date.parse(b.lastAt ?? "") > Date.parse(a.lastAt ?? "") ? b : a);
    const ids = new Set(outside.flatMap((item) => item.eventIds));
    const incident = incidents.filter((item) => ids.has(String(item.eventId)) && item.title.includes(MARKET_CASE_MARK)).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0] ?? null;
    const closed = incident !== null && CLOSED_INCIDENTS.has(incident.status);
    const again = closed ? outside.filter((item) => Date.parse(item.lastAt ?? "") > Date.parse(incident.resolvedAt || incident.updatedAt)).length : 0;
    const tone = most >= 5 ? "bad" : units > 1 ? "warn" : "calm";
    return [{
      key: `market:${batch.tenant}:${batch.bid}`, uid: "", bid: batch.bid, tenant: batch.tenant, product: batch.product || "Producto sin nombre",
      kind: "market", tone, market: batch,
      headline: units === 1 ? `Una unidad apareció ${MARKET_CASE_MARK}` : `${units} unidades aparecieron ${MARKET_CASE_MARK}`,
      explain: units === 1 ? "Lo más común es un viaje o un regalo. Un desvío suele verse en varias unidades del mismo lote."
        : "Varias unidades del mismo lote en un lugar donde no se vende: puede ser una reventa por fuera de tu distribuidor.",
      why: [
        `Este lote se vende en ${marketSummary(batch.targets, 6)}.`,
        ...outside.slice(0, 3).map((item) => `${countryName(item.country)}: ${plural(item.units, "unidad", "unidades")}${item.cities.length ? ` (${item.cities.join(", ")})` : ""}${item.lastAt ? `, la última el ${caseDateTime(item.lastAt)}` : ""}.`),
        "Son toques físicos de la etiqueta. Un enlace reenviado a otro país no cuenta.",
        confirmed ? `${plural(confirmed, "toque se confirmó", "toques se confirmaron")} con la ubicación del teléfono.` : "",
      ].filter(Boolean),
      unknown: `${confirmed ? "" : "El país se estima por la red: una VPN o el roaming pueden mostrar otro. "}No sabemos quién la llevó ni por qué.`,
      next: units === 1 ? "Si no se repite, no hace falta hacer nada. Si el país es un destino nuevo, sumalo al mercado." : "Preguntale al distribuidor de este lote. Si el país es un destino nuevo, sumalo al mercado.",
      readings: [], riskCount: units, lastRiskId: last.lastEventId, lastRiskAt: last.lastAt ?? "",
      state: !incident ? "open" : !closed ? "following" : again ? "open" : "reviewed",
      incident: incident ? { id: incident.id, status: incident.status, version: incident.version, eventId: incident.eventId } : null,
      again,
    }];
  });
}
