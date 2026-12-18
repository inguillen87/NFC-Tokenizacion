import styles from "./product-journey-view.module.css";
import { formatNumber, radarGeometry, type JourneyLocale, type JourneyTasting } from "../lib/product-journey";

const COPY = {
  es: { eyebrow: "En la copa", title: "Cata y servicio", declared: "Declarado por la empresa", profile: "Perfil", aromas: "Aromas", pairings: "Va bien con", temp: "Servir a", decant: "Decantar", minutes: "min", noDecant: "No hace falta", until: "Disfrutalo hasta", of5: "de 5" },
  en: { eyebrow: "In the glass", title: "Tasting and serving", declared: "Declared by the company", profile: "Profile", aromas: "Aromas", pairings: "Pairs well with", temp: "Serve at", decant: "Decant", minutes: "min", noDecant: "Not needed", until: "Enjoy until", of5: "out of 5" },
  pt: { eyebrow: "Na taça", title: "Degustação e serviço", declared: "Declarado pela empresa", profile: "Perfil", aromas: "Aromas", pairings: "Combina com", temp: "Servir a", decant: "Decantar", minutes: "min", noDecant: "Não precisa", until: "Aproveite até", of5: "de 5" },
} as const;

/** Ficha de cata: radar del perfil, aromas, maridajes y servicio. Todo es declaración de la empresa y así se rotula. */
export function ProductJourneyTasting({ tasting, locale }: { tasting: JourneyTasting | null; locale: JourneyLocale }) {
  if (!tasting) return null;
  const c = COPY[locale];
  const g = tasting.profile.length ? radarGeometry(tasting.profile) : null;
  const service: Array<{ k: string; v: string; icon: string }> = [];
  if (tasting.serveTempC) service.push({ k: c.temp, v: `${formatNumber(tasting.serveTempC.min, locale)}–${formatNumber(tasting.serveTempC.max, locale)} °C`, icon: "🌡️" });
  if (tasting.decantMinutes !== null) service.push({ k: c.decant, v: tasting.decantMinutes > 0 ? `${tasting.decantMinutes} ${c.minutes}` : c.noDecant, icon: "⏳" });
  if (tasting.drinkUntil !== null) service.push({ k: c.until, v: String(tasting.drinkUntil), icon: "📅" });
  return (
    <section className={styles.tasting} aria-labelledby="journey-tasting-title">
      <div className={styles.tastingHead}>
        <div><p className={styles.eyebrow}>{c.eyebrow}</p><h2 id="journey-tasting-title" className={styles.tastingTitle}>{c.title}</h2></div>
        <span className={`${styles.badge} ${styles.declared}`}>{c.declared}</span>
      </div>
      {tasting.note ? <p className={styles.tastingNote}>{tasting.note}</p> : null}
      <div className={styles.tastingGrid}>
        {g ? (
          <figure className={styles.radarBox}>
            <svg className={styles.radar} viewBox={`0 0 ${g.size} ${g.size}`} role="img" aria-label={`${c.profile}: ${tasting.profile.map((p) => `${p.label} ${formatNumber(p.value, locale)} ${c.of5}`).join(", ")}`}>
              {g.rings.map((ring, i) => <polygon key={i} className={styles.radarRing} points={ring} />)}
              {g.axes.map((a, i) => <line key={i} className={styles.radarAxis} x1={g.center} y1={g.center} x2={a.x2} y2={a.y2} />)}
              <g className={styles.radarGrow}>
                <polygon className={styles.radarShape} points={g.shape} />
                {g.axes.map((a, i) => <circle key={i} className={styles.radarDot} cx={a.dx} cy={a.dy} r="3.2" />)}
              </g>
              {g.axes.map((a, i) => <text key={i} className={styles.radarLabel} x={a.lx} y={a.ly} textAnchor={a.anchor} dominantBaseline="middle">{a.label}</text>)}
            </svg>
          </figure>
        ) : null}
        <div className={styles.tastingLists}>
          {tasting.aromas.length ? <div><h3 className={styles.tastingSub}>{c.aromas}</h3><ul className={styles.chips}>{tasting.aromas.map((a, i) => <li key={a} style={{ animationDelay: `${i * 70}ms` }}>{a}</li>)}</ul></div> : null}
          {tasting.pairings.length ? <div><h3 className={styles.tastingSub}>{c.pairings}</h3><ul className={`${styles.chips} ${styles.chipsWarm}`}>{tasting.pairings.map((a, i) => <li key={a} style={{ animationDelay: `${i * 70}ms` }}>{a}</li>)}</ul></div> : null}
          {service.length ? <dl className={styles.service}>{service.map((s) => <div key={s.k}><dt><span aria-hidden="true">{s.icon}</span> {s.k}</dt><dd>{s.v}</dd></div>)}</dl> : null}
        </div>
      </div>
    </section>
  );
}
