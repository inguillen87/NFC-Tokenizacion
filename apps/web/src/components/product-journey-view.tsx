import styles from "./product-journey-view.module.css";
import { JOURNEY_COPY, STAGE_EMOJI, formatRange, journeyTotals, type JourneyLocale, type JourneyPayload } from "../lib/product-journey";
import { ProductJourneyTasting } from "./product-journey-tasting";
import { ProductJourneyRoute } from "./product-journey-route";
import { ProductJourneyChart } from "./product-journey-chart";
import { JourneyCountUp, JourneyRail, JourneyShare } from "./product-journey-motion";

export function ProductJourneyView({ data, locale, basePath, elabelPath }: { data: JourneyPayload; locale: JourneyLocale; basePath: string; elabelPath: string | null }) {
  const c = JOURNEY_COPY[locale];
  const product = [data.product.name, data.product.vintage ? String(data.product.vintage) : null].filter(Boolean).join(" · ");
  const hasDemo = data.journey.stages.some((s) => s.source === "simulated");
  const totals = journeyTotals(data.journey.stages);
  const stageId = (key: string) => `etapa-${key}`;
  return (
    <main className={styles.page} lang={locale} data-reading-progress="">
      <div className={styles.wrap}>
        <div className={styles.topbar}>
          <JourneyShare title={`${data.journey.title || c.defaultTitle} · ${data.tenantName}`} locale={locale} />
          <nav className={styles.langs} aria-label="Idioma">
            {(["es", "en", "pt"] as const).map((code) => <a key={code} className={styles.lang} href={`${basePath}?lang=${code}`} hrefLang={code} aria-current={code === locale ? "true" : undefined}>{code}</a>)}
          </nav>
        </div>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>{c.eyebrow} · {data.tenantName}</p>
          <h1 className={styles.title}>{data.journey.title || c.defaultTitle}</h1>
          <p className={styles.sub}>{product ? `${product} · ` : ""}{data.journey.stages.length} {c.stages}</p>
          {totals.readings > 0 ? (
            <dl className={styles.totals}>
              {totals.days ? <div className={styles.total}><dt>{c.totalDays}</dt><dd><JourneyCountUp value={totals.days} locale={locale} /></dd></div> : null}
              <div className={styles.total}><dt>{c.totalReadings}</dt><dd><JourneyCountUp value={totals.readings} locale={locale} /></dd></div>
              <div className={styles.total}><dt>{c.totalMonitored}</dt><dd><JourneyCountUp value={totals.monitored} locale={locale} /></dd></div>
              {totals.inRangePct !== null ? <div className={styles.total}><dt>{c.totalInRange}</dt><dd><JourneyCountUp value={totals.inRangePct} locale={locale} suffix="%" /></dd></div> : null}
            </dl>
          ) : null}
          <ProductJourneyRoute stages={data.journey.stages} locale={locale} />
        </header>
        <JourneyRail navLabel={c.jump} items={data.journey.stages.map((s) => ({ id: stageId(s.key), emoji: STAGE_EMOJI[s.icon] || "•", title: s.title }))}>
          {data.journey.stages.map((stage) => {
            const when = formatRange(stage.startedAt, stage.endedAt, locale);
            return (
              <li key={stage.key} id={stageId(stage.key)} className={styles.stage}>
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
                  {stage.metrics.length ? <div className={styles.metrics}>{stage.metrics.map((m) => <ProductJourneyChart key={m.key} metric={m} locale={locale} />)}</div> : null}
                </article>
              </li>
            );
          })}
        </JourneyRail>
        <ProductJourneyTasting tasting={data.journey.tasting} locale={locale} />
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
    <main className={styles.page} lang={locale} data-reading-progress=""><div className={styles.wrap}><header className={styles.hero}><h1 className={styles.title}>{c.notFound}</h1><p className={styles.sub}>{c.notFoundBody}</p></header></div></main>
  );
}
