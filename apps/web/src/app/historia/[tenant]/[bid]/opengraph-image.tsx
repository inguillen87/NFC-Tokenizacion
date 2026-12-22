import { ImageResponse } from "next/og";
import { chartGeometry, formatNumber, journeyTotals, smoothestMetric } from "../../../../lib/product-journey";
import { loadPublicJourney } from "../../../../lib/product-journey-load";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Historia del producto · nexID";

const LABELS = {
  es: { eyebrow: "HISTORIA DEL PRODUCTO", days: "días del origen al estante", readings: "lecturas de sensores", range: "en rango objetivo", stages: "etapas", fallback: "Historia del producto" },
  en: { eyebrow: "PRODUCT STORY", days: "days from origin to shelf", readings: "sensor readings", range: "within target", stages: "stages", fallback: "Product story" },
  pt: { eyebrow: "HISTÓRIA DO PRODUTO", days: "dias da origem à prateleira", readings: "leituras de sensores", range: "na faixa alvo", stages: "etapas", fallback: "História do produto" },
} as const;

// Imagen que aparece al compartir el enlace: título, empresa, totales y la curva de un sensor real de la historia.
export default async function Image({ params }: { params: Promise<{ tenant: string; bid: string }> }) {
  const { tenant, bid } = await params;
  const data = await loadPublicJourney(decodeURIComponent(tenant), decodeURIComponent(bid));
  const lang = data?.journey.lang ?? "es";
  const c = LABELS[lang];
  const totals = data ? journeyTotals(data.journey.stages) : null;
  const metric = data ? smoothestMetric(data.journey.stages) : null;
  const g = metric ? chartGeometry(metric, 1104, 150, 8) : null;
  const product = data ? [data.product.name, data.product.vintage].filter(Boolean).join(" · ") : "";
  const title = (data?.journey.title || product || c.fallback).slice(0, 60);
  const tiles: Array<[string, string]> = [];
  if (totals?.days) tiles.push([formatNumber(totals.days, lang, 0), c.days]);
  if (totals?.readings) tiles.push([formatNumber(totals.readings, lang, 0), c.readings]);
  if (totals && totals.inRangePct !== null) tiles.push([`${totals.inRangePct}%`, c.range]);
  if (data && tiles.length < 3) tiles.push([String(data.journey.stages.length), c.stages]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "52px 48px 0", color: "#fff", background: "linear-gradient(135deg,#2a0d14 0%,#0d0709 55%,#170b0f 100%)", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24, letterSpacing: 6, color: "#fbbf24", fontWeight: 800 }}>
          <span>{`${c.eyebrow}${data ? ` · ${data.tenantName.toUpperCase().slice(0, 34)}` : ""}`}</span>
          <span style={{ letterSpacing: 0, color: "#fff", fontSize: 30 }}>nexID</span>
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: title.length > 34 ? 68 : 86, fontWeight: 900, letterSpacing: -2, lineHeight: 1.05 }}>{title}</div>
        {product && product !== title ? <div style={{ display: "flex", marginTop: 12, fontSize: 32, color: "#e7d7c9" }}>{product.slice(0, 60)}</div> : null}
        <div style={{ display: "flex", gap: 18, marginTop: 30 }}>
          {tiles.slice(0, 3).map(([value, label]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", flex: 1, padding: "18px 24px", borderRadius: 24, border: "1px solid rgba(251,191,36,.35)", background: "rgba(251,191,36,.1)" }}>
              <span style={{ fontSize: 58, fontWeight: 900, lineHeight: 1 }}>{value}</span>
              <span style={{ fontSize: 22, color: "#e7d7c9", marginTop: 6 }}>{label}</span>
            </div>
          ))}
        </div>
        {g ? (
          <svg width="1104" height="150" viewBox="0 0 1104 150" style={{ marginTop: "auto" }}>
            <path d={g.area} fill="rgba(251,191,36,.22)" />
            <path d={g.line} fill="none" stroke="#fbbf24" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        ) : null}
      </div>
    ),
    size,
  );
}
