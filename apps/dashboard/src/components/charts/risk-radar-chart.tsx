"use client";

import { ChartEmptyState } from "./chart-utils";

export type RiskRadarPoint = { label: string; value: number; max: number };

// A "traffic light" per risk dimension. It replaced a polar radar: with few reads most
// axes sat at zero and the radar collapsed into a stray line that communicated nothing.
function tone(score: number) {
  if (score >= 30) return { bar: "#f43f5e", text: "text-rose-300", label: "Alto" };
  if (score >= 10) return { bar: "#f59e0b", text: "text-amber-300", label: "Medio" };
  if (score > 0) return { bar: "#14b8a6", text: "text-teal-300", label: "Bajo" };
  return { bar: "#64748b", text: "text-slate-400", label: "Sin señales" };
}

export function RiskRadarChart({ data, onSelectCategory }: { data: RiskRadarPoint[]; onSelectCategory?: (label: string) => void }) {
  const normalized = data.map((item) => ({ ...item, score: Math.max(0, Math.min(100, (item.value / Math.max(item.max, 1)) * 100)) }));
  return (
    <div className="min-h-72" role="group" aria-label="Semáforo de riesgo por dimensión">
      {!normalized.length ? <ChartEmptyState message="Sin dimensiones de riesgo para mostrar." /> : (
        <ul className="grid gap-3">
          {normalized.map((item) => {
            const t = tone(item.score);
            return (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={() => onSelectCategory?.(item.label)}
                  title={`Filtrar el feed por ${item.label.toLowerCase()}`}
                  className="group w-full rounded-xl border border-white/5 bg-slate-950/30 p-3 text-left transition hover:border-cyan-300/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-bold text-slate-200">{item.label}</span>
                    <span className={`text-xs font-black ${t.text}`}>
                      {t.label} · <span className="tabular-nums">{item.value}</span>
                      <span className="font-semibold text-slate-500"> / {item.max}</span>
                    </span>
                  </span>
                  <span className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-800/70" aria-hidden="true">
                    <span
                      className="block h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none"
                      style={{ width: `${Math.max(item.score, item.value > 0 ? 4 : 0)}%`, background: t.bar }}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
