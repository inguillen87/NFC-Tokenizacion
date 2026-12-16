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
  journey: { title: string | null; lang: JourneyLocale; stages: JourneyStage[]; updatedAt: string | null };
};

export type JourneyLocale = "es" | "en" | "pt";
export const JOURNEY_COPY: Record<JourneyLocale, {
  eyebrow: string; defaultTitle: string; stages: string; source: Record<JourneyStage["source"], string>; inRange: string; min: string; avg: string; max: string;
  target: string; device: string; map: string; privacy: string; demoNote: string; notFound: string; notFoundBody: string; passportCta: string; readings: string;
  goalReached: string; goalMissed: string; final: string;
}> = {
  es: { goalReached: "Objetivo alcanzado", goalMissed: "Fuera del objetivo", final: "Final", eyebrow: "Historia del producto", defaultTitle: "Del viñedo a tu copa", stages: "etapas", source: { reported: "Sensor IoT", declared: "Declarado por la empresa", simulated: "Datos de demostración" }, inRange: "en rango", min: "Mín", avg: "Prom", max: "Máx", target: "Rango objetivo", device: "Dispositivo", map: "Ver en el mapa", privacy: "Esta página no registra visitas ni identifica a quien la consulta.", demoNote: "Algunas etapas usan datos de demostración para mostrar cómo funciona la plataforma.", notFound: "Historia no disponible", notFoundBody: "La empresa todavía no publicó la historia de este lote.", passportCta: "Etiqueta de ingredientes", readings: "lecturas" },
  en: { goalReached: "Target reached", goalMissed: "Outside target", final: "Final", eyebrow: "Product story", defaultTitle: "From vineyard to glass", stages: "stages", source: { reported: "IoT sensor", declared: "Declared by the company", simulated: "Demo data" }, inRange: "in range", min: "Min", avg: "Avg", max: "Max", target: "Target range", device: "Device", map: "View on map", privacy: "This page does not record visits or identify who views it.", demoNote: "Some stages use demo data to show how the platform works.", notFound: "Story not available", notFoundBody: "The company has not published this batch's story yet.", passportCta: "Ingredients label", readings: "readings" },
  pt: { goalReached: "Meta atingida", goalMissed: "Fora da meta", final: "Final", eyebrow: "História do produto", defaultTitle: "Do vinhedo à sua taça", stages: "etapas", source: { reported: "Sensor IoT", declared: "Declarado pela empresa", simulated: "Dados de demonstração" }, inRange: "na faixa", min: "Mín", avg: "Méd", max: "Máx", target: "Faixa alvo", device: "Dispositivo", map: "Ver no mapa", privacy: "Esta página não registra visitas nem identifica quem a consulta.", demoNote: "Algumas etapas usam dados de demonstração para mostrar como a plataforma funciona.", notFound: "História indisponível", notFoundBody: "A empresa ainda não publicou a história deste lote.", passportCta: "Rótulo de ingredientes", readings: "leituras" },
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

export function parseJourneyResponse(body: unknown, tenant: string, bid: string): JourneyPayload | null {
  if (!body || typeof body !== "object") return null;
  const r = body as Record<string, any>;
  if (r.ok !== true || r.protocol !== "nexid.product-journey.v1" || r.scope?.tenant !== tenant || r.scope?.bid !== bid || r.recordsVisits !== false) return null;
  const stages = Array.isArray(r.journey?.stages) ? r.journey.stages : [];
  if (!stages.length) return null;
  return { tenantName: String(r.tenantName || tenant), product: r.product || { name: null, vintage: null, varietal: null }, journey: { title: r.journey.title ?? null, lang: r.journey.lang === "en" || r.journey.lang === "pt" ? r.journey.lang : "es", stages, updatedAt: r.journey.updatedAt ?? null } };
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
  return { line, area, band, last, width, height };
}

export function formatNumber(value: number, locale: JourneyLocale) {
  const tag = locale === "en" ? "en-US" : locale === "pt" ? "pt-BR" : "es-AR";
  return new Intl.NumberFormat(tag, { maximumFractionDigits: Math.abs(value) >= 100 ? 0 : 1 }).format(value);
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
