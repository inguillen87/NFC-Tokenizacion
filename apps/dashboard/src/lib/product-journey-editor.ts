// Editor de la historia del producto: tipos, importación de lecturas de sensores (CSV) y validación previa al guardado.
// Todo es puro y sin dependencias para poder probarlo y usarlo en el navegador.

export type JourneyPoint = { t: string; v: number };
export type JourneyMetricDraft = { key: string; label: string; unit: string; target: { min: number; max: number } | null; targetKind: "band" | "goal"; series: JourneyPoint[] };
export type JourneySource = "reported" | "declared" | "simulated";
export type JourneyStageDraft = {
  key: string; icon: string; title: string; place: string | null; lat: number | null; lng: number | null;
  startedAt: string | null; endedAt: string | null; summary: string | null; source: JourneySource; device: string | null;
  facts: Array<{ label: string; value: string }>; metrics: JourneyMetricDraft[];
};
export type JourneyTastingDraft = {
  profile: Array<{ label: string; value: number }>; aromas: string[]; pairings: string[];
  serveTempC: { min: number; max: number } | null; decantMinutes: number | null; drinkUntil: number | null; note: string | null;
};
export type JourneyDraft = { published: boolean; title: string | null; lang: "es" | "en" | "pt"; stages: JourneyStageDraft[]; tasting: JourneyTastingDraft | null; updatedAt?: string | null };
export const WINE_PROFILE_AXES = ["Cuerpo", "Taninos", "Acidez", "Fruta", "Madera", "Dulzor"] as const;
export const emptyTasting = (): JourneyTastingDraft => ({ profile: [], aromas: [], pairings: [], serveTempC: null, decantMinutes: null, drinkUntil: null, note: null });
/** "Ciruela, violetas; vainilla" → lista limpia, sin repetidos, hasta 8. */
export function splitList(text: string): string[] {
  const out: string[] = [];
  for (const part of String(text || "").split(/[,;\n]/)) { const v = part.trim().slice(0, 28); if (v && !out.some((x) => x.toLowerCase() === v.toLowerCase())) out.push(v); if (out.length >= 8) break; }
  return out;
}
export function tastingFromStored(raw: unknown): JourneyTastingDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, any>;
  return {
    profile: Array.isArray(t.profile) ? t.profile.filter((p: any) => p && typeof p.label === "string" && Number.isFinite(Number(p.value))).map((p: any) => ({ label: String(p.label), value: Number(p.value) })) : [],
    aromas: Array.isArray(t.aromas) ? t.aromas.map(String) : [], pairings: Array.isArray(t.pairings) ? t.pairings.map(String) : [],
    serveTempC: t.serveTempC && Number.isFinite(Number(t.serveTempC.min)) && Number.isFinite(Number(t.serveTempC.max)) ? { min: Number(t.serveTempC.min), max: Number(t.serveTempC.max) } : null,
    decantMinutes: Number.isFinite(t.decantMinutes) && t.decantMinutes !== null ? Number(t.decantMinutes) : null, drinkUntil: Number.isFinite(t.drinkUntil) && t.drinkUntil !== null ? Number(t.drinkUntil) : null,
    note: typeof t.note === "string" && t.note.trim() ? t.note : null,
  };
}

export const JOURNEY_ICONS = [
  ["vineyard", "🍇", "Viñedo"], ["harvest", "🧺", "Cosecha"], ["fermentation", "🫧", "Fermentación"], ["barrel", "🛢️", "Barrica"],
  ["bottling", "🍾", "Embotellado"], ["warehouse", "🏛️", "Depósito"], ["transport", "🚚", "Transporte"], ["retail", "🏬", "Punto de venta"],
  ["field", "🌱", "Campo"], ["lab", "🔬", "Laboratorio"], ["factory", "🏭", "Planta"],
] as const;
export const JOURNEY_SOURCES: Array<[JourneySource, string, string]> = [
  ["reported", "Sensor IoT", "Lecturas enviadas por un dispositivo conectado."],
  ["declared", "Declarado por la empresa", "Información cargada por la empresa, sin sensor."],
  ["simulated", "Datos de demostración", "Datos de ejemplo. El público los ve marcados como demostración."],
];
export const JOURNEY_LIMITS = { stages: 12, metrics: 4, facts: 6, points: 240 } as const;

/** Datos destacados listos para guardar: sin espacios sobrantes y solo los que tienen nombre y valor. */
export function completeFacts(facts: Array<{ label: string; value: string }>) {
  return facts.map((f) => ({ label: f.label.trim(), value: f.value.trim() })).filter((f) => f.label && f.value).slice(0, JOURNEY_LIMITS.facts);
}

