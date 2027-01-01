"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { hourRange, strongestHour, type HourCount } from "../lib/panel-time";
import styles from "./reading-hours-chart.module.css";

const PARTS_OF_DAY = [["Madrugada", 0], ["Mañana", 6], ["Tarde", 12], ["Noche", 18]] as const;
const readings = (count: number) => `${count} ${count === 1 ? "lectura" : "lecturas"}`;

/** A qué hora leen los productos: la respuesta arriba; el detalle de cada hora al pasar el mouse, tocar o usar las flechas. */
export function ReadingHoursChart({ hours }: { hours: HourCount[] }) {
  const [active, setActive] = useState<number | null>(null);
  const { total, max, top, clear } = strongestHour(hours);
  const shown = active === null ? null : hours[active];

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width) setActive(Math.min(23, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * 24))));
  };
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? top[0]?.hour ?? 0;
    const next = { ArrowRight: from + 1, ArrowLeft: from - 1, Home: 0, End: 23 }[event.key];
    if (event.key === "Escape") setActive(null);
    if (next === undefined) return;
    event.preventDefault();
    setActive((next + 24) % 24);
  };

  return (
    <div className={styles.chart} data-testid="reading-hours-chart">
      <div className={styles.head}>
        <p className={styles.answer}>
          {clear
            ? <><strong>Te leen más de {hourRange(top[0].hour)}</strong><span>{top[0].count} de {readings(total)}. Conviene que tus avisos y beneficios salgan un rato antes.</span></>
            : <><strong>{total < 12 ? "Todavía no hay un horario fuerte" : "No hay una sola hora fuerte"}</strong><span>{total < 12 ? `Con ${readings(total)} es pronto para sacar una conclusión.` : `${top.length} horas comparten el máximo, con ${readings(max)} cada una.`}</span></>}
        </p>
        <p className={styles.readout} aria-live="polite">{shown ? <><b>{readings(shown.count)}</b><span>de {hourRange(shown.hour)}</span></> : <><b>{readings(total)}</b><span>en total</span></>}</p>
      </div>
      <div
        className={styles.plot} role="group" tabIndex={0} aria-label="Lecturas por hora del día, hora de Argentina. Usá las flechas para recorrer las horas."
        onPointerMove={follow} onPointerDown={follow} onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(null); }}
        onKeyDown={move} onBlur={() => setActive(null)}
      >
        {hours.map(({ hour, count }) => (
          <span key={hour} className={styles.column} data-active={active === hour || undefined} data-top={clear && count === max || undefined} aria-hidden="true">
            <i style={{ height: count ? `${Math.max(6, (count / max) * 100)}%` : undefined, animationDelay: `${hour * 14}ms` }} data-empty={!count || undefined} />
          </span>
        ))}
      </div>
      <div className={styles.axis} aria-hidden="true">{PARTS_OF_DAY.map(([name, from]) => <span key={name}><b>{from} h</b> {name}</span>)}</div>
      <details className={styles.table}>
        <summary>Ver los números</summary>
        <ul>{hours.filter(({ count }) => count > 0).map(({ hour, count }) => <li key={hour}><span>{hourRange(hour)}</span><b>{readings(count)}</b></li>)}</ul>
      </details>
    </div>
  );
}
