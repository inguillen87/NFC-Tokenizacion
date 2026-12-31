"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Download, ExternalLink, Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react";
import { JourneyAlertSettings } from "./journey-alert-settings";
import {
  JOURNEY_ICONS, JOURNEY_LIMITS, WINE_PROFILE_AXES, completeFacts, emptyTasting, formatDuration, journeyAlerts, metricExcursions, splitList, JOURNEY_SAVE_ERRORS, JOURNEY_SOURCES, draftFromStored, draftIssues, emptyStage, moveItem, parseReadingsCsv, stageEmoji,
  type JourneyDraft, type JourneyMetricDraft, type JourneyStageDraft, type JourneyTastingDraft,
} from "../lib/product-journey-editor";

export type ProductJourneyWorkspaceInitial = { journey: unknown; publicPath: string; qrSvg?: string | null };

const input = "mt-1 w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-amber-300/60";
const label = "block text-xs font-bold uppercase tracking-wide text-slate-400";
const btn = "inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-bold text-slate-100 hover:bg-white/10 disabled:opacity-40";
const nullable = (v: string) => (v.trim() ? v : null);
const dateValue = (v: string | null) => (v ? v.slice(0, 10) : "");

function MetricImport({ onAdd }: { onAdd: (m: JourneyMetricDraft) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [goal, setGoal] = useState(false);
  const [csv, setCsv] = useState("");
  const parsed = useMemo(() => parseReadingsCsv(csv), [csv]);
  if (!open) return <button type="button" className={btn} onClick={() => setOpen(true)}><Upload className="h-4 w-4" aria-hidden />Agregar lecturas de sensor (CSV)</button>;
  const tMin = min.trim() === "" ? null : Number(min.replace(",", ".")), tMax = max.trim() === "" ? null : Number(max.replace(",", "."));
  const target = tMin !== null && tMax !== null && Number.isFinite(tMin) && Number.isFinite(tMax) && tMin < tMax ? { min: tMin, max: tMax } : null;
  const ready = name.trim() && parsed.points.length >= 2;
  return (
    <div className="mt-3 rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4" data-testid="journey-metric-import">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>Nombre de la métrica<input className={input} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Temperatura de cava" /></label>
        <label className={label}>Unidad<input className={input} value={unit} maxLength={12} onChange={(e) => setUnit(e.target.value)} placeholder="°C" /></label>
        <label className={label}>Rango objetivo: mínimo<input className={input} inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} placeholder="12" /></label>
        <label className={label}>Rango objetivo: máximo<input className={input} inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} placeholder="16" /></label>
      </div>
      <label className="mt-3 flex items-start gap-2 text-sm text-slate-200"><input type="checkbox" className="mt-1" checked={goal} onChange={(e) => setGoal(e.target.checked)} />
        <span>Es una meta a alcanzar (por ejemplo, °Brix de cosecha): el público ve si el valor final llegó al rango, no cuánto tiempo estuvo dentro.</span></label>
      <label className={`${label} mt-3`}>Lecturas: fecha y valor, una por línea
        <textarea className={`${input} min-h-32 font-mono text-xs`} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder={"fecha;valor\n02/09/2024 08:00;14,2\n02/09/2024 08:30;14,4"} />
      </label>
      <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-amber-200">
        <input type="file" accept=".csv,.tsv,.txt,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f && f.size < 5_000_000) setCsv(await f.text()); }} />
        <Upload className="h-4 w-4" aria-hidden />O subí el archivo exportado del sensor
      </label>
      <p className="mt-2 text-sm text-slate-300" aria-live="polite">
        {csv.trim() ? `${parsed.points.length} lecturas válidas${parsed.valueColumn ? ` (columna «${parsed.valueColumn}»)` : ""}${parsed.skipped ? ` · ${parsed.skipped} filas ignoradas` : ""}${parsed.total > JOURNEY_LIMITS.points ? ` · se muestran ${JOURNEY_LIMITS.points} puntos representativos` : ""}.` : "Acepta coma, punto y coma o tabulación; fechas dd/mm/aaaa o ISO; decimales con coma."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={`${btn} border-amber-300/40 bg-amber-300/15`} disabled={!ready} onClick={() => {
          onAdd({ key: name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "_").slice(0, 40) || "metrica", label: name.trim(), unit: unit.trim(), target, targetKind: goal ? "goal" : "band", series: parsed.points });
          setOpen(false); setName(""); setUnit(""); setMin(""); setMax(""); setCsv(""); setGoal(false);
        }}><Check className="h-4 w-4" aria-hidden />Agregar métrica</button>
        <button type="button" className={btn} onClick={() => setOpen(false)}>Cancelar</button>
      </div>
    </div>
  );
}

