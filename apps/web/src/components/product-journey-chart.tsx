"use client";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import styles from "./product-journey-view.module.css";
import { JOURNEY_COPY, chartGeometry, formatNumber, formatReadingTime, metricStats, nearestPointIndex, type JourneyLocale, type JourneyMetric } from "../lib/product-journey";

// Gráfico interactivo: se dibuja al entrar en pantalla y muestra cada lectura con el dedo, el mouse o las flechas.
export function ProductJourneyChart({ metric, locale }: { metric: JourneyMetric; locale: JourneyLocale }) {
  const c = JOURNEY_COPY[locale];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = useMemo(() => chartGeometry(metric), [metric]);
  const s = useMemo(() => metricStats(metric), [metric]);
  const xs = useMemo(() => g.points.map((p) => p.x), [g]);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? metric.series.length - 1;
  const point = g.points[shown], reading = metric.series[shown];
  const left = (point.x / g.width) * 100, top = (point.y / g.height) * 100;
  const valueText = `${formatReadingTime(reading.t, locale)}: ${formatNumber(reading.v, locale)}${metric.unit}${point.out ? ` (${c.outOfRange})` : ""}`;

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setActive(nearestPointIndex(xs, ((e.clientX - box.left) / Math.max(1, box.width)) * g.width));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = metric.series.length - 1, step = e.shiftKey ? 10 : 1;
    const next = e.key === "ArrowLeft" ? Math.max(0, shown - step) : e.key === "ArrowRight" ? Math.min(last, shown + step) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault(); setActive(next);
  };

  return (
    <div className={styles.metric} ref={ref}>
      <div className={styles.metricHead}>
        <span className={styles.metricLabel}>{metric.label}</span>
        {s.goalReached !== null
          ? <span className={styles.inRange} data-miss={s.goalReached ? undefined : "true"}>{s.goalReached ? "✓ " + c.goalReached : c.goalMissed} · {c.final} {formatNumber(s.last, locale)}{metric.unit}</span>
          : s.inRange !== null ? <span className={styles.inRange}>{s.inRange}% {c.inRange}</span> : <span>{s.count} {c.readings}</span>}
      </div>
      <div className={styles.plot} role="slider" tabIndex={0} aria-label={`${metric.label}. ${c.explore}`} aria-valuemin={0} aria-valuemax={metric.series.length - 1} aria-valuenow={shown} aria-valuetext={valueText}
        onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)} onKeyDown={key}>
        <svg className={styles.chart} viewBox={`0 0 ${g.width} ${g.height}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`f${uid}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#fbbf24" stopOpacity=".38" /><stop offset="100%" stopColor="#fbbf24" stopOpacity="0" /></linearGradient>
            <clipPath id={`c${uid}`}><motion.rect x="0" y="0" height={g.height} initial={false} animate={{ width: inView || reduce ? g.width : 0 }} transition={{ duration: reduce ? 0 : 1.5, ease: [0.2, 0.8, 0.2, 1] }} /></clipPath>
          </defs>
          {g.band ? <rect className={styles.band} x="0" y={g.band.y} width={g.width} height={g.band.h} /> : null}
          <g clipPath={`url(#c${uid})`}>
            <path d={g.area} fill={`url(#f${uid})`} />
            <path className={styles.line} d={g.line} vectorEffect="non-scaling-stroke" />
            {g.points.map((p, i) => p.out ? <path key={i} className={styles.outPoint} d={`M${p.x.toFixed(1)} ${p.y.toFixed(1)}h0.01`} vectorEffect="non-scaling-stroke" /> : null)}
          </g>
        </svg>
        {active !== null ? <span className={styles.cross} style={{ left: `${left}%` }} aria-hidden="true" /> : null}
        <motion.span className={styles.marker} data-active={active !== null ? "true" : undefined} aria-hidden="true" initial={false}
          animate={{ left: `${left}%`, top: `${top}%`, opacity: inView || reduce ? 1 : 0 }} transition={active !== null || reduce ? { duration: 0 } : { opacity: { delay: 1.3, duration: 0.3 }, duration: 0.25 }} />
        {active !== null ? (
          <span className={styles.tip} style={{ left: `clamp(4.6rem, ${left}%, calc(100% - 4.6rem))` }} aria-hidden="true">
            <b>{formatNumber(reading.v, locale)}{metric.unit}</b>{formatReadingTime(reading.t, locale)}{point.out ? <em className={styles.tipOut}>{c.outOfRange}</em> : null}
          </span>
        ) : null}
      </div>
      <div className={styles.stats}>
        <span>{c.min} {formatNumber(s.min, locale)}{metric.unit}</span>
        <span>{c.avg} {formatNumber(s.avg, locale)}{metric.unit}</span>
        <span>{c.max} {formatNumber(s.max, locale)}{metric.unit}</span>
      </div>
      {metric.target ? <p className={styles.targetNote}>{c.target}: {formatNumber(metric.target.min, locale)}–{formatNumber(metric.target.max, locale)}{metric.unit}</p> : null}
    </div>
  );
}
