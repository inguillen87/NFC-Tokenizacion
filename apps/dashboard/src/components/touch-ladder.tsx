"use client";

import { useId, useMemo, useState, type PointerEvent } from "react";
import { caseDateTime, type CaseReading } from "../lib/tag-cases";
import styles from "./touch-ladder.module.css";

const MAX = 24;
const KIND: Record<CaseReading["kind"], string> = { touch: "Toque real", repeat: "Mismo enlace otra vez", rejected: "Lectura rechazada", seal: "Aviso del sello", other: "Otra señal" };

/**
 * Cada toque real sube un escalón, porque el chip escribe un número nuevo. Un enlace vuelto a abrir queda a la misma
 * altura: se ve de un vistazo que nadie tocó la etiqueta otra vez.
 */
export function TouchLadder({ readings }: { readings: readonly CaseReading[] }) {
  const id = useId();
  const shown = readings.slice(-MAX);
  const firstRisk = Math.max(0, shown.findIndex((reading) => reading.risk));
  const [active, setActive] = useState<number | null>(null);
  const { points, levels, repeats, path } = useMemo(() => {
    const counters = [...new Set(shown.map((item) => item.counter).filter((value): value is number => value !== null))].sort((a, b) => a - b);
    const lanes = counters.length + (shown.some((item) => item.counter === null) ? 1 : 0);
    const yOf = (counter: number | null) => lanes < 2 ? 50 : 86 - ((counter === null ? 0 : counters.indexOf(counter) + (lanes - counters.length)) / (lanes - 1)) * 72;
    const points = shown.map((item, index) => ({ item, x: shown.length < 2 ? 50 : 4 + (index / (shown.length - 1)) * 92, y: yOf(item.counter) }));
    const touches = points.filter((point) => point.item.kind === "touch");
    const path = touches.map((point, index) => index ? `H${point.x.toFixed(2)}V${point.y.toFixed(2)}` : `M${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join("");
    const repeats = counters.flatMap((counter) => {
      const same = points.filter((point) => point.item.counter === counter);
      return same.length > 1 && same.some((point) => point.item.kind === "repeat") ? [{ counter, y: same[0].y, from: same[0].x, to: same.at(-1)!.x }] : [];
    });
    // Con muchos escalones se rotulan los que cuentan: el primero, el último y los que se repitieron.
    const keep = new Set([counters[0], counters.at(-1), ...repeats.map((line) => line.counter)]);
    const levels = counters.filter((counter) => counters.length <= 5 || keep.has(counter)).map((counter) => ({ counter, y: yOf(counter) }));
    return { points, levels, repeats, path };
  }, [shown]);
  const kinds = [...new Set(shown.map((item) => item.kind))];
  const point = active === null ? null : points[active];

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    setActive(points.reduce((best, item, index) => Math.abs(item.x - x) < Math.abs(points[best].x - x) ? index : best, 0));
  };

  return (
    <figure className={styles.figure} data-testid="touch-ladder">
      <figcaption id={`${id}-title`}>Recorrido de la etiqueta <small>{readings.length > MAX ? `Últimas ${MAX} de ${readings.length} lecturas` : readings.length === 1 ? "1 lectura" : `${readings.length} lecturas`}</small></figcaption>
      <div className={styles.chart}>
        <div className={styles.axis} aria-hidden="true">{levels.map((level) => <span key={level.counter} style={{ top: `${level.y}%` }}>n.º {level.counter}</span>)}</div>
        <div className={styles.plot} role="group" aria-labelledby={`${id}-title`} onPointerMove={follow} onPointerLeave={() => setActive(null)}>
          {levels.map((level) => <i key={level.counter} className={styles.grid} style={{ top: `${level.y}%` }} aria-hidden="true" />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={path} className={styles.climb} />
            {repeats.map((line) => <line key={line.counter} x1={line.from} x2={line.to} y1={line.y} y2={line.y} className={styles.again} />)}
          </svg>
          {point ? <i className={styles.guide} style={{ left: `${point.x}%` }} aria-hidden="true" /> : null}
          {points.map(({ item, x, y }, index) => (
            <button
              key={item.id}
              type="button"
              className={styles.dot}
              data-kind={item.kind}
              data-active={active === index || undefined}
              style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${index * 34}ms` }}
              tabIndex={index === (active ?? firstRisk) ? 0 : -1}
              aria-label={`${KIND[item.kind]}${item.counter === null ? "" : `, toque n.º ${item.counter}`}, ${caseDateTime(item.at)}${item.device ? `, ${item.device}` : ""}${item.place ? `, zona estimada ${item.place}` : ""}`}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              onKeyDown={(event) => {
                const next = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? points.length - 1 : null;
                if (next === null) return;
                event.preventDefault();
                event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button")[Math.min(Math.max(next, 0), points.length - 1)]?.focus();
              }}
            />
          ))}
          {point ? (
            <div className={styles.tip} data-side={point.x > 46 ? "left" : "right"} data-below={point.y < 42 || undefined} style={{ left: `${point.x}%`, top: `${point.y}%` }} aria-hidden="true">
              <b>{KIND[point.item.kind]}{point.item.counter === null ? "" : ` · n.º ${point.item.counter}`}</b>
              <span>{caseDateTime(point.item.at)}</span>
              <span>{point.item.device || "Equipo sin identificar"}</span>
              {point.item.place ? <span>{point.item.place} (estimada)</span> : null}
            </div>
          ) : null}
        </div>
      </div>
      <ul className={styles.legend} aria-label="Referencias">{kinds.map((kind) => <li key={kind} data-kind={kind}><i aria-hidden="true" />{KIND[kind]}</li>)}</ul>
    </figure>
  );
}
