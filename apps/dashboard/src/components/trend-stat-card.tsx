"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

type Tone = "default" | "good" | "warn" | "danger";

const TONE: Record<Tone, { text: string; stroke: string; fill: string }> = {
  default: { text: "text-white", stroke: "#67e8f9", fill: "#22d3ee" },
  good: { text: "text-emerald-300", stroke: "#34d399", fill: "#10b981" },
  warn: { text: "text-amber-300", stroke: "#fbbf24", fill: "#f59e0b" },
  danger: { text: "text-rose-300", stroke: "#fb7185", fill: "#f43f5e" },
};

export type WeekComparison = { change: number | null; current: number; previous: number; isNew: boolean };

/**
 * Compara los últimos 7 días con los 7 anteriores dentro de la serie recibida.
 * Sin 14 días de datos no hay comparación: no se inventa una tendencia.
 */
export function compareLastWeek(series: readonly number[]): WeekComparison | null {
  if (series.length < 14) return null;
  const sum = (values: readonly number[]) => values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0);
  const current = sum(series.slice(-7));
  const previous = sum(series.slice(-14, -7));
  if (previous === 0) return { change: null, current, previous, isNew: current > 0 };
  return { change: ((current - previous) / previous) * 100, current, previous, isNew: false };
}

function Sparkline({ series, tone }: { series: readonly number[]; tone: Tone }) {
  const gradientId = useId().replace(/:/g, "");
  if (series.length < 2) return null;
  const width = 120;
  const height = 36;
  const max = Math.max(...series, 1);
  const step = width / (series.length - 1);
  const points = series.map((value, index) => [index * step, height - 3 - (Math.max(0, value) / max) * (height - 6)] as const);
  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width} ${height} L0 ${height} Z`;
  const [lastX, lastY] = points[points.length - 1];
  const color = TONE[tone];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-9 w-[7.5rem] shrink-0 overflow-visible" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color.fill} stopOpacity="0.35" />
          <stop offset="1" stopColor={color.fill} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={color.stroke} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="nexid-sparkline-path" />
      <circle cx={lastX} cy={lastY} r="2.6" fill={color.stroke} />
    </svg>
  );
}

/** Cuenta desde 0 hasta el valor la primera vez; respeta "reducir movimiento". */
function useCountUp(target: number | null) {
  const [shown, setShown] = useState(target);
  const started = useRef(false);
  useEffect(() => {
    if (target === null) { setShown(null); return; }
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (started.current || reduce || target === 0) { setShown(target); started.current = true; return; }
    started.current = true;
    const duration = 700;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setShown(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

export function TrendStatCard({
  label,
  value,
  numericValue,
  delta,
  tone = "default",
  series = [],
  higherIsBetter = true,
}: {
  label: string;
  value: string;
  numericValue?: number | null;
  delta?: string;
  tone?: Tone;
  series?: readonly number[];
  higherIsBetter?: boolean;
}) {
  const counted = useCountUp(typeof numericValue === "number" && Number.isFinite(numericValue) ? numericValue : null);
  const display = counted !== null && typeof numericValue === "number" ? counted.toLocaleString("es-AR") : value;
  const comparison = compareLastWeek(series);
  const color = TONE[tone];

  let comparisonNode: ReactNode = null;
  if (comparison) {
    if (comparison.change === null) {
      comparisonNode = comparison.isNew ? <span className="text-slate-300">Nuevo en los últimos 7 días</span> : null;
    } else {
      const rounded = Math.round(comparison.change);
      const up = rounded > 0;
      const flat = rounded === 0;
      const good = flat ? null : up === higherIsBetter;
      const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
      comparisonNode = (
        <span className={`inline-flex items-center gap-1 font-bold ${good === null ? "text-slate-300" : good ? "text-emerald-300" : "text-rose-300"}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {flat ? "Sin cambios" : `${up ? "+" : ""}${rounded}%`}
          <span className="font-normal text-slate-500">vs. 7 días anteriores</span>
        </span>
      );
    }
  }

  return (
    <div className="nexid-trend-card relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 p-5">
      <div className="text-[11px] uppercase tracking-[0.16em] text-slate-400">{label}</div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className={`text-3xl font-bold tabular-nums ${color.text}`}>{display}</div>
        <Sparkline series={series} tone={tone} />
      </div>
      {comparisonNode ? <div className="mt-2 text-xs">{comparisonNode}</div> : null}
      {delta ? <div className="mt-1.5 text-xs text-slate-500">{delta}</div> : null}
    </div>
  );
}
