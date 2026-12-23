// Historia del producto: tipos, lectura segura de la API, textos y geometría de los gráficos (SVG sin librerías).

export type JourneyPoint = { t: string; v: number };
export type JourneyMetric = { key: string; label: string; unit: string; target: { min: number; max: number } | null; targetKind?: "band" | "goal"; series: JourneyPoint[] };
export type JourneyStage = {
  key: string; icon: string; title: string; place: string | null; lat: number | null; lng: number | null;
  startedAt: string | null; endedAt: string | null; summary: string | null; source: "reported" | "declared" | "simulated";
  device: string | null; facts: Array<{ label: string; value: string }>; metrics: JourneyMetric[];
};
export type JourneyPayload = {
  tenantName: string;
  product: { name: string | null; vintage: unknown; varietal: string | null };
  journey: { title: string | null; lang: JourneyLocale; stages: JourneyStage[]; tasting: JourneyTasting | null; updatedAt: string | null };
};

export type JourneyLocale = "es" | "en" | "pt";
export const JOURNEY_COPY: Record<JourneyLocale, {
  eyebrow: string; defaultTitle: string; stages: string; source: Record<JourneyStage["source"], string>; inRange: string; min: string; avg: string; max: string;
  target: string; device: string; map: string; privacy: string; demoNote: string; notFound: string; notFoundBody: string; passportCta: string; readings: string;
  goalReached: string; goalMissed: string; final: string;
  totalDays: string; totalReadings: string; totalInRange: string; totalMonitored: string; jump: string; explore: string; outOfRange: string;
}> = {
  es: { outOfRange: "Fuera de rango", totalDays: "días del origen al estante", totalReadings: "lecturas de sensores", totalInRange: "dentro del rango objetivo", totalMonitored: "etapas monitoreadas", jump: "Ir a una etapa", explore: "Deslizá sobre el gráfico para ver cada lectura", goalReached: "Objetivo alcanzado", goalMissed: "Fuera del objetivo", final: "Final", eyebrow: "Historia del producto", defaultTitle: "Del origen a tus manos", stages: "etapas", source: { reported: "Sensor IoT", declared: "Declarado por la empresa", simulated: "Datos de demostración" }, inRange: "en rango", min: "Mín", avg: "Prom", max: "Máx", target: "Rango objetivo", device: "Dispositivo", map: "Ver en el mapa", privacy: "Esta página no registra visitas ni identifica a quien la consulta.", demoNote: "Algunas etapas usan datos de demostración para mostrar cómo funciona la plataforma.", notFound: "Historia no disponible", notFoundBody: "La empresa todavía no publicó la historia de este lote.", passportCta: "Etiqueta de ingredientes", readings: "lecturas" },
  en: { outOfRange: "Out of range", totalDays: "days from origin to shelf", totalReadings: "sensor readings", totalInRange: "within target range", totalMonitored: "monitored stages", jump: "Jump to a stage", explore: "Slide over the chart to see each reading", goalReached: "Target reached", goalMissed: "Outside target", final: "Final", eyebrow: "Product story", defaultTitle: "From origin to your hands", stages: "stages", source: { reported: "IoT sensor", declared: "Declared by the company", simulated: "Demo data" }, inRange: "in range", min: "Min", avg: "Avg", max: "Max", target: "Target range", device: "Device", map: "View on map", privacy: "This page does not record visits or identify who views it.", demoNote: "Some stages use demo data to show how the platform works.", notFound: "Story not available", notFoundBody: "The company has not published this batch's story yet.", passportCta: "Ingredients label", readings: "readings" },
  pt: { outOfRange: "Fora da faixa", totalDays: "dias da origem à prateleira", totalReadings: "leituras de sensores", totalInRange: "dentro da faixa alvo", totalMonitored: "etapas monitoradas", jump: "Ir para uma etapa", explore: "Deslize sobre o gráfico para ver cada leitura", goalReached: "Meta atingida", goalMissed: "Fora da meta", final: "Final", eyebrow: "História do produto", defaultTitle: "Da origem às suas mãos", stages: "etapas", source: { reported: "Sensor IoT", declared: "Declarado pela empresa", simulated: "Dados de demonstração" }, inRange: "na faixa", min: "Mín", avg: "Méd", max: "Máx", target: "Faixa alvo", device: "Dispositivo", map: "Ver no mapa", privacy: "Esta página não registra visitas nem identifica quem a consulta.", demoNote: "Algumas etapas usam dados de demonstração para mostrar como a plataforma funciona.", notFound: "História indisponível", notFoundBody: "A empresa ainda não publicou a história deste lote.", passportCta: "Rótulo de ingredientes", readings: "leituras" },
};