export function emptyStage(index: number): JourneyStageDraft {
  return { key: `etapa${index + 1}`, icon: "field", title: "", place: null, lat: null, lng: null, startedAt: null, endedAt: null, summary: null, source: "declared", device: null, facts: [], metrics: [] };
}

/** Acepta lo que devuelve la API (o nada) y lo deja con forma editable. */
export function draftFromStored(stored: unknown): JourneyDraft {
  const s = stored && typeof stored === "object" ? stored as Record<string, any> : {};
  const stages: JourneyStageDraft[] = Array.isArray(s.stages) ? s.stages.filter((x: unknown) => x && typeof x === "object").map((x: any, i: number) => ({
    ...emptyStage(i), ...x,
    facts: Array.isArray(x.facts) ? x.facts.filter((f: unknown) => f && typeof f === "object").map((f: any) => ({ label: String(f.label ?? ""), value: String(f.value ?? "") })) : [],
    metrics: Array.isArray(x.metrics) ? x.metrics.map((m: any) => ({ key: String(m.key || ""), label: String(m.label || ""), unit: String(m.unit || ""), target: m.target && typeof m.target === "object" ? m.target : null, targetKind: m.targetKind === "goal" ? "goal" : "band", series: Array.isArray(m.series) ? m.series : [] })) : [],
  })) : [];
  return { published: s.published === true, title: typeof s.title === "string" ? s.title : null, lang: s.lang === "en" || s.lang === "pt" ? s.lang : "es", stages, tasting: tastingFromStored(s.tasting), updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : null };
}

