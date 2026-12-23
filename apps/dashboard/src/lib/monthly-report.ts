// Lectura del informe mensual para mostrarlo en palabras simples. Puro, para poder probarlo.
export type MonthTotals = { taps: number; units: number; valid: number; duplicates: number; tamper: number };
export type MonthlyReport = {
  generatedAt: string; month: string; complete: boolean; tenant: { slug: string; name: string }; current: MonthTotals; previous: MonthTotals;
  daily: Array<{ d: string; taps: number }>; countries: Array<{ code: string; taps: number }>; products: Array<{ bid: string; name: string | null; taps: number }>;
  prizes: { won: number; redeemed: number };
  sensors: { readings: number; monitored: number; excursionCount: number; excursions: Array<{ bid: string; stage: string; metric: string; unit: string; peak: number; side: "above" | "below"; start: string; min: number; max: number }> };
};
export function parseMonthlyReport(raw: unknown): MonthlyReport | null {
  const r = raw as (MonthlyReport & { ok?: unknown; schemaVersion?: unknown }) | null;
  return r && r.ok === true && r.schemaVersion === "nexid.monthly-report.v1" && r.current && r.previous && r.sensors && Array.isArray(r.daily) && Array.isArray(r.countries) && Array.isArray(r.products) ? r : null;
}
export function monthName(month: string) {
  const text = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
export function countryName(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return "Sin país registrado";
  try { return new Intl.DisplayNames(["es"], { type: "region" }).of(code) || code; } catch { return code; }
}
/** Cambio contra el mes anterior. Sin base no hay porcentaje, y con números chicos se dice la diferencia y no un % engañoso. */
export function change(current: number, previous: number): string {
  if (!previous) return current ? "Sin lecturas el mes anterior" : "Igual que el mes anterior";
  const diff = current - previous;
  if (!diff) return "Igual que el mes anterior";
  if (previous < 20) return `${Math.abs(diff)} ${diff > 0 ? "más" : "menos"} que el mes anterior`;
  return `${diff > 0 ? "+" : "−"}${Math.round((Math.abs(diff) / previous) * 100)}% contra el mes anterior`;
}
const n = (v: number) => v.toLocaleString("es-AR");
const s = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
/** Qué pasó en el mes, en frases que se puedan leer en voz alta. Solo afirma lo que está en los datos. */
export function monthHeadlines(r: MonthlyReport): string[] {
  const c = r.current, out: string[] = [];
  if (!c.taps) out.push("No hubo lecturas de clientes en este período.");
  else {
    const known = r.countries.filter((x) => /^[A-Z]{2}$/.test(x.code));
    out.push(`Se ${c.units === 1 ? "tocó" : "tocaron"} ${s(c.units, "producto", "productos")} en ${s(c.taps, "lectura", "lecturas")}${known.length ? `, desde ${s(known.length, "país", "países")}` : ""}.`);
    const best = r.daily.reduce((b, x) => (x.taps > b.taps ? x : b), r.daily[0]);
    if (c.taps >= 5) out.push(`El día con más actividad fue el ${Number(best.d.slice(8))}, con ${s(best.taps, "lectura", "lecturas")}.`);
  }
  if (c.duplicates || c.tamper) out.push(`${[c.duplicates ? s(c.duplicates, "lectura repetida", "lecturas repetidas") : "", c.tamper ? s(c.tamper, "alerta de precinto", "alertas de precinto") : ""].filter(Boolean).join(" y ")} para revisar. Son señales, no fraudes confirmados.`);
  if (r.prizes.won || r.prizes.redeemed) out.push(`Se ${r.prizes.won === 1 ? "entregó" : "entregaron"} ${s(r.prizes.won, "premio", "premios")} y se ${r.prizes.redeemed === 1 ? "canjeó" : "canjearon"} ${n(r.prizes.redeemed)}.`);
  if (r.sensors.monitored) out.push(r.sensors.excursionCount ? `Los sensores registraron ${s(r.sensors.excursionCount, "desvío", "desvíos")} fuera de rango.` : "Los sensores conectados se mantuvieron dentro de rango.");
  return out;
}
