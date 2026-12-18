// Lectura de una campaña de premios: embudo tap → premio → canje y actividad diaria. Puro, para poder probarlo.
export type PrizeDailyPoint = { d: string; taps: number; won: number; redeemed: number };
export type PrizeFunnel = {
  steps: Array<{ key: "taps" | "won" | "redeemed"; label: string; value: number; share: number; rate: number | null; rateLabel: string | null }>;
  pending: number;
};

/** share: ancho de la barra respecto de los taps; rate: conversión respecto del paso anterior (null si no hay base). */
export function prizeFunnel(stats: { claims: number; won: number; redeemed: number }): PrizeFunnel {
  const taps = Math.max(0, stats.claims), won = Math.min(taps, Math.max(0, stats.won)), redeemed = Math.min(won, Math.max(0, stats.redeemed));
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);
  return {
    steps: [
      { key: "taps", label: "Botellas tocadas", value: taps, share: taps ? 1 : 0, rate: null, rateLabel: null },
      { key: "won", label: "Con premio", value: won, share: taps ? won / taps : 0, rate: pct(won, taps), rateLabel: "de las tocadas" },
      { key: "redeemed", label: "Canjeados", value: redeemed, share: taps ? redeemed / taps : 0, rate: pct(redeemed, won), rateLabel: "de los premios" },
    ],
    pending: won - redeemed,
  };
}

export function sanitizeDaily(raw: unknown): PrizeDailyPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((p) => p && typeof p === "object" && /^\d{4}-\d{2}-\d{2}$/.test(String((p as any).d))).slice(-60)
    .map((p: any) => ({ d: String(p.d), taps: Math.max(0, Number(p.taps) || 0), won: Math.max(0, Number(p.won) || 0), redeemed: Math.max(0, Number(p.redeemed) || 0) }));
}

/** Barras del gráfico diario: alto relativo al día con más taps. */
export function dailyBars(daily: PrizeDailyPoint[], height = 56) {
  const peak = Math.max(1, ...daily.map((p) => p.taps));
  const total = daily.reduce((n, p) => n + p.taps, 0);
  const best = daily.reduce<PrizeDailyPoint | null>((b, p) => (p.taps > (b?.taps ?? 0) ? p : b), null);
  return { peak, total, best, bars: daily.map((p) => ({ ...p, h: p.taps ? Math.max(3, Math.round((p.taps / peak) * height)) : 0, hw: p.won ? Math.max(3, Math.round((p.won / peak) * height)) : 0 })) };
}

export function shortDay(d: string) {
  const [, m, day] = d.split("-");
  return `${Number(day)}/${Number(m)}`;
}

export type PrizeClaimRow = { at: string; unit: string; status: "pending" | "redeemed"; redeemedAt: string | null; code: string };
export function sanitizeClaims(raw: unknown): PrizeClaimRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r) => r && typeof r === "object" && Number.isFinite(Date.parse(String((r as any).at)))).slice(0, 12)
    .map((r: any) => ({ at: String(r.at), unit: String(r.unit || "···").slice(0, 12), status: r.status === "redeemed" ? "redeemed" : "pending", redeemedAt: Number.isFinite(Date.parse(String(r.redeemedAt))) ? String(r.redeemedAt) : null, code: String(r.code || "···").slice(0, 16) }));
}
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
