"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Charts of the live CRM, split out so the chart library loads after the CRM is
// interactive (executive-realtime-crm imports these with next/dynamic).

const tooltipStyle = {
  backgroundColor: "var(--dashboard-chart-tooltip-bg)",
  border: "1px solid var(--dashboard-chart-tooltip-border)",
  borderRadius: "10px",
  color: "var(--dashboard-chart-tooltip-text)",
  fontSize: "12px",
};

export function CrmSparklineChart({ data, color, dataKey }: { data: Array<Record<string, number | string>>; color: string; dataKey: string }) {
  const gradientId = `crm-spark-${dataKey}-${color.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotoneX" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#${gradientId})`} dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CrmVelocityChart({ data }: { data: Array<Record<string, number | string>> }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -22, bottom: 0 }}>
        <defs>
          <linearGradient id="execTaps" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--crm-chart-cyan)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--crm-chart-cyan)" stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(148,163,184,.1)" vertical={false} />
        <XAxis dataKey="label" stroke="var(--crm-muted)" fontSize={10} tickLine={false} axisLine={false} />
        <YAxis stroke="var(--crm-muted)" fontSize={10} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="taps" stroke="var(--crm-chart-cyan)" strokeWidth={2} fill="url(#execTaps)" dot={{ r: 2, fill: "var(--crm-chart-cyan)" }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
