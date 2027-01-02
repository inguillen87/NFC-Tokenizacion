import { batchTargetCountries, countryCode, isOutsideTargetMarket } from "@product/core";

/**
 * Dónde se vende cada lote y dónde se toca de verdad.
 *
 * Sólo cuenta toques físicos con firma válida: cada uno gasta un número del chip. Un enlace reenviado a otro país no
 * mueve el producto, así que no entra. Es la diferencia con los sistemas que miran cualquier escaneo.
 */
export type MarketCountry = {
  country: string;
  units: number;
  touches: number;
  /** Toques en los que la persona compartió la ubicación del teléfono; el resto se estima por la red. */
  confirmed: number;
  cities: string[];
  firstAt: string | null;
  lastAt: string | null;
  lastEventId: string;
  eventIds: string[];
  outside: boolean;
};
export type MarketCoverage = {
  bid: string;
  tenant: string;
  product: string;
  targets: string[];
  countries: MarketCountry[];
  /** Unidades distintas: una misma botella tocada en dos países cuenta una vez. */
  units: number;
  outsideUnits: number;
  /** Toques válidos sin país informado: se muestran, no se suponen. */
  withoutCountry: number;
};

const count = (value: unknown) => { const number = Number(value); return Number.isSafeInteger(number) && number > 0 ? number : 0; };
const instant = (value: unknown) => { const date = new Date(String(value ?? "")); return Number.isNaN(date.getTime()) ? null : date.toISOString(); };
const textList = (value: unknown, max: number) => Array.isArray(value) ? value.map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, max) : [];

export function projectMarketCoverage(row: Record<string, unknown>): MarketCoverage {
  const targets = batchTargetCountries({ target_countries: row.target_countries, target_country: row.target_country });
  const countries: MarketCountry[] = [];
  let withoutCountry = 0;
  // Las etiquetas sólo se usan para contar sin repetir: no salen en la respuesta.
  const seen = { all: new Set<string>(), outside: new Set<string>() };
  const extra = { all: 0, outside: 0 };
  for (const item of Array.isArray(row.countries) ? row.countries as Record<string, unknown>[] : []) {
    const country = countryCode(item.country);
    if (!country) { withoutCountry += count(item.touches); continue; }
    const outside = isOutsideTargetMarket(country, targets);
    const uids = textList(item.uids, 500);
    const overflow = Math.max(0, count(item.units) - uids.length);
    for (const uid of uids) { seen.all.add(uid); if (outside) seen.outside.add(uid); }
    extra.all += overflow; if (outside) extra.outside += overflow;
    const eventIds = textList(item.event_ids, 50).filter((id) => /^\d+$/.test(id));
    countries.push({
      country, units: count(item.units), touches: count(item.touches), confirmed: count(item.confirmed), cities: textList(item.cities, 3),
      firstAt: instant(item.first_at), lastAt: instant(item.last_at), lastEventId: eventIds[0] ?? "", eventIds,
      outside,
    });
  }
  countries.sort((a, b) => Number(a.outside) - Number(b.outside) || b.units - a.units || b.touches - a.touches || a.country.localeCompare(b.country));
  return { bid: String(row.bid ?? ""), tenant: String(row.tenant_slug ?? ""), product: String(row.product_name ?? "").trim(), targets, countries, units: seen.all.size + extra.all, outsideUnits: seen.outside.size + extra.outside, withoutCountry };
}
