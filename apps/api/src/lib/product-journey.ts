// Historia del producto "de la parra a la botella" (o del lote de semilla al bidón):
// etapas con lugar, fechas y series de sensores. Se guarda por lote en batches.sdm_config.sun.journey.
// Cada etapa declara el origen de sus datos para no prometer de más:
//  - reported: llegó de un dispositivo o integración.
//  - declared: lo cargó la empresa.
//  - simulated: datos de demostración (se muestran siempre con esa etiqueta).

export const JOURNEY_PROTOCOL = "nexid.product-journey.v1" as const;
export const JOURNEY_SOURCES = ["reported", "declared", "simulated"] as const;
export type JourneySource = (typeof JOURNEY_SOURCES)[number];
export const JOURNEY_ICONS = ["vineyard", "harvest", "fermentation", "barrel", "bottling", "warehouse", "transport", "retail", "field", "lab", "factory"] as const;
export type JourneyIcon = (typeof JOURNEY_ICONS)[number];

export type JourneyPoint = { t: string; v: number };
export type JourneyMetric = { key: string; label: string; unit: string; target: { min: number; max: number } | null; targetKind: "band" | "goal"; series: JourneyPoint[] };
export type JourneyStage = {
  key: string; icon: JourneyIcon; title: string; place: string | null; lat: number | null; lng: number | null;
  startedAt: string | null; endedAt: string | null; summary: string | null; source: JourneySource; device: string | null;
  facts: Array<{ label: string; value: string }>; metrics: JourneyMetric[];
};
export type JourneyLanguage = "es" | "en" | "pt";
/** Cata y servicio declarados por la empresa: perfil de 0 a 5 por atributo, aromas, maridajes y cómo servirlo. */
export type JourneyTasting = {
  profile: Array<{ label: string; value: number }>; aromas: string[]; pairings: string[];
  serveTempC: { min: number; max: number } | null; decantMinutes: number | null; drinkUntil: number | null; note: string | null;
};
export type ProductJourney = { published: boolean; title: string | null; lang: JourneyLanguage; stages: JourneyStage[]; tasting: JourneyTasting | null; updatedAt: string | null };

export class JourneyError extends Error {
  constructor(public reason: string, public status = 400) { super(reason); }
}

const MAX_STAGES = 12, MAX_METRICS = 4, MAX_POINTS = 240, MAX_FACTS = 6;

const text = (value: unknown, max: number) => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const clean = String(value).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return clean ? clean.slice(0, max) : null;
};
const num = (value: unknown, min: number, max: number) => {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value.replace(",", ".")) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const iso = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) return null;
  const t = Date.parse(value);
  if (!Number.isFinite(t)) return null;
  // Un día de calendario (AAAA-MM-DD) se guarda tal cual para no correrlo por zona horaria.
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : new Date(t).toISOString();
};
const slug = (value: unknown, fallback: string) => (text(value, 40) || fallback).toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 40);

/** Reduce una serie larga a MAX_POINTS conservando la forma (muestreo uniforme, siempre con primer y último punto). */
export function downsample(points: JourneyPoint[], max = MAX_POINTS) {
  if (points.length <= max) return points;
  // Por tramos se conservan el mínimo y el máximo: un pico fuera de rango nunca desaparece al resumir.
  const last = points.length - 1, buckets = Math.floor((max - 2) / 2), inner = last - 1;
  const keep = new Set<number>([0, last]);
  for (let b = 0; b < buckets; b += 1) {
    const from = 1 + Math.floor((b * inner) / buckets), to = 1 + Math.floor(((b + 1) * inner) / buckets);
    if (from >= to) continue;
    let lo = from, hi = from;
    for (let i = from + 1; i < to; i += 1) { if (points[i].v < points[lo].v) lo = i; if (points[i].v > points[hi].v) hi = i; }
    // Tramo plano: igual se guardan dos puntos distintos para no perder densidad.
    if (lo === hi && to - from > 1) hi = to - 1;
    keep.add(lo); keep.add(hi);
  }
  return [...keep].sort((a, b) => a - b).map((i) => points[i]);
}

