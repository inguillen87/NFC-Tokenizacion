import { countryName } from "./monthly-report";

/** Un cambio que vale la pena mirar, con lo que se puede hacer al respecto. */
export type PeriodChange = { id: "quiet" | "surge" | "country" | "people" | "top"; tone: "good" | "calm" | "warn"; title: string; text: string; now: number; before: number | null; action: { key: "map" | "offers" | "batch" | "people"; label: string; bid?: string } };
export type PeriodChanges = { tone: "good" | "calm" | "warn"; title: string; text: string; now: number; before: number; changes: PeriodChange[] };
type Pair = { now: number; before: number };

/** Con pocos toques, duplicarse no quiere decir nada: por debajo de esto no se habla de crecimiento ni de caída. */
const ENOUGH = 5;
const GROWTH = 1.5;
const int = (value: unknown) => { const number = Number(value); return Number.isSafeInteger(number) && number >= 0 ? number : null; };
const record = (value: unknown) => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const pair = (value: unknown): Pair | null => { const row = record(value); const now = int(row?.now), before = int(row?.before); return now === null || before === null ? null : { now, before }; };
const list = (value: unknown) => (Array.isArray(value) ? value : []).flatMap((raw) => { const row = record(raw); const both = pair(raw); return row && both ? [{ row, ...both }] : []; });
const text = (value: unknown) => String(value ?? "").trim();
const touches = (count: number) => count === 1 ? "1 toque" : `${count.toLocaleString("es-AR")} toques`;
const LAST: Record<number, [string, string]> = { 1: ["en las últimas 24 horas", "las 24 horas anteriores"], 7: ["en los últimos 7 días", "los 7 días anteriores"], 30: ["en los últimos 30 días", "los 30 días anteriores"] };

export function readPeriodChanges(payload: unknown): PeriodChanges | null {
  const body = record(payload);
  const total = pair(body?.touches), units = pair(body?.units);
  const period = LAST[Number(body?.days)];
  if (body?.ok !== true || !total || !units || !period) return null;
  const [inPeriod, previous] = period;
  const changes: PeriodChange[] = [];

  const products = list(body.products).map(({ row, now, before }) => ({ bid: text(row.bid), name: text(row.name) || `Lote ${text(row.bid)}`, now, before }));
  const quiet = products.filter((item) => item.now === 0 && item.before >= ENOUGH).sort((a, b) => b.before - a.before)[0];
  if (quiet) changes.push({ id: "quiet", tone: "warn", title: `«${quiet.name}» dejó de tocarse`, text: `Tuvo ${touches(quiet.before)} en ${previous} y ninguno ahora.`, now: 0, before: quiet.before, action: { key: "batch", label: "Ver el lote", bid: quiet.bid } });

  const countries = list(body.countries).map(({ row, now, before }) => ({ code: text(row.country), ever: int(row.ever), now, before })).filter((item) => /^[A-Z]{2}$/.test(item.code));
  const places = list(body.places).map(({ row, now, before }) => ({ code: text(row.country), city: text(row.city), now, before })).filter((item) => item.city && /^[A-Z]{2}$/.test(item.code));
  // «Por primera vez» sólo si no hubo ningún toque antes en el año consultado, y nunca si recién empieza a haber datos.
  const started = total.before > 0 || countries.some((item) => (item.ever ?? 0) > 0);
  const first = started ? countries.find((item) => item.now > 0 && item.ever === 0) : undefined;
  if (first) {
    const where = places.filter((place) => place.code === first.code && place.now).map((place) => place.city).slice(0, 2).join(" y ");
    changes.push({ id: "country", tone: "good", title: `Primera vez en ${countryName(first.code)}`, text: `${touches(first.now)}${where ? ` en ${where}` : ""}. No había ninguno en el último año.`, now: first.now, before: 0, action: { key: "map", label: "Ver en el mapa" } });
  }

  const surge = places.filter((place) => place.code !== first?.code && place.now >= ENOUGH && place.now >= place.before * GROWTH && place.before > 0).sort((a, b) => (b.now - b.before) - (a.now - a.before))[0];
  if (surge) changes.push({ id: "surge", tone: "good", title: `${surge.city} creció`, text: `${touches(surge.now)}; antes fueron ${surge.before}. Puede ser un buen lugar para una oferta.`, now: surge.now, before: surge.before, action: { key: "offers", label: "Preparar una oferta" } });

  const people = pair(body.members);
  if (people && people.now > 0) changes.push({ id: "people", tone: "good", title: people.now === 1 ? "1 persona nueva se sumó" : `${people.now.toLocaleString("es-AR")} personas nuevas se sumaron`, text: people.before ? `En ${previous} ${people.before === 1 ? "se sumó 1" : `se sumaron ${people.before}`}.` : `En ${previous} no se había sumado nadie.`, now: people.now, before: people.before, action: { key: "people", label: "Ver personas" } });

  // Con un solo producto, ser el más tocado no dice nada.
  const active = products.filter((item) => item.now > 0).sort((a, b) => b.now - a.now);
  const top = active.length > 1 ? active[0] : undefined;
  if (top && top.now > 1) changes.push({ id: "top", tone: "calm", title: `Lo más tocado: ${top.name}`, text: `${touches(top.now)}, el ${Math.round((top.now / Math.max(total.now, 1)) * 100)} % del total${top.before ? `; antes ${top.before}` : ""}.`, now: top.now, before: top.before, action: { key: "batch", label: "Ver el lote", bid: top.bid } });

  const difference = total.now - total.before;
  const fell = total.before >= ENOUGH * 2 && total.now <= total.before * .6;
  const unitsText = units.now === 1 ? "Todos en un mismo producto." : units.now ? `En ${units.now.toLocaleString("es-AR")} unidades distintas.` : "";
  const compare = difference === 0 ? `Lo mismo que en ${previous}.` : total.before === 0 ? `En ${previous} no hubo ninguno.` : `${Math.abs(difference).toLocaleString("es-AR")} ${difference > 0 ? "más" : "menos"} que en ${previous}.`;
  return {
    tone: fell ? "warn" : difference > 0 ? "good" : "calm",
    title: total.now ? `${touches(total.now)} ${total.now === 1 ? "válido" : "válidos"} ${inPeriod}` : `Sin toques válidos ${inPeriod}`,
    text: total.now ? `${compare} ${unitsText}`.trim() : total.before ? `En ${previous} hubo ${touches(total.before)}.` : "Probá con un período más largo.",
    now: total.now, before: total.before, changes: changes.slice(0, 4),
  };
}
