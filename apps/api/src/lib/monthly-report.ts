import { metricExcursions, type ProductJourney } from "./product-journey";

// Informe mensual por empresa: meses calendario en hora de Argentina (UTC-3 fijo) y solo conteos.
export const MONTHLY_REPORT_VERSION = "nexid.monthly-report.v1";
export type MonthWindow = { month: string; from: string; to: string; previousFrom: string; days: number; complete: boolean };

export function monthWindow(raw: unknown, now = new Date()): MonthWindow | null {
  const current = new Date(now.getTime() - 3 * 3_600_000).toISOString().slice(0, 7);
  const month = raw ? String(raw) : current;
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month) || month > current) return null;
  const [y, m] = month.split("-").map(Number);
  const at = (year: number, monthIndex: number) => new Date(Date.UTC(year, monthIndex, 1, 3)).toISOString();
  return { month, from: at(y, m - 1), to: at(y, m), previousFrom: at(y, m - 2), days: new Date(Date.UTC(y, m, 0)).getUTCDate(), complete: month < current };
}

export function fillDays(window: MonthWindow, rows: Array<{ d?: unknown; taps?: unknown }>) {
  const byDay = new Map(rows.map((r) => [String(r.d), Number(r.taps || 0)]));
  return Array.from({ length: window.days }, (_, i) => { const d = `${window.month}-${String(i + 1).padStart(2, "0")}`; return { d, taps: byDay.get(d) ?? 0 }; });
}

/** Desvíos del mes en sensores reales. Lo simulado y lo declarado a mano no cuenta como control. */
export function monthlySensors(batches: Array<{ bid: unknown; journey: unknown }>, window: MonthWindow) {
  const from = Date.parse(window.from), to = Date.parse(window.to);
  const inMonth = (t: string) => Date.parse(t) >= from && Date.parse(t) < to;
  let readings = 0, monitored = 0;
  const excursions: Array<{ bid: string; stage: string; metric: string; unit: string; peak: number; side: "above" | "below"; start: string; min: number; max: number }> = [];
  for (const batch of batches) for (const stage of (batch.journey as ProductJourney | null)?.stages ?? []) {
    if (stage.source !== "reported") continue;
    for (const metric of stage.metrics ?? []) {
      const n = metric.series.filter((p) => inMonth(p.t)).length;
      if (!n) continue;
      readings += n; monitored += 1;
      for (const e of metricExcursions(metric)) if (inMonth(e.start)) excursions.push({ bid: String(batch.bid), stage: stage.title, metric: metric.label, unit: metric.unit, peak: e.peak, side: e.side, start: e.start, min: metric.target!.min, max: metric.target!.max });
    }
  }
  excursions.sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
  return { readings, monitored, excursionCount: excursions.length, excursions: excursions.slice(0, 8) };
}