function normalizeMetric(raw: unknown, index: number): JourneyMetric | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  const label = text(m.label, 40);
  const unit = text(m.unit, 12) ?? "";
  if (!label) return null;
  const series = (Array.isArray(m.series) ? m.series : [])
    .map((p) => {
      if (!p || typeof p !== "object") return null;
      const point = p as Record<string, unknown>;
      const t = iso(point.t), v = num(point.v, -1e6, 1e6);
      return t && v !== null ? { t, v: Math.round(v * 100) / 100 } : null;
    })
    .filter((p): p is JourneyPoint => Boolean(p))
    .sort((a, b) => a.t.localeCompare(b.t));
  if (series.length < 2) return null;
  const tMin = num((m.target as Record<string, unknown> | undefined)?.min, -1e6, 1e6);
  const tMax = num((m.target as Record<string, unknown> | undefined)?.max, -1e6, 1e6);
  return { key: slug(m.key, `m${index}`), label, unit, target: tMin !== null && tMax !== null && tMin < tMax ? { min: tMin, max: tMax } : null, targetKind: m.targetKind === "goal" ? "goal" : "band", series: downsample(series) };
}

export function normalizeTasting(raw: unknown): JourneyTasting | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  const list = (value: unknown, max: number) => {
    const out: string[] = [];
    for (const item of Array.isArray(value) ? value : []) { const v = text(item, 28); if (v && !out.some((x) => x.toLowerCase() === v.toLowerCase())) out.push(v); if (out.length >= max) break; }
    return out;
  };
  const profile: JourneyTasting["profile"] = [];
  for (const item of Array.isArray(t.profile) ? t.profile : []) {
    const label = text((item as Record<string, unknown>)?.label, 18), value = num((item as Record<string, unknown>)?.value, 0, 5);
    if (label && value !== null && !profile.some((p) => p.label.toLowerCase() === label.toLowerCase())) profile.push({ label, value: Math.round(value * 2) / 2 });
    if (profile.length >= 8) break;
  }
  const temp = t.serveTempC && typeof t.serveTempC === "object" ? t.serveTempC as Record<string, unknown> : {};
  const tMin = num(temp.min, -5, 30), tMax = num(temp.max, -5, 30);
  const tasting: JourneyTasting = {
    profile: profile.length >= 3 ? profile : [], aromas: list(t.aromas, 8), pairings: list(t.pairings, 8),
    serveTempC: tMin !== null && tMax !== null && tMin <= tMax ? { min: tMin, max: tMax } : null,
    decantMinutes: num(t.decantMinutes, 0, 600), drinkUntil: num(t.drinkUntil, 2000, 2200), note: text(t.note, 280),
  };
  const empty = !tasting.profile.length && !tasting.aromas.length && !tasting.pairings.length && !tasting.serveTempC && tasting.decantMinutes === null && tasting.drinkUntil === null && !tasting.note;
  return empty ? null : tasting;
}

export function normalizeJourney(raw: unknown): ProductJourney {
  const body = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const stagesRaw = Array.isArray(body.stages) ? body.stages.slice(0, MAX_STAGES) : [];
  const stages: JourneyStage[] = [];
  stagesRaw.forEach((value, index) => {
    if (!value || typeof value !== "object") return;
    const s = value as Record<string, unknown>;
    const title = text(s.title, 60);
    if (!title) return;
    const source = JOURNEY_SOURCES.includes(s.source as JourneySource) ? (s.source as JourneySource) : "declared";
    const icon = JOURNEY_ICONS.includes(s.icon as JourneyIcon) ? (s.icon as JourneyIcon) : "warehouse";
    const facts = (Array.isArray(s.facts) ? s.facts : []).slice(0, MAX_FACTS)
      .map((f) => (f && typeof f === "object" ? { label: text((f as Record<string, unknown>).label, 30), value: text((f as Record<string, unknown>).value, 60) } : null))
      .filter((f): f is { label: string; value: string } => Boolean(f?.label && f?.value));
    const metrics = (Array.isArray(s.metrics) ? s.metrics : []).slice(0, MAX_METRICS).map(normalizeMetric).filter((m): m is JourneyMetric => Boolean(m));
    stages.push({
      key: slug(s.key, `stage${index}`), icon, title, place: text(s.place, 80),
      lat: num(s.lat, -90, 90), lng: num(s.lng, -180, 180),
      startedAt: iso(s.startedAt), endedAt: iso(s.endedAt), summary: text(s.summary, 280), source,
      device: text(s.device, 60), facts, metrics,
    });
  });
  if (body.published === true && stages.length === 0) throw new JourneyError("journey_requires_stages");
  const lang: JourneyLanguage = body.lang === "en" || body.lang === "pt" ? body.lang : "es";
  return { published: body.published === true, title: text(body.title, 80), lang, stages, tasting: normalizeTasting(body.tasting), updatedAt: new Date().toISOString() };
}