function parseNumber(raw: string, decimalComma: boolean) {
  let v = raw.trim().replace(/\s/g, "");
  if (!v) return null;
  if (decimalComma) v = v.replace(/\./g, "").replace(",", ".");
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Fechas: ISO (2024-09-02, 2024-09-02T08:00:00-03:00) o dd/mm/aaaa [hh:mm[:ss]] en hora de Argentina. */
export function parseReadingTime(raw: string): string | null {
  const v = raw.trim().replace(/^"|"$/g, "");
  if (!v) return null;
  const dmy = v.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (dmy) {
    const [, d, m, y, hh, mm, ss] = dmy;
    const day = Number(d), month = Number(m);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const date = `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (!hh) return date;
    const iso = `${date}T${String(Number(hh)).padStart(2, "0")}:${mm}:${ss || "00"}-03:00`;
    return Number.isFinite(Date.parse(iso)) ? new Date(iso).toISOString() : null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return Number.isFinite(Date.parse(v)) ? v : null;
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(v)) {
    const t = Date.parse(v.replace(" ", "T"));
    return Number.isFinite(t) ? new Date(t).toISOString() : null;
  }
  if (/^\d{10,13}$/.test(v)) { // epoch en segundos o milisegundos (común en exportaciones de gateways)
    const n = Number(v);
    return new Date(v.length === 13 ? n : n * 1000).toISOString();
  }
  return null;
}

export type CsvImport = { points: JourneyPoint[]; skipped: number; total: number; header: string[] | null; valueColumn: string | null };

/**
 * Lee lecturas de sensores pegadas o exportadas como CSV.
 * Primera columna: fecha y hora. Columna de valor: la elegida, o la primera numérica.
 * Separadores: coma, punto y coma o tabulación. Con punto y coma o tabulación se aceptan decimales con coma.
 */
export function parseReadingsCsv(text: string, valueColumn?: string | null): CsvImport {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { points: [], skipped: 0, total: 0, header: null, valueColumn: null };
  const first = lines[0];
  const sep = first.includes("\t") ? "\t" : first.includes(";") ? ";" : ",";
  const decimalComma = sep !== ",";
  const split = (l: string) => l.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
  const firstCells = split(first);
  const hasHeader = parseReadingTime(firstCells[0]) === null;
  const header = hasHeader ? firstCells : null;
  let col = 1;
  if (header && valueColumn) {
    const idx = header.findIndex((h) => h.toLowerCase() === valueColumn.toLowerCase());
    if (idx > 0) col = idx;
  } else if (header) {
    const sample = split(lines[1] || "");
    const idx = sample.findIndex((c, i) => i > 0 && parseNumber(c, decimalComma) !== null);
    if (idx > 0) col = idx;
  }
  const rows = hasHeader ? lines.slice(1) : lines;
  const points: JourneyPoint[] = [];
  let skipped = 0;
  for (const row of rows) {
    const cells = split(row);
    const t = parseReadingTime(cells[0] || "");
    const v = parseNumber(cells[col] || "", decimalComma);
    if (!t || v === null || Math.abs(v) > 1e6) { skipped += 1; continue; }
    points.push({ t, v: Math.round(v * 100) / 100 });
  }
  points.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
  return { points: downsample(points), skipped, total: rows.length, header, valueColumn: header ? header[col] ?? null : null };
}

/** Mismo muestreo que la API: conserva primer y último punto, y el mínimo y máximo de cada tramo. */
export function downsample(points: JourneyPoint[], max: number = JOURNEY_LIMITS.points) {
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

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const copy = list.slice();
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export type DraftIssue = { stage: number | null; message: string };

/** Lo que conviene corregir antes de guardar. La API vuelve a validar todo. */
export function draftIssues(draft: JourneyDraft): DraftIssue[] {
  const issues: DraftIssue[] = [];
  if (draft.published && !draft.stages.length) issues.push({ stage: null, message: "Para publicar la historia agregá al menos una etapa." });
  if (draft.stages.length > JOURNEY_LIMITS.stages) issues.push({ stage: null, message: `Hay ${draft.stages.length} etapas; se publican hasta ${JOURNEY_LIMITS.stages}.` });
  draft.stages.forEach((s, i) => {
    if (!s.title.trim()) issues.push({ stage: i, message: `La etapa ${i + 1} no tiene título y no se va a guardar.` });
    if (s.startedAt && s.endedAt && Date.parse(s.endedAt) < Date.parse(s.startedAt)) issues.push({ stage: i, message: `En «${s.title || `etapa ${i + 1}`}» la fecha de fin es anterior a la de inicio.` });
    const halfFacts = s.facts.filter((f) => Boolean(f.label.trim()) !== Boolean(f.value.trim())).length;
    if (halfFacts) issues.push({ stage: i, message: `En «${s.title || `etapa ${i + 1}`}» ${halfFacts === 1 ? "hay un dato destacado incompleto" : `hay ${halfFacts} datos destacados incompletos`}: completá nombre y valor, o no se ${halfFacts === 1 ? "guarda" : "guardan"}.` });
    if (s.metrics.length > JOURNEY_LIMITS.metrics) issues.push({ stage: i, message: `«${s.title || `etapa ${i + 1}`}» tiene más de ${JOURNEY_LIMITS.metrics} métricas.` });
    s.metrics.forEach((m) => {
      if (m.series.length < 2) issues.push({ stage: i, message: `La métrica «${m.label || "sin nombre"}» necesita al menos 2 lecturas para dibujar el gráfico.` });
      if (m.target && m.target.min >= m.target.max) issues.push({ stage: i, message: `En «${m.label}» el mínimo del rango debe ser menor que el máximo.` });
    });
  });
  const t = draft.tasting;
  if (t) {
    if (t.profile.length > 0 && t.profile.length < 3) issues.push({ stage: null, message: "El perfil de cata necesita al menos 3 atributos para dibujar el radar." });
    if (t.serveTempC && t.serveTempC.min > t.serveTempC.max) issues.push({ stage: null, message: "En la temperatura de servicio, el mínimo debe ser menor o igual al máximo." });
  }
  return issues;
}

export const JOURNEY_SAVE_ERRORS: Record<string, string> = {
  journey_requires_stages: "Para publicar la historia agregá al menos una etapa con título.",
  journey_too_large: "La historia es demasiado grande. Reducí la cantidad de lecturas o de etapas.",
  batch_not_found: "No encontramos este lote para tu empresa.",
};

export function stageEmoji(icon: string) {
  return JOURNEY_ICONS.find(([key]) => key === icon)?.[1] ?? "📍";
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

export function formatDuration(minutes: number) {
  if (minutes < 1) return "una lectura";
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 2880) return `${Math.round(minutes / 60)} h`;
  return `${Math.round(minutes / 1440)} días`;
}
/** Todas las alertas de la historia, de la más reciente a la más antigua. */
export function journeyAlerts(draft: JourneyDraft) {
  return draft.stages.flatMap((stage, i) => stage.metrics.flatMap((metric) => metricExcursions(metric).map((excursion) => ({ stage: i, stageTitle: stage.title || `Etapa ${i + 1}`, simulated: stage.source === "simulated", metric: metric.label, unit: metric.unit, target: metric.target!, ...excursion }))))
    .sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
}