export function chooseJourneyLocale(query: string | null | undefined, acceptLanguage: string | null | undefined, contentLang?: JourneyLocale | null): JourneyLocale {
  if (query === "es" || query === "en" || query === "pt") return query;
  // La historia está escrita en un solo idioma: la interfaz la acompaña para no mezclar idiomas.
  if (contentLang) return contentLang;
  for (const part of String(acceptLanguage || "").split(",")) {
    const code = part.split(";")[0].trim().slice(0, 2).toLowerCase();
    if (code === "es" || code === "en" || code === "pt") return code;
  }
  return "es";
}

export type JourneyTasting = {
  profile: Array<{ label: string; value: number }>; aromas: string[]; pairings: string[];
  serveTempC: { min: number; max: number } | null; decantMinutes: number | null; drinkUntil: number | null; note: string | null;
};

/** La API ya normaliza la cata; acá solo se descarta lo que no tenga la forma esperada. */
export function parseTasting(raw: unknown): JourneyTasting | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, any>;
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).slice(0, 8) : []);
  const profile = (Array.isArray(t.profile) ? t.profile : []).filter((p: any) => p && typeof p.label === "string" && Number.isFinite(p.value) && p.value >= 0 && p.value <= 5).slice(0, 8).map((p: any) => ({ label: String(p.label), value: Number(p.value) }));
  const temp = t.serveTempC && Number.isFinite(t.serveTempC.min) && Number.isFinite(t.serveTempC.max) ? { min: Number(t.serveTempC.min), max: Number(t.serveTempC.max) } : null;
  const tasting: JourneyTasting = { profile: profile.length >= 3 ? profile : [], aromas: strings(t.aromas), pairings: strings(t.pairings), serveTempC: temp, decantMinutes: Number.isFinite(t.decantMinutes) && t.decantMinutes !== null ? Number(t.decantMinutes) : null, drinkUntil: Number.isFinite(t.drinkUntil) && t.drinkUntil !== null ? Number(t.drinkUntil) : null, note: typeof t.note === "string" && t.note.trim() ? t.note : null };
  return tasting.profile.length || tasting.aromas.length || tasting.pairings.length || tasting.serveTempC || tasting.decantMinutes !== null || tasting.drinkUntil !== null || tasting.note ? tasting : null;
}

