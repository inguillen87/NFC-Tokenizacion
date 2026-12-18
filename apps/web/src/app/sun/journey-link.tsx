"use client";
import { useEffect, useState } from "react";
import { useSunLocale } from "./sun-locale-provider";
import { STAGE_EMOJI } from "../../lib/product-journey";
import styles from "./journey-link.module.css";

const copy = {
  "es-AR": { title: "La historia de este producto", sub: "Mirá cada etapa de este lote con sus sensores", tasting: "cata y servicio", sensors: "sensores", days: "días de historia", readings: "lecturas", inRange: "en rango" },
  en: { title: "The story of this product", sub: "See every stage of this batch with its sensors", tasting: "tasting and serving", sensors: "sensors", days: "days of history", readings: "readings", inRange: "in range" },
  "pt-BR": { title: "A história deste produto", sub: "Veja cada etapa deste lote com seus sensores", tasting: "degustação e serviço", sensors: "sensores", days: "dias de história", readings: "leituras", inRange: "na faixa" },
} as const;

/** Acceso a la historia del lote, solo si la empresa la publicó. */
export function JourneyLink({ tenant, bid, enabled }: { tenant: string; bid: string; enabled: boolean }) {
  const { locale } = useSunLocale();
  const [data, setData] = useState<{ path: string; stages: Array<{ icon: string; title: string }>; sensors: number; title: string | null; tasting: boolean; totals: { days: number | null; readings: number; inRangePct: number | null } | null } | null>(null);
  useEffect(() => {
    setData(null);
    if (!enabled || !tenant || !bid) return;
    const controller = new AbortController();
    fetch("/api/journey?" + new URLSearchParams({ tenant, bid }), { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => { if (b?.ok && b.published && typeof b.path === "string" && b.path.startsWith("/historia/")) setData({ path: b.path, stages: Array.isArray(b.stages) ? b.stages : [], sensors: Number(b.sensors) || 0, title: typeof b.title === "string" && b.title.trim() && b.lang === (locale === "en" ? "en" : locale === "pt-BR" ? "pt" : "es") ? b.title.trim().slice(0, 80) : null, tasting: b.tasting === true, totals: b.totals && typeof b.totals === "object" && Number.isFinite(Number(b.totals.readings)) ? { days: Number.isFinite(Number(b.totals.days)) && b.totals.days !== null ? Number(b.totals.days) : null, readings: Number(b.totals.readings), inRangePct: b.totals.inRangePct === null || !Number.isFinite(Number(b.totals.inRangePct)) ? null : Number(b.totals.inRangePct) } : null }); })
      .catch(() => undefined);
    return () => controller.abort();
  }, [tenant, bid, enabled, locale]);
  if (!data) return null;
  const c = copy[locale] ?? copy["es-AR"];
  const lang = locale === "en" ? "en" : locale === "pt-BR" ? "pt" : "es";
  const n = (v: number) => new Intl.NumberFormat(locale).format(v);
  const t = data.totals;
  return (
    <a className={styles.link} href={`${data.path}?lang=${lang}`} data-testid="journey-link">
      <span className={styles.top}><span className={styles.title}>{data.title || c.title}</span>{data.sensors ? <span className={styles.chip}>{data.sensors} {c.sensors}</span> : null}</span>
      <span className={styles.steps} aria-hidden="true">{data.stages.map((s, i) => <span key={i} className={styles.step} title={s.title} style={{ animationDelay: `${120 + i * 90}ms` }}>{STAGE_EMOJI[s.icon] || "•"}</span>)}</span>
      {t && t.readings > 0 ? (
        <span className={styles.totals}>
          {t.days ? <span className={styles.total}><b>{n(t.days)}</b>{c.days}</span> : null}
          <span className={styles.total}><b>{n(t.readings)}</b>{c.readings}</span>
          {t.inRangePct !== null ? <span className={styles.total}><b>{t.inRangePct}%</b>{c.inRange}</span> : null}
        </span>
      ) : null}
      <p className={styles.sub}>{c.sub}{data.tasting ? ` · ${c.tasting}` : ""} →</p>
    </a>
  );
}
