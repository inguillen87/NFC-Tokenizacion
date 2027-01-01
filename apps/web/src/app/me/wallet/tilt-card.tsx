"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import styles from "./wallet-card.module.css";

/** Tarjeta que se inclina hacia el cursor. En pantallas táctiles o con movimiento reducido queda quieta. */
export function TiltCard({ children }: { children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null);

  function follow(event: PointerEvent<HTMLDivElement>) {
    const element = card.current;
    if (!element || event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    element.style.setProperty("--tilt-x", `${((0.5 - y) * 12).toFixed(2)}deg`);
    element.style.setProperty("--tilt-y", `${((x - 0.5) * 16).toFixed(2)}deg`);
    element.style.setProperty("--shine-x", `${(x * 100).toFixed(1)}%`);
    element.style.setProperty("--shine-y", `${(y * 100).toFixed(1)}%`);
  }

  function rest() {
    for (const name of ["--tilt-x", "--tilt-y", "--shine-x", "--shine-y"]) card.current?.style.removeProperty(name);
  }

  return <div className={styles.stage} onPointerMove={follow} onPointerLeave={rest}><div ref={card} className={styles.card}>{children}</div></div>;
}