/** Radar del perfil: un eje por atributo, valores de 0 a 5. Devuelve polígono, anillos y posiciones de etiquetas. */
export function radarGeometry(profile: Array<{ label: string; value: number }>, size = 260, pad = 46) {
  const c = size / 2, r = c - pad, n = profile.length;
  const at = (i: number, k: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return { x: c + Math.cos(a) * r * k, y: c + Math.sin(a) * r * k }; };
  const poly = (k: (i: number) => number) => profile.map((_, i) => { const p = at(i, k(i)); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ");
  return {
    size, center: c,
    shape: poly((i) => Math.max(0.04, profile[i].value / 5)),
    rings: [0.2, 0.4, 0.6, 0.8, 1].map((k) => poly(() => k)),
    axes: profile.map((p, i) => { const end = at(i, 1), label = at(i, 1 + 18 / r), dot = at(i, Math.max(0.04, p.value / 5)); return { ...p, x2: end.x, y2: end.y, lx: label.x, ly: label.y, dx: dot.x, dy: dot.y, anchor: Math.abs(label.x - c) < 8 ? "middle" as const : label.x > c ? "start" as const : "end" as const }; }),
  };
}

export function parseJourneyResponse(body: unknown, tenant: string, bid: string): JourneyPayload | null {
  if (!body || typeof body !== "object") return null;
  const r = body as Record<string, any>;
  if (r.ok !== true || r.protocol !== "nexid.product-journey.v1" || r.scope?.tenant !== tenant || r.scope?.bid !== bid || r.recordsVisits !== false) return null;
  const stages = Array.isArray(r.journey?.stages) ? r.journey.stages : [];
  if (!stages.length) return null;
  return { tenantName: String(r.tenantName || tenant), product: r.product || { name: null, vintage: null, varietal: null }, journey: { title: r.journey.title ?? null, lang: r.journey.lang === "en" || r.journey.lang === "pt" ? r.journey.lang : "es", stages, tasting: parseTasting(r.journey.tasting), updatedAt: r.journey.updatedAt ?? null } };
}

export function metricStats(metric: JourneyMetric) {
  const values = metric.series.map((p) => p.v);
  const min = Math.min(...values), max = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const goal = metric.targetKind === "goal";
  const inRange = metric.target && !goal ? Math.round((values.filter((v) => v >= metric.target!.min && v <= metric.target!.max).length / values.length) * 100) : null;
  const last = values[values.length - 1];
  // Métricas "objetivo" (p. ej. °Brix): importa dónde terminó, no cuánto tiempo pasó en la banda.
  const goalReached = metric.target && goal ? last >= metric.target.min && last <= metric.target.max : null;
  return { min, max, avg, last, inRange, goalReached, count: values.length };
}

/** Geometría del gráfico: línea y área de la serie, banda del rango objetivo. */
export function chartGeometry(metric: JourneyMetric, width = 320, height = 96, pad = 6) {
  const pts = metric.series;
  const times = pts.map((p) => Date.parse(p.t));
  const t0 = Math.min(...times), t1 = Math.max(...times);
  const values = pts.map((p) => p.v).concat(metric.target ? [metric.target.min, metric.target.max] : []);
  let lo = Math.min(...values), hi = Math.max(...values);
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const span = hi - lo;
  lo -= span * 0.08; hi += span * 0.08;
  const x = (t: number) => pad + ((t - t0) / Math.max(1, t1 - t0)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - lo) / (hi - lo)) * (height - pad * 2);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(times[i]).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(times[times.length - 1]).toFixed(1)} ${height - pad} L${x(times[0]).toFixed(1)} ${height - pad} Z`;
  const band = metric.target ? { y: y(metric.target.max), h: Math.max(1, y(metric.target.min) - y(metric.target.max)) } : null;
  const last = { x: x(times[times.length - 1]), y: y(pts[pts.length - 1].v) };
  const limits = metric.target && metric.targetKind !== "goal" ? metric.target : null;
  const points = pts.map((p, i) => ({ x: x(times[i]), y: y(p.v), out: limits ? p.v < limits.min || p.v > limits.max : false }));
  return { line, area, band, last, points, width, height };
}

export function formatNumber(value: number, locale: JourneyLocale, digits?: number) {
  const tag = locale === "en" ? "en-US" : locale === "pt" ? "pt-BR" : "es-AR";
  return new Intl.NumberFormat(tag, { maximumFractionDigits: digits ?? (Math.abs(value) >= 100 ? 0 : 1) }).format(value);
}

export function formatRange(start: string | null, end: string | null, locale: JourneyLocale) {
  const tag = locale === "en" ? "en-US" : locale === "pt" ? "pt-BR" : "es-AR";
  // Una fecha sola (AAAA-MM-DD) es un día calendario: se muestra tal cual, sin correrla por zona horaria.
  const f = (v: string) => new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", timeZone: /^\d{4}-\d{2}-\d{2}(T00:00:00(\.000)?Z)?$/.test(v) ? "UTC" : "America/Argentina/Mendoza" }).format(new Date(v));
  if (start && end) return `${f(start)} – ${f(end)}`;
  return start ? f(start) : end ? f(end) : null;
}

export const STAGE_EMOJI: Record<string, string> = {
  vineyard: "🍇", harvest: "🧺", fermentation: "🫧", barrel: "🛢️", bottling: "🍾", warehouse: "🏛️", transport: "🚚", retail: "🏬", field: "🌱", lab: "🔬", factory: "🏭",
};

const DAY_ONLY = /^\d{4}-\d{2}-\d{2}(T00:00:00(\.000)?Z)?$/;
/** Fecha de una lectura para el detalle del gráfico: día solo, o día y hora de Argentina. */
export function formatReadingTime(t: string, locale: JourneyLocale) {
  const tag = locale === "en" ? "en-US" : locale === "pt" ? "pt-BR" : "es-AR";
  const dayOnly = DAY_ONLY.test(t);
  return new Intl.DateTimeFormat(tag, dayOnly
    ? { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }
    : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Mendoza" }).format(new Date(t));
}

/** Índice del punto más cercano a una posición horizontal (búsqueda binaria; xs crecientes). */
export function nearestPointIndex(xs: number[], x: number) {
  if (!xs.length) return -1;
  let lo = 0, hi = xs.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xs[mid] < x) lo = mid; else hi = mid; }
  return Math.abs(xs[lo] - x) <= Math.abs(xs[hi] - x) ? lo : hi;
}

/** Resumen de toda la historia: duración, lecturas y cumplimiento de los rangos objetivo. */
export function journeyTotals(stages: JourneyStage[]) {
  const starts = stages.map((s) => Date.parse(s.startedAt || "")).filter(Number.isFinite);
  const ends = stages.map((s) => Date.parse(s.endedAt || s.startedAt || "")).filter(Number.isFinite);
  const days = starts.length && ends.length ? Math.max(0, Math.round((Math.max(...ends) - Math.min(...starts)) / 86_400_000)) : null;
  let readings = 0, banded = 0, inside = 0;
  for (const stage of stages) for (const m of stage.metrics) {
    readings += m.series.length;
    if (m.target && m.targetKind !== "goal") { banded += m.series.length; inside += m.series.filter((p) => p.v >= m.target!.min && p.v <= m.target!.max).length; }
  }
  return { days, readings, monitored: stages.filter((s) => s.metrics.length > 0).length, inRangePct: banded ? Math.round((inside / banded) * 100) : null };
}

/** Métrica más "prolija" para ilustrar: la de menor zigzag relativo entre lecturas consecutivas. */
export function smoothestMetric(stages: JourneyStage[], minPoints = 8): JourneyMetric | null {
  let best: JourneyMetric | null = null, bestScore = Infinity;
  for (const m of stages.flatMap((s) => s.metrics)) {
    if (m.series.length < minPoints) continue;
    const v = m.series.map((p) => p.v), span = Math.max(...v) - Math.min(...v);
    if (span <= 0) continue;
    let turn = 0;
    for (let i = 2; i < v.length; i += 1) turn += Math.abs(v[i] - 2 * v[i - 1] + v[i - 2]);
    const score = turn / (v.length - 2) / span;
    if (score < bestScore) { best = m; bestScore = score; }
  }
  return best;
}

export type JourneyExcursion = { start: string; end: string; peak: number; side: "above" | "below"; count: number; minutes: number };

/** Tramos seguidos fuera del rango objetivo. No aplica a metas (°Brix), donde solo importa el valor final. */
export function metricExcursions(metric: { target: { min: number; max: number } | null; targetKind?: "band" | "goal"; series: JourneyPoint[] }): JourneyExcursion[] {
  const t = metric.target;
  if (!t || metric.targetKind === "goal") return [];
  const out: JourneyExcursion[] = [];
  let open: JourneyExcursion | null = null;
  for (const p of metric.series) {
    const side = p.v > t.max ? "above" as const : p.v < t.min ? "below" as const : null;
    if (!side) { open = null; continue; }
    if (!open || open.side !== side) { open = { start: p.t, end: p.t, peak: p.v, side, count: 0, minutes: 0 }; out.push(open); }
    open.end = p.t; open.count += 1;
    open.peak = side === "above" ? Math.max(open.peak, p.v) : Math.min(open.peak, p.v);
    open.minutes = Math.max(0, Math.round((Date.parse(open.end) - Date.parse(open.start)) / 60_000));
  }
  return out;
}
