"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Gift, Sparkles, Ticket, ShieldCheck, Play, Pause, Square, ScanLine, Scale } from "lucide-react";

type Campaign = {
  id: string; mode: "batch_all" | "golden"; status: "draft" | "active" | "paused" | "ended";
  prizeKind: string; prizeTitle: string; prizeDescription: string | null; pointsValue: number | null;
  winRatePercent: number | null; winnersTotal: number | null; winnersRemaining: number | null;
  drawCommitment: string; drawSecret: string | null; legalTermsUrl: string | null; freeEntryChannel: string | null;
  redeemUntil: string | null; stats: { claims: number; won: number; redeemed: number };
};

const KINDS = [["tasting", "Degustación"], ["event", "Evento"], ["discount", "Descuento"], ["gift", "Regalo"], ["points", "Puntos"]] as const;
const STATUS: Record<Campaign["status"], string> = { draft: "Borrador", active: "Activa", paused: "Pausada", ended: "Cerrada" };
const ERRORS: Record<string, string> = {
  legal_terms_required_for_golden: "Para botellas doradas cargá el enlace a las bases y condiciones.",
  free_entry_channel_required_for_golden: "Para botellas doradas indicá cómo participar gratis, sin comprar.",
  legal_terms_url_invalid: "El enlace a las bases debe empezar con https://.",
  win_rate_required: "Indicá el porcentaje de botellas con premio.",
  winners_total_required: "Indicá la cantidad máxima de premios.",
  points_value_required: "Indicá cuántos puntos da el premio.",
  prize_title_required: "Escribí el nombre del premio.",
  another_campaign_active: "Ya hay otra campaña activa en este lote: pausala o cerrala primero.",
  prizes_not_enabled_yet: "Los premios todavía no están habilitados en la base de datos.",
};

