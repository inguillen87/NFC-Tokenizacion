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
  const out: JourneyPoint[] = [];
  const step = (points.length - 1) / (max - 1);
  for (let i = 0; i < max; i += 1) out.push(points[Math.round(i * step)]);
  return out;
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
