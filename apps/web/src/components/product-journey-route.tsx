import styles from "./product-journey-view.module.css";
import { STAGE_EMOJI, formatNumber, type JourneyLocale, type JourneyStage } from "../lib/product-journey";
import { routeGeometry } from "../lib/journey-route";
import { WORLD_RINGS } from "../lib/world-outline";

const COPY = {
  es: { title: "El recorrido", km: "km en línea recta", stops: "paradas", note: "Mapa de referencia: une los lugares declarados, no es el camino exacto." },
  en: { title: "The route", km: "km as the crow flies", stops: "stops", note: "Reference map: it links the declared places, not the exact road." },
  pt: { title: "O percurso", km: "km em linha reta", stops: "paradas", note: "Mapa de referência: liga os lugares declarados, não é o caminho exato." },
} as const;

/** Mapa SVG del recorrido, dibujado en el servidor: sin teselas, sin librerías y sin pedidos a terceros. */
export function ProductJourneyRoute({ stages, locale }: { stages: JourneyStage[]; locale: JourneyLocale }) {
  const g = routeGeometry(stages, WORLD_RINGS);
  if (!g) return null;
  const c = COPY[locale];
  return (
    <figure className={styles.route}>
      <figcaption className={styles.routeHead}><span>{c.title}</span><span>{g.stops.length} {c.stops} · ≈ {formatNumber(g.km, locale, 0)} {c.km}</span></figcaption>
      <svg className={styles.routeMap} viewBox={`0 0 ${g.width} ${g.height}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${c.title}: ${g.stops.map((s) => s.label).join(" → ")}`}>
        <path className={styles.routeLand} d={g.land} />
        <path className={styles.routeGhost} d={g.route} />
        <path id="journey-route-line" className={styles.routeLine} d={g.route} pathLength={1} />
        <circle className={styles.routeTraveler} r="4.5"><animateMotion dur="5s" begin="1.6s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.2 1"><mpath href="#journey-route-line" /></animateMotion></circle>
        {g.stops.map((s, i) => (
          <g key={i} className={styles.routeStop} style={{ animationDelay: `${300 + i * 900}ms` }} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`}>
            <circle className={styles.routeHalo} r="15" /><circle className={styles.routeDot} r="11" />
            <text className={styles.routeNum} textAnchor="middle" dy="3.6">{s.n}</text>
          </g>
        ))}
      </svg>
      <ol className={styles.routeLegend}>
        {g.stops.map((s, i) => <li key={i}><b>{s.n}</b><span aria-hidden="true">{s.icons.map((icon) => STAGE_EMOJI[icon] || "•").join(" ")}</span><span className={styles.routeLabel}>{s.label}</span></li>)}
      </ol>
      <p className={styles.routeNote}>{c.note}</p>
    </figure>
  );
}