export function PrizeCampaignsWorkspace({ bid, tenant }: { bid: string; tenant: string }) {
  const [campaigns, setCampaigns] = useState<Campaign[] | null>(null);
  const [available, setAvailable] = useState(true);
  const [mode, setMode] = useState<"batch_all" | "golden">("batch_all");
  const [form, setForm] = useState({ prizeKind: "tasting", prizeTitle: "", prizeDescription: "", pointsValue: "", winRate: "5", winnersTotal: "20", legalTermsUrl: "", freeEntryChannel: "", redeemUntil: "" });
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const base = `/api/admin/batches/${encodeURIComponent(bid)}/prizes`;
  const query = tenant ? `?${new URLSearchParams({ tenant })}` : "";

  const load = useCallback(async () => {
    const r = await fetch(base + query, { cache: "no-store" }).catch(() => null);
    const body = r ? await r.json().catch(() => null) : null;
    if (body?.ok) { setAvailable(body.available !== false); setCampaigns(body.campaigns || []); } else setCampaigns([]);
  }, [base, query]);
  useEffect(() => { void load(); }, [load]);

  async function call(url: string, payload: Record<string, unknown>, ok: string) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setMessage(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, tenant }), signal: AbortSignal.timeout(20000) });
      const body = await r.json().catch(() => null);
      if (!r.ok || !body?.ok) throw new Error(ERRORS[body?.error] || (r.status === 403 ? "Tu usuario no tiene permiso para gestionar premios." : "No se confirmó el cambio. Recargá y revisá antes de repetir."));
      setMessage({ tone: "ok", text: ok }); await load();
      return true;
    } catch (error) {
      setMessage({ tone: "error", text: error instanceof Error ? error.message : "No se confirmó el cambio." });
      return false;
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function create() {
    const done = await call(base, {
      mode, prizeKind: form.prizeKind, prizeTitle: form.prizeTitle, prizeDescription: form.prizeDescription || undefined,
      pointsValue: form.prizeKind === "points" ? Number(form.pointsValue) : undefined,
      winRateBps: mode === "golden" ? Math.round(Number(form.winRate.replace(",", ".")) * 100) : undefined,
      winnersTotal: mode === "golden" ? Number(form.winnersTotal) : undefined,
      legalTermsUrl: form.legalTermsUrl || undefined, freeEntryChannel: form.freeEntryChannel || undefined,
      redeemUntil: form.redeemUntil ? new Date(`${form.redeemUntil}T23:59:59`).toISOString() : undefined,
    }, "Campaña creada como borrador. Revisala y activala cuando quieras.");
    if (done) setForm((f) => ({ ...f, prizeTitle: "", prizeDescription: "" }));
  }

  const field = "w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20";
  const card = "rounded-3xl border border-white/10 bg-slate-900/60 p-5";
  const label = "text-[11px] font-black uppercase tracking-[0.16em] text-slate-400";

  return (
    <section className="mx-auto mt-6 max-w-6xl space-y-5" data-testid="prize-campaigns-workspace">
      <header className={`${card} flex flex-wrap items-start justify-between gap-4 bg-gradient-to-br from-amber-950/50 via-rose-950/40 to-slate-900/70`}>
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-amber-200"><Gift className="h-4 w-4" aria-hidden="true" /> Premios en la botella</p>
          <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">Que el tap valga un premio</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">Cuando el cliente toca la etiqueta NFC auténtica, nexID le muestra si esa unidad trae premio. El premio se guarda como cupón en Google Wallet y se canjea una sola vez en tu mostrador o evento.</p>
        </div>
        <Link href="/prizes/redeem" prefetch={false} className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-4 py-2.5 text-sm font-black text-slate-950 shadow-lg shadow-amber-900/30 transition hover:bg-amber-300 motion-safe:active:scale-[.98]"><ScanLine className="h-4 w-4" aria-hidden="true" />Canjear un cupón</Link>
      </header>

      {!available ? <p className="rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4 text-sm text-amber-100">Los premios por botella ya están programados, pero falta habilitarlos en la base de datos de producción (migración 0128).</p> : null}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className={card}>
          <p className={label}>Nueva campaña</p>
          <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de campaña">
            {([["batch_all", "Lote premiado", "Todas las unidades del lote traen el premio.", Ticket], ["golden", "Botellas doradas", "Solo algunas, con cupo y sorteo auditable.", Sparkles]] as const).map(([value, title, hint, Icon]) => (
              <button key={value} type="button" role="radio" aria-checked={mode === value} onClick={() => setMode(value)}
                className={`rounded-2xl p-3 text-left ring-1 transition motion-safe:active:scale-[.98] ${mode === value ? "bg-amber-400/15 ring-amber-300/50" : "bg-white/5 ring-white/10 hover:bg-white/10"}`}>
                <span className="flex items-center gap-2 text-sm font-black text-white"><Icon className="h-4 w-4 text-amber-200" aria-hidden="true" />{title}</span>
                <span className="mt-1 block text-xs text-slate-400">{hint}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5"><span className={label}>Premio</span>
              <select className={field} value={form.prizeKind} onChange={(e) => setForm({ ...form, prizeKind: e.target.value })}>{KINDS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
            <label className="space-y-1.5"><span className={label}>Nombre del premio</span>
              <input className={field} value={form.prizeTitle} onChange={(e) => setForm({ ...form, prizeTitle: e.target.value })} placeholder="Degustación para 2 en la bodega" maxLength={80} /></label>
            {form.prizeKind === "points" ? <label className="space-y-1.5"><span className={label}>Puntos</span><input className={field} inputMode="numeric" value={form.pointsValue} onChange={(e) => setForm({ ...form, pointsValue: e.target.value })} placeholder="500" /></label> : null}
            <label className="space-y-1.5 sm:col-span-2"><span className={label}>Detalle (opcional)</span>
              <input className={field} value={form.prizeDescription} onChange={(e) => setForm({ ...form, prizeDescription: e.target.value })} placeholder="Reservá por WhatsApp. Válido de martes a sábado." maxLength={400} /></label>
            <label className="space-y-1.5"><span className={label}>Canjeable hasta</span><input type="date" className={field} value={form.redeemUntil} onChange={(e) => setForm({ ...form, redeemUntil: e.target.value })} /></label>
            {mode === "golden" ? (
              <>
                <label className="space-y-1.5"><span className={label}>% de unidades con premio</span><input className={field} inputMode="decimal" value={form.winRate} onChange={(e) => setForm({ ...form, winRate: e.target.value })} /></label>
                <label className="space-y-1.5"><span className={label}>Premios máximos</span><input className={field} inputMode="numeric" value={form.winnersTotal} onChange={(e) => setForm({ ...form, winnersTotal: e.target.value })} /></label>
                <div className="sm:col-span-2 rounded-2xl border border-amber-300/25 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100">
                  <p className="flex items-center gap-2 font-black"><Scale className="h-4 w-4" aria-hidden="true" /> Requisito legal en Argentina</p>
                  <p className="mt-1">El DNU 274/2019 (art. 14) prohíbe premios por compra sujetos al azar salvo que se pueda participar sin comprar. Cargá tus bases y el canal gratuito; recomendamos validarlo con tu abogado.</p>
                </div>
                <label className="space-y-1.5 sm:col-span-2"><span className={label}>Bases y condiciones (https://)</span><input className={field} value={form.legalTermsUrl} onChange={(e) => setForm({ ...form, legalTermsUrl: e.target.value })} placeholder="https://tubodega.com/bases-promo" /></label>
                <label className="space-y-1.5 sm:col-span-2"><span className={label}>Cómo participar gratis, sin comprar</span><input className={field} value={form.freeEntryChannel} onChange={(e) => setForm({ ...form, freeEntryChannel: e.target.value })} placeholder="Pedí tu código gratis en tubodega.com/participar" maxLength={300} /></label>
              </>
            ) : null}
          </div>
          <button type="button" onClick={() => void create()} disabled={busy || !form.prizeTitle.trim()} className="mt-4 w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-black text-slate-950 transition hover:bg-amber-300 disabled:opacity-50 motion-safe:active:scale-[.98]">{busy ? "Guardando…" : "Crear campaña (borrador)"}</button>
          <p role="status" aria-live="polite" className={`mt-3 text-sm ${message?.tone === "error" ? "text-rose-200" : "text-emerald-200"}`}>{message?.text || ""}</p>
        </div>

        <div className="space-y-3">
          {campaigns === null ? <div className={`${card} animate-pulse text-sm text-slate-400`}>Cargando campañas…</div> : null}
          {campaigns?.length === 0 ? <div className={`${card} text-sm text-slate-300`}>Este lote todavía no tiene campañas de premios.</div> : null}
          {campaigns?.map((c) => {
            const given = c.mode === "golden" && c.winnersTotal ? c.winnersTotal - (c.winnersRemaining ?? 0) : c.stats.won;
            return (
              <article key={c.id} className={card} data-testid="prize-campaign">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-amber-200">{c.mode === "golden" ? `Botellas doradas · ${c.winRatePercent}%` : "Lote premiado"}</p>
                    <h3 className="mt-1 text-lg font-black text-white">{c.prizeTitle}</h3>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-black ${c.status === "active" ? "bg-emerald-400/15 text-emerald-200" : c.status === "ended" ? "bg-slate-500/20 text-slate-300" : "bg-amber-400/15 text-amber-200"}`}>{STATUS[c.status]}</span>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[["Taps", c.stats.claims], ["Premios", c.mode === "golden" && c.winnersTotal ? `${given}/${c.winnersTotal}` : given], ["Canjeados", c.stats.redeemed]].map(([k, v]) => (
                    <div key={String(k)} className="rounded-2xl bg-white/5 p-2.5"><dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{k}</dt><dd className="text-xl font-black tabular-nums text-white">{v}</dd></div>
                  ))}
                </dl>
                {c.mode === "golden" ? (
                  <p className="mt-3 flex items-start gap-2 break-all text-[11px] text-slate-400"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-none text-emerald-300" aria-hidden="true" />Compromiso del sorteo: {c.drawCommitment.slice(0, 16)}…{c.drawSecret ? ` · Secreto revelado: ${c.drawSecret}` : " · el secreto se revela al cerrar para auditar"}</p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  {c.status === "draft" || c.status === "paused" ? <button type="button" disabled={busy} onClick={() => void call(`${base}/${c.id}/status`, { status: "active" }, "Campaña activa: los próximos taps ya pueden ganar.")} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-black text-white transition hover:bg-emerald-400 disabled:opacity-50"><Play className="h-3.5 w-3.5" aria-hidden="true" />Activar</button> : null}
                  {c.status === "active" ? <button type="button" disabled={busy} onClick={() => void call(`${base}/${c.id}/status`, { status: "paused" }, "Campaña en pausa.")} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-black text-white transition hover:bg-white/15 disabled:opacity-50"><Pause className="h-3.5 w-3.5" aria-hidden="true" />Pausar</button> : null}
                  {c.status !== "ended" ? <button type="button" disabled={busy} onClick={() => { if (window.confirm("¿Cerrar la campaña? No se puede reabrir; los cupones ya entregados siguen valiendo.")) void call(`${base}/${c.id}/status`, { status: "ended" }, "Campaña cerrada."); }} className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 ring-1 ring-white/10 transition hover:bg-white/10 disabled:opacity-50"><Square className="h-3.5 w-3.5" aria-hidden="true" />Cerrar</button> : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
