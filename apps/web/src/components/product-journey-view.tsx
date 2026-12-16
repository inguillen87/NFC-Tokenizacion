import styles from "./product-journey-view.module.css";
import { JOURNEY_COPY, STAGE_EMOJI, chartGeometry, formatNumber, formatRange, metricStats, type JourneyLocale, type JourneyMetric, type JourneyPayload } from "../lib/product-journey";

function MetricChart({ metric, locale, id }: { metric: JourneyMetric; locale: JourneyLocale; id: string }) {
  const c = JOURNEY_COPY[locale];
  const g = chartGeometry(metric);
  const s = metricStats(metric);
  const label = `${metric.label}: ${c.min} ${formatNumber(s.min, locale)} ${metric.unit}, ${c.avg} ${formatNumber(s.avg, locale)} ${metric.unit}, ${c.max} ${formatNumber(s.max, locale)} ${metric.unit}`;
  return (
    <div className={styles.metric}>
      <div className={styles.metricHead}>
        <span className={styles.metricLabel}>{metric.label}</span>
        {s.goalReached !== null
          ? <span className={styles.inRange} data-miss={s.goalReached ? undefined : "true"}>{s.goalReached ? "✓ " + c.goalReached : c.goalMissed} · {c.final} {formatNumber(s.last, locale)}{metric.unit}</span>
          : s.inRange !== null ? <span className={styles.inRange}>{s.inRange}% {c.inRange}</span> : <span>{s.count} {c.readings}</span>}
      </div>
      <svg className={styles.chart} viewBox={`0 0 ${g.width} ${g.height}`} preserveAspectRatio="none" role="img" aria-label={label}>
        <defs>
          <linearGradient id={`fill-${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#fbbf24" stopOpacity=".35" /><stop offset="100%" stopColor="#fbbf24" stopOpacity="0" /></linearGradient>
        </defs>
        {g.band ? <rect className={styles.band} x="0" y={g.band.y} width={g.width} height={g.band.h}><title>{c.target}: {metric.target!.min}–{metric.target!.max} {metric.unit}</title></rect> : null}
        <path d={g.area} fill={`url(#fill-${id})`} opacity=".9" />
        <path className={styles.line} d={g.line} vectorEffect="non-scaling-stroke" />
        <circle className={styles.last} cx={g.last.x} cy={g.last.y} r="3.5" />
      </svg>
      <div className={styles.stats}>
        <span>{c.min} {formatNumber(s.min, locale)}{metric.unit}</span>
        <span>{c.avg} {formatNumber(s.avg, locale)}{metric.unit}</span>
        <span>{c.max} {formatNumber(s.max, locale)}{metric.unit}</span>
      </div>
    </div>
  );
}

export function ProductJourneyView({ data, locale, basePath, elabelPath }: { data: JourneyPayload; locale: JourneyLocale; basePath: string; elabelPath: string | null }) {
  const c = JOURNEY_COPY[locale];
  const product = [data.product.name, data.product.vintage ? String(data.product.vintage) : null].filter(Boolean).join(" · ");
  const hasDemo = data.journey.stages.some((s) => s.source === "simulated");
  return (
    <main className={styles.page} lang={locale}>
      <div className={styles.wrap}>
        <nav className={styles.langs} aria-label="Idioma">
          {(["es", "en", "pt"] as const).map((code) => <a key={code} className={styles.lang} href={`${basePath}?lang=${code}`} hrefLang={code} aria-current={code === locale ? "true" : undefined}>{code}</a>)}
        </nav>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>{c.eyebrow} · {data.tenantName}</p>
          <h1 className={styles.title}>{data.journey.title || c.defaultTitle}</h1>
          <p className={styles.sub}>{product ? `${product} · ` : ""}{data.journey.stages.length} {c.stages}</p>
        </header>
        <ol className={styles.rail}>
          {data.journey.stages.map((stage, index) => {
            const when = formatRange(stage.startedAt, stage.endedAt, locale);
            return (
              <li key={stage.key} className={styles.stage} style={{ animationDelay: `${Math.min(index, 8) * 90}ms` }}>
                <span className={styles.dot} aria-hidden="true">{STAGE_EMOJI[stage.icon] || "•"}</span>
                <article className={styles.card}>
                  <div className={styles.head}>
                    <h2 className={styles.stageTitle}>{stage.title}</h2>
                    <span className={`${styles.badge} ${styles[stage.source]}`}>{c.source[stage.source]}</span>
                  </div>
                  <p className={styles.meta}>
                    {[stage.place, when].filter(Boolean).join(" · ")}
                    {stage.lat !== null && stage.lng !== null ? <> · <a href={`https://www.google.com/maps?q=${stage.lat},${stage.lng}`} target="_blank" rel="noreferrer">{c.map}</a></> : null}
                    {stage.device ? <> · {c.device}: {stage.device}</> : null}
                  </p>
                  {stage.summary ? <p className={styles.summary}>{stage.summary}</p> : null}
                  {stage.facts.length ? <div className={styles.facts}>{stage.facts.map((f) => <span key={f.label} className={styles.fact}><b>{f.label}</b>{f.value}</span>)}</div> : null}
                  {stage.metrics.length ? <div className={styles.metrics}>{stage.metrics.map((m) => <MetricChart key={m.key} metric={m} locale={locale} id={`${stage.key}-${m.key}`} />)}</div> : null}
                </article>
              </li>
            );
          })}
        </ol>
        <footer className={styles.foot}>
          {hasDemo ? <p>{c.demoNote}</p> : null}
          <p>{c.privacy}</p>
          {elabelPath ? <a className={styles.cta} href={`${elabelPath}?lang=${locale}`}>{c.passportCta}</a> : null}
          <p>nexID</p>
        </footer>
      </div>
    </main>
  );
}

export function ProductJourneyUnavailable({ locale }: { locale: JourneyLocale }) {
  const c = JOURNEY_COPY[locale];
  return (
    <main className={styles.page} lang={locale}><div className={styles.wrap}><header className={styles.hero}><h1 className={styles.title}>{c.notFound}</h1><p className={styles.sub}>{c.notFoundBody}</p></header></div></main>
  );
}
