"use client";

import { useEffect, useRef, useState } from "react";
import { FLOW_END_X, flowPath } from "../../lib/read-flow-path";
import { useReducedMotion } from "./chart-utils";
import styles from "./read-flow-diagram.module.css";

export type ReadFlowBranch = { id: string; label: string; value: number; detail: string; color: string };

const W = 620;
const ROW = 74;

/** Cada lectura sale del total hacia sus resultados. El grosor es proporcional; las clases pueden superponerse. */
export function ReadFlowDiagram({ total, branches, onOpen, unit = ["lectura", "lecturas"], action = "Ver estos eventos", hint = "Pasá el mouse para ver qué significa cada resultado, o tocá uno para abrir sus eventos." }: {
  total: number;
  branches: readonly ReadFlowBranch[];
  onOpen?: (id: string) => void;
  unit?: readonly [string, string];
  action?: string;
  hint?: string;
}) {
  const reduced = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const height = branches.length * ROW;
  const center = height / 2;
  const startY = (index: number) => center + (index - (branches.length - 1) / 2) * 13;
  const endY = (index: number) => ROW * index + ROW / 2;
  const share = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
  const shown = branches.find((branch) => branch.id === active);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || reduced || !window.matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    let target = 0;
    let pull = 0;
    const draw = () => {
      pull += (target - pull) * 0.16;
      for (const path of svg.querySelectorAll<SVGPathElement>("path[data-y0]")) path.setAttribute("d", flowPath(Number(path.dataset.y0), Number(path.dataset.y1), pull));
      frame = Math.abs(target - pull) > 0.2 ? requestAnimationFrame(draw) : 0;
    };
    const aim = (value: number) => { target = value; if (!frame) frame = requestAnimationFrame(draw); };
    const move = (event: PointerEvent) => {
      const box = svg.getBoundingClientRect();
      aim(((event.clientY - box.top) / box.height - 0.5) * 56);
    };
    const leave = () => aim(0);
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(frame); svg.removeEventListener("pointermove", move); svg.removeEventListener("pointerleave", leave); };
  }, [reduced]);

  return (
    <div className={styles.root}>
      <div className={styles.stage}>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${height}`} className={styles.svg} aria-hidden="true">
          {branches.map((branch, index) => {
            const width = branch.value > 0 ? Math.max(4, Math.min(34, (branch.value / Math.max(total, 1)) * 34)) : 1.5;
            const line = { d: flowPath(startY(index), endY(index)), "data-y0": startY(index), "data-y1": endY(index), stroke: branch.color, fill: "none" };
            return (
              <g key={branch.id} className={styles.branch} data-dim={active !== null && active !== branch.id} onPointerEnter={() => setActive(branch.id)} onPointerLeave={() => setActive(null)}>
                <path {...line} strokeWidth={width} strokeLinecap="round" strokeDasharray={branch.value > 0 ? undefined : "3 7"} className={styles.ribbon} />
                {branch.value > 0 ? <path {...line} strokeWidth={Math.min(5, width)} strokeLinecap="round" strokeDasharray="1 26" className={styles.pulse} /> : null}
                <path {...line} stroke="transparent" strokeWidth={44} />
                <circle cx={FLOW_END_X} cy={endY(index)} r={active === branch.id ? 8 : 6} fill={branch.color} className={styles.node} />
              </g>
            );
          })}
          <circle cx={74} cy={center} r={54} className={styles.core} />
          <circle cx={74} cy={center} r={62} className={styles.halo} />
          <text x={74} y={center + 4} textAnchor="middle" className={styles.total}>{total.toLocaleString("es-AR")}</text>
          <text x={74} y={center + 24} textAnchor="middle" className={styles.totalLabel}>{total === 1 ? unit[0] : unit[1]}</text>
        </svg>
        <ul className={styles.labels}>
          {branches.map((branch) => {
            const body = <><span><i style={{ background: branch.color }} aria-hidden="true" />{branch.label}</span><b>{branch.value.toLocaleString("es-AR")}<small>{share(branch.value)}%</small></b></>;
            const hover = { onPointerEnter: () => setActive(branch.id), onPointerLeave: () => setActive(null) };
            return (
              <li key={branch.id}>
                {onOpen && branch.value > 0
                  ? <button type="button" {...hover} onFocus={() => setActive(branch.id)} onBlur={() => setActive(null)} onClick={() => onOpen(branch.id)} aria-label={`${branch.label}: ${branch.value} de ${total}, ${share(branch.value)}%. ${action}`}>{body}</button>
                  : <div {...hover}>{body}</div>}
              </li>
            );
          })}
        </ul>
      </div>
      <p className={styles.hint}>{shown ? shown.detail : hint}</p>
    </div>
  );
}
