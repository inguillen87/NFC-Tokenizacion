"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartEmptyState, tooltipStyle, useReducedMotion } from "./chart-utils";

function formatDayTick(day: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ""));
  if (!match) return String(day || "");
  const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return `${Number(match[3])} ${months[Number(match[2]) - 1] ?? ""}`.trim();
}

export type TapVelocityPoint = { day: string; scans: number; duplicates: number; tamper: number; valid?: number };

const SERIES = [
  { key: "scans", label: "Lecturas", color: "#06b6d4" },
  { key: "duplicates", label: "Posibles copias", color: "#f59e0b" },
  { key: "tamper", label: "Manipulación", color: "#ef4444" },
] as const;

/**
 * Days without reads become explicit zeros, so a line never "travels" across empty days
 * (two reads twelve days apart used to draw a straight ramp between them).
 */
export function densifyDailySeries(data: TapVelocityPoint[], maxDays = 120): TapVelocityPoint[] {
  const parsed = data
    .map((point) => ({ point, time: Date.parse(`${point.day}T00:00:00Z`) }))
    .filter((entry) => Number.isFinite(entry.time))
    .sort((a, b) => a.time - b.time);
  if (parsed.length !== data.length || parsed.length < 2) return data;
  const dayMs = 86_400_000;
  const first = parsed[0].time;
  const last = parsed[parsed.length - 1].time;
  const span = Math.round((last - first) / dayMs) + 1;
  if (span > maxDays) return parsed.map((entry) => entry.point);
  const byDay = new Map(parsed.map((entry) => [entry.point.day, entry.point]));
  return Array.from({ length: span }, (_, index) => {
    const day = new Date(first + index * dayMs).toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, scans: 0, duplicates: 0, tamper: 0, valid: 0 };
  });
}

export function TapVelocityChart({
  data,
  onSelectDay,
}: {
  data: TapVelocityPoint[];
  onSelectDay?: (day: string) => void;
}) {
  const reducedMotion = useReducedMotion();
  const series = densifyDailySeries(data);
  const totals = SERIES.map((item) => series.reduce((sum, point) => sum + Number(point[item.key] || 0), 0));
  const showDots = series.length <= 45;

  return (
    <div className="flex h-72 flex-col" aria-label={`Tendencia diaria: ${SERIES.map((item, index) => `${totals[index]} ${item.label.toLowerCase()}`).join(", ")}`} role="img">
      {data.length ? (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-400" aria-hidden="true">
          {SERIES.map((item, index) => (
            <li key={item.key} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
              {item.label} <b className="tabular-nums text-slate-300">{totals[index]}</b>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="min-h-0 flex-1">
      {!data.length ? <ChartEmptyState message="Sin eventos para tendencia de taps en el rango seleccionado." /> : (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} onClick={(state) => {
          const active = state?.activePayload?.[0]?.payload as TapVelocityPoint | undefined;
          if (active?.day) onSelectDay?.(active.day);
        }}>
          <defs>
            <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.24}/>
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0}/>
            </linearGradient>
            <linearGradient id="colorDuplicates" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.18}/>
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0}/>
            </linearGradient>
            <linearGradient id="colorTamper" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.16}/>
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0}/>
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.03)" vertical={false} />
          <XAxis 
            dataKey="day" 
            tickFormatter={formatDayTick}
            stroke="#64748b" 
            fontSize={10} 
            tickLine={false} 
            axisLine={false} 
            dy={8}
          />
          <YAxis 
            allowDecimals={false}
            stroke="#64748b" 
            fontSize={10} 
            tickLine={false} 
            axisLine={false} 
            dx={-8}
          />
          <Tooltip
            formatter={(value, name) => [value, SERIES.find((item) => item.key === name)?.label ?? name]}
            labelFormatter={(label) => formatDayTick(String(label))} 
            contentStyle={tooltipStyle} 
            cursor={{ stroke: "rgba(255,255,255,0.05)", strokeWidth: 1.5 }}
          />
          <Area 
            isAnimationActive={!reducedMotion} 
            animationDuration={600} 
            type="monotoneX" 
            dataKey="scans" 
            dot={showDots ? { r: 2.5, strokeWidth: 0, fill: "#06b6d4" } : false}
            stroke="#06b6d4" 
            strokeWidth={2} 
            fill="url(#colorScans)" 
            activeDot={{ r: 5, strokeWidth: 0, fill: "#06b6d4" }}
          />
          <Area 
            isAnimationActive={!reducedMotion} 
            animationDuration={600} 
            type="monotoneX" 
            dataKey="duplicates" 
            dot={showDots ? { r: 2.5, strokeWidth: 0, fill: "#f59e0b" } : false}
            stroke="#f59e0b" 
            strokeWidth={2} 
            fill="url(#colorDuplicates)" 
            activeDot={{ r: 4, strokeWidth: 0, fill: "#f59e0b" }}
          />
          <Area 
            isAnimationActive={!reducedMotion} 
            animationDuration={600} 
            type="monotoneX" 
            dataKey="tamper" 
            dot={showDots ? { r: 2.5, strokeWidth: 0, fill: "#ef4444" } : false}
            stroke="#ef4444" 
            strokeWidth={2} 
            fill="url(#colorTamper)" 
            activeDot={{ r: 4, strokeWidth: 0, fill: "#ef4444" }}
          />
        </AreaChart>
      </ResponsiveContainer>
      )}
      </div>
    </div>
  );
}
