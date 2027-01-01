"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import styles from "./portal-tabs.module.css";

export type PortalTab = { id: string; label: string; count?: number; alert?: string; content: ReactNode };

/** Secciones de una pantalla de la cuenta, de a una por vez. Todas quedan montadas: cambiar no pierde lo escrito. */
export function PortalTabs({ label, tabs, initial }: { label: string; tabs: readonly PortalTab[]; initial?: string }) {
  const base = useId();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(tabs.find((tab) => tab.id === initial)?.id ?? tabs[0]?.id);
  const position = Math.max(0, tabs.findIndex((tab) => tab.id === active));

  useEffect(() => {
    const reveal = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      const panel = target?.closest<HTMLElement>("[data-portal-panel]");
      if (!target || !panel || !root.current?.contains(panel)) return;
      setActive(panel.dataset.portalPanel ?? "");
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const next = event.key === "ArrowRight" ? (position + 1) % tabs.length : event.key === "ArrowLeft" ? (position + tabs.length - 1) % tabs.length
      : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setActive(tabs[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  return (
    <div ref={root} className={styles.root} data-testid="portal-tabs">
      <div role="tablist" aria-label={label} className={styles.bar} style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} onKeyDown={move}>
        <span aria-hidden="true" className={styles.pill} style={{ inlineSize: `calc((100% - .6rem) / ${tabs.length})`, transform: `translateX(${position * 100}%)` }} />
        {tabs.map((tab) => (
          <button key={tab.id} type="button" role="tab" id={`${base}-${tab.id}`} aria-controls={`${base}-${tab.id}-panel`} aria-selected={tab.id === active} tabIndex={tab.id === active ? 0 : -1} onClick={() => setActive(tab.id)}>
            <span>{tab.label}</span>
            {tab.alert ? <b data-alert="true" title={tab.alert}>!<span className={styles.srOnly}> {tab.alert}</span></b> : tab.count ? <b>{tab.count}</b> : null}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} role="tabpanel" id={`${base}-${tab.id}-panel`} aria-labelledby={`${base}-${tab.id}`} data-portal-panel={tab.id} hidden={tab.id !== active} className={styles.panel}>{tab.content}</div>
      ))}
    </div>
  );
}
