export const RISK_PERIODS = [
  { days: 1, label: "24 horas" },
  { days: 7, label: "7 días" },
  { days: 30, label: "30 días" },
] as const;

/** Enlace que conserva los demás filtros y mueve sólo el período (hora UTC, igual que el formulario). */
export function riskPeriodHref(filters: Readonly<Record<string, string>>, days: number, now: Date): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value && key !== "from" && key !== "to") params.set(key, value);
  params.set("from", new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 16));
  params.set("to", now.toISOString().slice(0, 16));
  return `/risk-analytics?${params.toString()}`;
}

/** Cantidad de días si el período elegido coincide con uno de los atajos. */
export function riskPeriodDays(from: string, to: string): number | null {
  const span = (Date.parse(`${to.slice(0, 16)}Z`) - Date.parse(`${from.slice(0, 16)}Z`)) / 86_400_000;
  return RISK_PERIODS.find((period) => period.days === span)?.days ?? null;
}