/** Lo que se publica: solo si la empresa lo marcó publicado. */
export function publicJourneyView(stored: unknown) {
  if (!stored || typeof stored !== "object" || (stored as Record<string, unknown>).published !== true) return null;
  try {
    const journey = normalizeJourney({ ...(stored as Record<string, unknown>), published: true });
    return { ...journey, updatedAt: text((stored as Record<string, unknown>).updatedAt, 40) };
  } catch {
    return null;
  }
}

export function metricSummary(metric: JourneyMetric) {
  const values = metric.series.map((p) => p.v);
  const min = Math.min(...values), max = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const inRange = metric.target ? values.filter((v) => v >= metric.target!.min && v <= metric.target!.max).length / values.length : null;
  return { min, max, avg: Math.round(avg * 10) / 10, last: values[values.length - 1], inRangePct: inRange === null ? null : Math.round(inRange * 100) };
}

export type JourneyReadingsResult = { journey: ProductJourney; stage: string; metric: string; received: number; added: number; total: number; created: boolean };

/**
 * Suma lecturas de un sensor a una métrica de una etapa ya existente (lo que envía un gateway IoT).
 * Las lecturas con la misma fecha y hora reemplazan a las anteriores; la serie se mantiene ordenada y resumida.
 */
export function appendJourneyReadings(stored: unknown, input: unknown): JourneyReadingsResult {
  if (!stored || typeof stored !== "object" || !Array.isArray((stored as Record<string, unknown>).stages)) throw new JourneyError("journey_not_found", 404);
  if (!input || typeof input !== "object") throw new JourneyError("invalid_body");
  const body = input as Record<string, unknown>;
  const current = JSON.parse(JSON.stringify(stored)) as Record<string, unknown> & { stages: Array<Record<string, unknown>> };
  const stageKey = slug(body.stage, ""), metricKey = slug(body.metric, "");
  if (!stageKey || !metricKey) throw new JourneyError("stage_and_metric_required");
  const stage = current.stages.find((s) => s && slug(s.key, "") === stageKey);
  if (!stage) throw new JourneyError("stage_not_found", 404);
  const raw = Array.isArray(body.points) ? body.points : [];
  if (raw.length > 1000) throw new JourneyError("too_many_readings", 413);
  const incoming: JourneyPoint[] = [];
  for (const p of raw) {
    const point = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    const t = iso(point.t), v = num(point.v, -1e6, 1e6);
    if (t && v !== null) incoming.push({ t, v: Math.round(v * 100) / 100 });
  }
  if (!incoming.length) throw new JourneyError("readings_required");
  const metrics = (Array.isArray(stage.metrics) ? stage.metrics : []) as Array<Record<string, unknown>>;
  let metric = metrics.find((m) => m && slug(m.key, "") === metricKey);
  const created = !metric;
  if (!metric) {
    const label = text(body.label, 40);
    if (!label) throw new JourneyError("metric_label_required");
    if (metrics.length >= MAX_METRICS) throw new JourneyError("metric_limit");
    metric = { key: metricKey, label, unit: text(body.unit, 12) ?? "", target: body.target ?? null, targetKind: body.targetKind, series: [] };
    metrics.push(metric);
  }
  const merged = new Map<string, number>();
  const before = (Array.isArray(metric.series) ? metric.series : []) as JourneyPoint[];
  for (const p of before) if (p && typeof p.t === "string" && Number.isFinite(p.v)) merged.set(p.t, p.v);
  let added = 0;
  for (const p of incoming) { if (!merged.has(p.t)) added += 1; merged.set(p.t, p.v); }
  if (merged.size < 2) throw new JourneyError("readings_required");
  metric.series = [...merged].map(([t, v]) => ({ t, v })).sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
  stage.metrics = metrics;
  stage.source = body.source === "simulated" ? "simulated" : "reported";
  const device = text(body.device, 80);
  if (device) stage.device = device;
  const journey = normalizeJourney(current);
  const saved = journey.stages.find((s) => s.key === stageKey)?.metrics.find((m) => m.key === metricKey);
  if (!saved) throw new JourneyError("readings_required");
  return { journey, stage: stageKey, metric: metricKey, received: incoming.length, added, total: saved.series.length, created };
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
