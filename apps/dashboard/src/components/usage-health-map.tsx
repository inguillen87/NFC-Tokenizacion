"use client";
import { useRef, type PointerEvent } from "react";
import { AlertTriangle, Check, CloudOff, Hourglass } from "lucide-react";
import { needsAttention, serviceState, type HealthService, type HealthState, type ServiceId } from "../lib/usage-health-model";
import { SERVICE_CATALOG, STATE_LABEL } from "../lib/usage-health-catalog";
import styles from "./usage-health-map.module.css";

const SPOTS: readonly (readonly [number, number])[] = [[16, 25], [50, 15], [84, 25], [16, 75], [50, 85], [84, 75]];
/** De nexID a cada servicio. La curva se dobla hacia donde está el mouse. */
export const healthLink = ([x, y]: readonly [number, number], mx = 0, my = 0) => `M500 170 Q ${Math.round(500 + (x * 10 - 500) / 2 + mx * 70)} ${Math.round(170 + (y * 3.4 - 170) / 5 + my * 60)} ${x * 10} ${Math.round(y * 3.4)}`;
const STATE_ICON = (state: HealthState) => state === "healthy" ? <Check size={20} aria-hidden="true"/> : state === "unavailable" ? <CloudOff size={20} aria-hidden="true"/> : needsAttention(state) ? <AlertTriangle size={20} aria-hidden="true"/> : <Hourglass size={19} aria-hidden="true"/>;

export function UsageHealthMap({ services, selected, onSelect }: { services: readonly HealthService[]; selected: ServiceId; onSelect: (id: ServiceId) => void }) {
  const root = useRef<HTMLDivElement>(null), frame = useRef(0);
  const follow = (mx: number, my: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (!root.current) return;
      root.current.style.setProperty("--mx", mx.toFixed(3)); root.current.style.setProperty("--my", my.toFixed(3));
      root.current.querySelectorAll<SVGPathElement>("path[data-spot]").forEach((path) => path.setAttribute("d", healthLink(SPOTS[Number(path.dataset.spot)], mx, my)));
    });
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect(); follow((event.clientX - box.left) / box.width - .5, (event.clientY - box.top) / box.height - .5);
  };
  return <div ref={root} className={styles.map} onPointerMove={move} onPointerLeave={() => follow(0, 0)}>
    <svg className={styles.links} viewBox="0 0 1000 340" preserveAspectRatio="none" aria-hidden="true">
      {services.slice(0, SPOTS.length).map((service, index) => <g key={service.id} data-state={serviceState(service)} data-selected={service.id === selected || undefined}>
        <path data-spot={index} d={healthLink(SPOTS[index])}/><path data-spot={index} className={styles.pulse} d={healthLink(SPOTS[index])}/>
      </g>)}
    </svg>
    <span className={styles.hub} aria-hidden="true">nexID</span>
    <ul className={styles.nodes} aria-label="Servicios">
      {services.slice(0, SPOTS.length).map((service, index) => { const state = serviceState(service); return <li key={service.id} style={{ left: `${SPOTS[index][0]}%`, top: `${SPOTS[index][1]}%`, ["--deep" as string]: 6 + index % 3 * 5 }}>
        <button type="button" data-state={state} aria-pressed={service.id === selected} onClick={() => onSelect(service.id)}>
          <span className={styles.icon}>{STATE_ICON(state)}</span><strong>{SERVICE_CATALOG[service.id].title}</strong><small>{STATE_LABEL[state]}</small>
        </button>
      </li>; })}
    </ul>
  </div>;
}