function StageEditor({ stage, index, count, onChange, onMove, onRemove }: {
  stage: JourneyStageDraft; index: number; count: number; onChange: (s: JourneyStageDraft) => void; onMove: (to: number) => void; onRemove: () => void;
}) {
  const set = (patch: Partial<JourneyStageDraft>) => onChange({ ...stage, ...patch });
  return (
    <li className="rounded-3xl border border-white/10 bg-slate-900/60 p-4 sm:p-5" data-testid="journey-stage">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-2xl" aria-hidden>{stageEmoji(stage.icon)}</span>
        <h3 className="min-w-0 flex-1 truncate text-lg font-black text-white">{index + 1}. {stage.title || "Etapa sin título"}</h3>
        <button type="button" className={btn} aria-label="Subir etapa" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp className="h-4 w-4" aria-hidden /></button>
        <button type="button" className={btn} aria-label="Bajar etapa" disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown className="h-4 w-4" aria-hidden /></button>
        <button type="button" className={btn} aria-label="Quitar etapa" onClick={onRemove}><Trash2 className="h-4 w-4" aria-hidden /></button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={label}>Título<input className={input} value={stage.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} /></label>
        <label className={label}>Ícono<select className={input} value={stage.icon} onChange={(e) => set({ icon: e.target.value })}>{JOURNEY_ICONS.map(([k, emoji, name]) => <option key={k} value={k}>{emoji} {name}</option>)}</select></label>
        <label className={label}>Lugar<input className={input} value={stage.place ?? ""} maxLength={80} onChange={(e) => set({ place: nullable(e.target.value) })} /></label>
        <label className={label}>Origen del dato<select className={input} value={stage.source} onChange={(e) => set({ source: e.target.value as JourneyStageDraft["source"] })}>{JOURNEY_SOURCES.map(([k, name]) => <option key={k} value={k}>{name}</option>)}</select>
          <span className="mt-1 block normal-case tracking-normal text-slate-400">{JOURNEY_SOURCES.find(([k]) => k === stage.source)?.[2]}</span></label>
        <label className={label}>Desde<input type="date" className={input} value={dateValue(stage.startedAt)} onChange={(e) => set({ startedAt: nullable(e.target.value) })} /></label>
        <label className={label}>Hasta<input type="date" className={input} value={dateValue(stage.endedAt)} onChange={(e) => set({ endedAt: nullable(e.target.value) })} /></label>
        <label className={label}>Dispositivo (opcional)<input className={input} value={stage.device ?? ""} maxLength={80} onChange={(e) => set({ device: nullable(e.target.value) })} placeholder="Sonda de tanque T-12" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Latitud<input className={input} inputMode="decimal" value={stage.lat ?? ""} onChange={(e) => { const n = Number(e.target.value.replace(",", ".")); set({ lat: e.target.value.trim() && Number.isFinite(n) ? n : null }); }} /></label>
          <label className={label}>Longitud<input className={input} inputMode="decimal" value={stage.lng ?? ""} onChange={(e) => { const n = Number(e.target.value.replace(",", ".")); set({ lng: e.target.value.trim() && Number.isFinite(n) ? n : null }); }} /></label>
        </div>
      </div>
      <label className={`${label} mt-3`}>Qué pasó en esta etapa<textarea className={`${input} min-h-20`} value={stage.summary ?? ""} maxLength={280} onChange={(e) => set({ summary: nullable(e.target.value) })} /></label>
      <div className="mt-4" data-testid="journey-stage-facts">
        <p className={label}>Datos destacados ({stage.facts.length}/{JOURNEY_LIMITS.facts})</p>
        <p className="mt-1 text-sm text-slate-400">Datos cortos que el público ve junto a la etapa: varietal, altitud, tipo de barrica, rendimiento.</p>
        {stage.facts.length ? (
          <ul className="mt-2 space-y-2">
            {stage.facts.map((f, fi) => (
              <li key={fi} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] items-end gap-2">
                <label className={label}>Dato<input className={input} value={f.label} maxLength={30} onChange={(e) => set({ facts: stage.facts.map((x, j) => (j === fi ? { ...x, label: e.target.value } : x)) })} placeholder="Varietal" /></label>
                <label className={label}>Valor<input className={input} value={f.value} maxLength={60} onChange={(e) => set({ facts: stage.facts.map((x, j) => (j === fi ? { ...x, value: e.target.value } : x)) })} placeholder="Malbec" /></label>
                <button type="button" className={btn} aria-label={`Quitar dato ${f.label.trim() || fi + 1}`} onClick={() => set({ facts: stage.facts.filter((_, j) => j !== fi) })}><Trash2 className="h-4 w-4" aria-hidden /></button>
              </li>
            ))}
          </ul>
        ) : null}
        {stage.facts.length < JOURNEY_LIMITS.facts ? <button type="button" className={`${btn} mt-2`} onClick={() => set({ facts: [...stage.facts, { label: "", value: "" }] })}><Plus className="h-4 w-4" aria-hidden />Agregar dato</button> : null}
      </div>
      <div className="mt-4">
        <p className={label}>Métricas ({stage.metrics.length}/{JOURNEY_LIMITS.metrics})</p>
        <ul className="mt-2 space-y-2">
          {stage.metrics.map((m, mi) => (
            <li key={`${m.key}-${mi}`} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-slate-200">
              <span className="font-bold text-white">{m.label}</span>
              <span className="text-slate-400">{m.series.length} lecturas{m.unit ? ` · ${m.unit.trim()}` : ""}{m.target ? ` · ${m.targetKind === "goal" ? "meta" : "rango"} ${m.target.min}–${m.target.max}` : ""}</span>
              {m.target && m.targetKind !== "goal" ? (metricExcursions(m).length ? <span className="rounded-full bg-rose-400/15 px-2 py-0.5 text-xs font-black text-rose-200">{metricExcursions(m).length} fuera de rango</span> : <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-black text-emerald-200">En rango</span>) : null}
              <button type="button" className="ml-auto text-slate-400 hover:text-red-300" aria-label={`Quitar métrica ${m.label}`} onClick={() => set({ metrics: stage.metrics.filter((_, j) => j !== mi) })}><Trash2 className="h-4 w-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
        {stage.metrics.length < JOURNEY_LIMITS.metrics ? <div className="mt-2"><MetricImport onAdd={(m) => set({ metrics: [...stage.metrics, m] })} /></div> : null}
      </div>
    </li>
  );
}

function TastingEditor({ value, onChange }: { value: JourneyTastingDraft | null; onChange: (t: JourneyTastingDraft | null) => void }) {
  const t = value ?? emptyTasting();
  const set = (patch: Partial<JourneyTastingDraft>) => onChange({ ...t, ...patch });
  const [aromas, setAromas] = useState(t.aromas.join(", "));
  const [pairings, setPairings] = useState(t.pairings.join(", "));
  const number = (raw: string) => { const n = Number(raw.replace(",", ".")); return raw.trim() && Number.isFinite(n) ? n : null; };
  return (
    <section className="rounded-3xl border border-white/10 bg-slate-900/60 p-4 sm:p-5" data-testid="journey-tasting-editor">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-2xl" aria-hidden>🍷</span>
        <h3 className="flex-1 text-lg font-black text-white">Cata y servicio</h3>
        {value ? <button type="button" className={btn} onClick={() => { onChange(null); setAromas(""); setPairings(""); }}><Trash2 className="h-4 w-4" aria-hidden />Quitar</button> : null}
      </div>
      <p className="mt-1 text-sm text-slate-400">Opcional. Se muestra al final de la historia como «Declarado por la empresa»: un radar con el perfil, los aromas, con qué va bien y cómo servirlo.</p>
      <div className="mt-4">
        <p className={label}>Perfil (0 a 5)</p>
        {t.profile.length ? (
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {t.profile.map((p, i) => (
              <li key={i} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                <input className="w-28 rounded-lg border border-white/10 bg-slate-950/70 px-2 py-1 text-sm text-white" aria-label="Atributo" value={p.label} maxLength={18} onChange={(e) => set({ profile: t.profile.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <input type="range" min={0} max={5} step={0.5} className="min-w-0 flex-1 accent-amber-300" aria-label={`Valor de ${p.label}`} value={p.value} onChange={(e) => set({ profile: t.profile.map((x, j) => (j === i ? { ...x, value: Number(e.target.value) } : x)) })} />
                <span className="w-7 text-right text-sm font-black tabular-nums text-white">{p.value}</span>
                <button type="button" className="text-slate-400 hover:text-red-300" aria-label={`Quitar ${p.label}`} onClick={() => set({ profile: t.profile.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" aria-hidden /></button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-2">
          {!t.profile.length ? <button type="button" className={btn} onClick={() => set({ profile: WINE_PROFILE_AXES.map((axis) => ({ label: axis, value: 3 })) })}>Usar atributos de vino</button> : null}
          {t.profile.length < 8 ? <button type="button" className={btn} onClick={() => set({ profile: [...t.profile, { label: `Atributo ${t.profile.length + 1}`, value: 3 }] })}><Plus className="h-4 w-4" aria-hidden />Agregar atributo</button> : null}
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={label}>Aromas (separados por coma)<input className={input} value={aromas} onChange={(e) => { setAromas(e.target.value); set({ aromas: splitList(e.target.value) }); }} placeholder="Ciruela, violetas, vainilla" /></label>
        <label className={label}>Va bien con (separados por coma)<input className={input} value={pairings} onChange={(e) => { setPairings(e.target.value); set({ pairings: splitList(e.target.value) }); }} placeholder="Asado, pastas con ragú, quesos duros" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Servir desde (°C)<input className={input} inputMode="decimal" value={t.serveTempC?.min ?? ""} onChange={(e) => { const n = number(e.target.value); set({ serveTempC: n === null ? null : { min: n, max: Math.max(n, t.serveTempC?.max ?? n) } }); }} /></label>
          <label className={label}>hasta (°C)<input className={input} inputMode="decimal" value={t.serveTempC?.max ?? ""} onChange={(e) => { const n = number(e.target.value); set({ serveTempC: n === null ? null : { min: Math.min(n, t.serveTempC?.min ?? n), max: n } }); }} /></label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Decantar (min)<input className={input} inputMode="numeric" value={t.decantMinutes ?? ""} onChange={(e) => set({ decantMinutes: number(e.target.value) })} /></label>
          <label className={label}>Disfrutar hasta (año)<input className={input} inputMode="numeric" value={t.drinkUntil ?? ""} onChange={(e) => set({ drinkUntil: number(e.target.value) })} /></label>
        </div>
      </div>
      <label className={`${label} mt-3`}>Nota de cata<textarea className={`${input} min-h-20`} value={t.note ?? ""} maxLength={280} onChange={(e) => set({ note: nullable(e.target.value) })} placeholder="Rojo profundo, fruta negra madura y final largo." /></label>
    </section>
  );
}

export function ProductJourneyWorkspace({ bid, initial, publicOrigin }: { bid: string; initial: ProductJourneyWorkspaceInitial; publicOrigin: string }) {
  const [draft, setDraft] = useState<JourneyDraft>(() => draftFromStored(initial.journey));
  const [saved, setSaved] = useState(() => JSON.stringify(draftFromStored(initial.journey)));
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "ok" | "error"; message?: string }>({ kind: "idle" });
  const issues = draftIssues(draft);
  const alerts = useMemo(() => journeyAlerts(draft), [draft]);
  const watched = draft.stages.reduce((n, s) => n + s.metrics.filter((m) => m.target && m.targetKind !== "goal").length, 0);
  const dirty = JSON.stringify(draft) !== saved;
  const publicUrl = `${publicOrigin.replace(/\/$/, "")}${initial.publicPath}`;
  const setStages = (stages: JourneyStageDraft[]) => setDraft((d) => ({ ...d, stages }));

  async function save(next: JourneyDraft) {
    setStatus({ kind: "saving" });
    try {
      const body = { ...next, stages: next.stages.filter((s) => s.title.trim()).map((s) => ({ ...s, facts: completeFacts(s.facts) })) };
      const r = await fetch(`/api/admin/batches/${encodeURIComponent(bid)}/journey`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
      const res = await r.json().catch(() => null);
      if (!r.ok || res?.ok !== true) { setStatus({ kind: "error", message: JOURNEY_SAVE_ERRORS[res?.reason] ?? "No se pudo guardar. Revisá tu conexión y probá de nuevo." }); return; }
      setDraft(body); setSaved(JSON.stringify(body));
      setStatus({ kind: "ok", message: body.published ? "Guardado y publicado. La página pública se actualiza en unos minutos." : "Guardado como borrador: el público no la ve." });
    } catch {
      setStatus({ kind: "error", message: "No se pudo guardar. Revisá tu conexión y probá de nuevo." });
    }
  }

  const qrSrc = initial.qrSvg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(initial.qrSvg)}` : null;

  function download() {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `historia-${bid}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <section className="mx-auto mt-6 max-w-4xl space-y-5 text-slate-200" data-testid="product-journey-workspace">
      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-amber-400/10 via-slate-900/70 to-slate-900/70 p-5 sm:p-6">
        <p className="text-xs font-black uppercase tracking-[.2em] text-amber-200">Historia del producto</p>
        <h1 className="mt-1 text-2xl font-black text-white sm:text-3xl">Del origen a la mano del cliente</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">Cada etapa muestra lugar, fechas y lecturas de sensores. Quien toca la botella la ve desde el pasaporte. La página pública no registra visitas, y los datos de demostración se muestran marcados como tales.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-black ${draft.published ? "bg-emerald-400/15 text-emerald-200" : "bg-white/10 text-slate-300"}`}>{draft.published ? "Publicada" : "Borrador"}</span>
          <span className="text-xs text-slate-400">{draft.stages.length} etapas · {draft.stages.reduce((n, s) => n + s.metrics.reduce((k, m) => k + m.series.length, 0), 0)} lecturas</span>
          {draft.published ? <a className={btn} href={publicUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" aria-hidden />Ver página pública</a> : null}
          <button type="button" className={btn} onClick={download}><Download className="h-4 w-4" aria-hidden />Descargar JSON</button>
        </div>
      </header>

      {watched && draft.updatedAt ? <JourneyAlertSettings bid={bid} /> : null}

      {watched ? (
        <section className={`rounded-3xl border p-5 ${alerts.length ? "border-rose-300/25 bg-rose-400/5" : "border-emerald-300/20 bg-emerald-400/5"}`} data-testid="journey-alerts">
          <h2 className="text-base font-black text-white">{alerts.length ? `${alerts.length} ${alerts.length === 1 ? "desvío" : "desvíos"} fuera de rango` : "Todo dentro de rango"}</h2>
          <p className="mt-1 text-sm text-slate-300">{watched === 1 ? "1 métrica vigilada" : `${watched} métricas vigiladas`} contra su rango objetivo. En la página pública las lecturas fuera de rango se marcan en rojo.</p>
          {alerts.length ? (
            <ul className="mt-3 divide-y divide-white/5">
              {alerts.slice(0, 8).map((a, i) => (
                <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2 text-sm">
                  <span className="font-bold text-white">{a.metric}</span>
                  <span className="font-black tabular-nums text-rose-200">{a.peak.toLocaleString("es-AR")}{a.unit}</span>
                  <span className="text-slate-400">{a.side === "above" ? `sobre el máximo de ${a.target.max.toLocaleString("es-AR")}` : `bajo el mínimo de ${a.target.min.toLocaleString("es-AR")}`} · {formatDuration(a.minutes)}</span>
                  <span className="ml-auto text-xs text-slate-400">{a.stageTitle} · {a.start.slice(0, 10).split("-").reverse().join("/")}{a.simulated ? " · demostración" : ""}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {alerts.length > 8 ? <p className="mt-2 text-xs text-slate-400">Se muestran los 8 más recientes de {alerts.length}.</p> : null}
        </section>
      ) : null}

      {qrSrc && draft.published ? (
        <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-white/10 bg-slate-900/60 p-5" data-testid="journey-qr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrSrc} alt="Código QR de la historia pública" width={112} height={112} className="rounded-xl bg-white p-1" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-black text-white">QR para imprimir</h3>
            <p className="mt-1 text-sm text-slate-300">Abre esta historia desde la contraetiqueta, la caja o un folleto. No reemplaza al tap NFC: no verifica autenticidad, solo muestra la historia.</p>
            <a className={`${btn} mt-3`} href={qrSrc} download={`qr-historia-${bid}.svg`}><Download className="h-4 w-4" aria-hidden />Descargar QR (SVG)</a>
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 rounded-3xl border border-white/10 bg-slate-900/60 p-5 sm:grid-cols-[1fr_auto]">
        <label className={label}>Título de la historia<input className={input} value={draft.title ?? ""} maxLength={80} placeholder="Del viñedo a tu copa" onChange={(e) => setDraft((d) => ({ ...d, title: nullable(e.target.value) }))} /></label>
        <label className={label}>Idioma del texto<select className={input} value={draft.lang} onChange={(e) => setDraft((d) => ({ ...d, lang: e.target.value as JourneyDraft["lang"] }))}><option value="es">Castellano</option><option value="en">Inglés</option><option value="pt">Portugués</option></select></label>
      </div>

      <ol className="space-y-4">
        {draft.stages.map((s, i) => (
          <StageEditor key={`${s.key}-${i}`} stage={s} index={i} count={draft.stages.length}
            onChange={(next) => setStages(draft.stages.map((x, j) => (j === i ? next : x)))}
            onMove={(to) => setStages(moveItem(draft.stages, i, to))}
            onRemove={() => { if (window.confirm(`¿Quitar la etapa «${s.title || i + 1}»? Se aplica al guardar.`)) setStages(draft.stages.filter((_, j) => j !== i)); }} />
        ))}
      </ol>
      <TastingEditor value={draft.tasting} onChange={(tasting) => setDraft((d) => ({ ...d, tasting }))} />

      {draft.stages.length < JOURNEY_LIMITS.stages
        ? <button type="button" className={btn} onClick={() => setStages([...draft.stages, emptyStage(draft.stages.length)])}><Plus className="h-4 w-4" aria-hidden />Agregar etapa</button>
        : <p className="text-sm text-slate-400">Llegaste al máximo de {JOURNEY_LIMITS.stages} etapas.</p>}

      {issues.length ? <ul className="space-y-1 rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100" aria-live="polite">{issues.map((x, i) => <li key={i}>• {x.message}</li>)}</ul> : null}

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/90 p-3 shadow-2xl backdrop-blur">
        <button type="button" className={`${btn} border-amber-300/50 bg-amber-300 text-slate-950 hover:bg-amber-200`} disabled={status.kind === "saving" || (!dirty && status.kind !== "error")} onClick={() => save(draft)}>
          <Check className="h-4 w-4" aria-hidden />{status.kind === "saving" ? "Guardando…" : "Guardar cambios"}</button>
        <button type="button" className={btn} disabled={status.kind === "saving" || (!draft.published && !draft.stages.some((s) => s.title.trim()))} onClick={() => save({ ...draft, published: !draft.published })}>
          {draft.published ? <><EyeOff className="h-4 w-4" aria-hidden />Ocultar al público</> : <><Eye className="h-4 w-4" aria-hidden />Guardar y publicar</>}</button>
        <span className={`text-sm ${status.kind === "error" ? "text-red-300" : status.kind === "ok" ? "text-emerald-200" : "text-slate-400"}`} role="status">
          {status.message ?? (dirty ? "Hay cambios sin guardar." : "Sin cambios pendientes.")}</span>
      </div>
      <details className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-sm text-slate-300" data-testid="journey-iot">
        <summary className="cursor-pointer font-bold text-white">Conectar sensores (integración IoT)</summary>
        <p className="mt-2">Un gateway o sistema propio puede sumar lecturas a una métrica sin reenviar toda la historia. Usa una clave de API de tu empresa con el permiso <code>sdk:logistics</code> (se crean en la pantalla de claves de API del panel), siempre desde un servidor, nunca desde una app o página pública:</p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-950 p-3 text-xs text-slate-200">{`POST https://api.nexid.lat/api/v1/sdk/products/${bid}/journey/readings
x-nexid-api-key: <tu clave>
{ "stage": "crianza", "metric": "temp_cava", "device": "Sonda CV-2",
  "points": [{ "t": "2026-12-22T10:00:00-03:00", "v": 14.2 }] }`}</pre>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-400">
          <li>La etapa tiene que existir. Si la métrica es nueva, agregá <code>label</code> y <code>unit</code>.</li>
          <li>Hasta 1.000 lecturas por envío; una lectura con la misma fecha y hora reemplaza a la anterior.</li>
          <li>La etapa pasa a mostrarse como «Sensor IoT». Las series largas se resumen a {JOURNEY_LIMITS.points} puntos representativos.</li>
        </ul>
      </details>
    </section>
  );
}
