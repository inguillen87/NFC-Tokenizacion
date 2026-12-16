"use client";
import { useEffect, useState } from "react";
import { useSunLocale } from "./sun-locale-provider";
import { STAGE_EMOJI } from "../../lib/product-journey";
import styles from "./journey-link.module.css";

const copy = {
  "es-AR": { title: "Del viñedo a tu copa", sub: "Mirá cada etapa de este lote con sus sensores", sensors: "sensores" },
  en: { title: "From vineyard to glass", sub: "See every stage of this batch with its sensors", sensors: "sensors" },
  "pt-BR": { title: "Do vinhedo à sua taça", sub: "Veja cada etapa deste lote com seus sensores", sensors: "sensores" },
} as const;

/** Acceso a la historia del lote, solo si la empresa la publicó. */
export function JourneyLink({ tenant, bid, enabled }: { tenant: string; bid: string; enabled: boolean }) {
  const { locale } = useSunLocale();
  const [data, setData] = useState<{ path: string; stages: Array<{ icon: string; title: string }>; sensors: number } | null>(null);
  useEffect(() => {
    setData(null);
    if (!enabled || !tenant || !bid) return;
    const controller = new AbortController();
    fetch("/api/journey?" + new URLSearchParams({ tenant, bid }), { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => { if (b?.ok && b.published && typeof b.path === "string" && b.path.startsWith("/historia/")) setData({ path: b.path, stages: Array.isArray(b.stages) ? b.stages : [], sensors: Number(b.sensors) || 0 }); })
      .catch(() => undefined);
    return () => controller.abort();
  }, [tenant, bid, enabled]);
  if (!data) return null;
  const c = copy[locale] ?? copy["es-AR"];
  const lang = locale === "en" ? "en" : locale === "pt-BR" ? "pt" : "es";
  return (
    <a className={styles.link} href={`${data.path}?lang=${lang}`} data-testid="journey-link">
      <span className={styles.top}><span className={styles.title}>{c.title}</span>{data.sensors ? <span className={styles.chip}>{data.sensors} {c.sensors}</span> : null}</span>
      <span className={styles.steps} aria-hidden="true">{data.stages.map((s, i) => <span key={i} className={styles.step} title={s.title}>{STAGE_EMOJI[s.icon] || "•"}</span>)}</span>
      <p className={styles.sub}>{c.sub} →</p>
    </a>
  );
}
