"use client";
import { useEffect, useState } from "react";
import { dailyBars, plural, prizeFunnel, shortDay, type PrizeClaimRow, type PrizeDailyPoint } from "../lib/prize-campaign-insights";

const TONE = { taps: "from-sky-400 to-cyan-300", won: "from-amber-400 to-yellow-300", redeemed: "from-emerald-400 to-teal-300" } as const;

/** Embudo y actividad diaria de una campaña. Solo conteos reales; sin actividad lo dice, no dibuja datos de ejemplo. */
export function PrizeCampaignInsights({ stats, daily, recent = [] }: { stats: { claims: number; won: number; redeemed: number }; daily: PrizeDailyPoint[]; recent?: PrizeClaimRow[] }) {
  const funnel = prizeFunnel(stats);
  const chart = dailyBars(daily);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);
  const focus = hover !== null ? chart.bars[hover] : null;

  return (
    <div className="mt-4 space-y-4" data-testid="prize-insights">
      <ol className="space-y-2">
        {funnel.steps.map((step) => (
          <li key={step.key}>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-bold text-slate-200">{step.label}</span>
              <span className="tabular-nums text-slate-300"><b className="text-base font-black text-white">{step.value}</b>{step.rate !== null ? ` · ${step.rate}% ${step.rateLabel}` : ""}</span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/5" aria-hidden="true">
              <div className={`h-full rounded-full bg-gradient-to-r ${TONE[step.key]} motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:ease-out`} style={{ width: `${ready ? Math.max(step.value ? 3 : 0, step.share * 100) : 0}%` }} />
            </div>
          </li>
        ))}
      </ol>
      {funnel.pending > 0 ? <p className="text-xs text-amber-200">{funnel.pending} {funnel.pending === 1 ? "premio entregado todavía sin canjear" : "premios entregados todavía sin canjear"}.</p> : null}

      {daily.length ? (
        <div className="rounded-2xl bg-white/[.03] p-3 ring-1 ring-white/5">
          <div className="flex items-baseline justify-between gap-2 text-xs text-slate-400">
            <span className="font-bold uppercase tracking-wider">Últimos {daily.length} días</span>
            <span className="tabular-nums" aria-live="polite">{focus ? `${shortDay(focus.d)}: ${plural(focus.taps, "tap", "taps")} · ${plural(focus.won, "premio", "premios")} · ${plural(focus.redeemed, "canje", "canjes")}` : chart.total ? `${plural(chart.total, "tap", "taps")}${chart.best ? ` · mejor día ${shortDay(chart.best.d)} (${chart.best.taps})` : ""}` : "Sin taps todavía"}</span>
          </div>
          <div className="mt-2 flex h-14 items-end gap-[2px]" role="img" aria-label={chart.total ? `Taps por día: ${chart.total} en ${daily.length} días` : "Sin taps en el período"} onMouseLeave={() => setHover(null)}>
            {chart.bars.map((bar, i) => (
              <button key={bar.d} type="button" tabIndex={-1} aria-hidden="true" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)}
                className="relative flex h-full flex-1 items-end rounded-sm outline-none hover:bg-white/5">
                <span className="w-full rounded-t-sm bg-sky-400/70 motion-safe:transition-[height] motion-safe:duration-700" style={{ height: ready ? (bar.h || 1) : 0, opacity: bar.h ? 1 : 0.25, transitionDelay: `${i * 12}ms` }} />
                {bar.hw ? <span className="absolute bottom-0 left-0 w-full rounded-t-sm bg-amber-300" style={{ height: ready ? bar.hw : 0 }} /> : null}
              </button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] tabular-nums text-slate-500"><span>{shortDay(daily[0].d)}</span><span className="flex gap-3"><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-sky-400/70" />taps</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-amber-300" />premios</span></span><span>{shortDay(daily[daily.length - 1].d)}</span></div>
        </div>
      ) : null}

      {recent.length ? (
        <div data-testid="prize-recent">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Últimos premios entregados</p>
          <ul className="mt-2 divide-y divide-white/5 rounded-2xl bg-white/[.03] ring-1 ring-white/5">
            {recent.map((claim, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs">
                <span className="tabular-nums text-slate-300">{new Date(claim.at).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" })}</span>
                <span className="font-mono text-slate-400" title="Unidad (últimos 4 del chip) y código parcial">{claim.unit} · {claim.code}</span>
                <span className={`ml-auto rounded-full px-2 py-0.5 font-black ${claim.status === "redeemed" ? "bg-emerald-400/15 text-emerald-200" : "bg-amber-300/15 text-amber-200"}`}>
                  {claim.status === "redeemed" ? `Canjeado${claim.redeemedAt ? ` ${new Date(claim.redeemedAt).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" })}` : ""}` : "Sin canjear"}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11px] text-slate-500">El código completo solo lo tiene quien ganó; acá se muestra parcial.</p>
        </div>
      ) : null}
    </div>
  );
}
