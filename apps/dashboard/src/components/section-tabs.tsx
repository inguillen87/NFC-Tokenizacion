"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./section-tabs.module.css";

export type SectionTab = { id: string; label: string; count?: number | string; content: ReactNode };

/**
 * Parte una pantalla larga en pestañas. Todo sigue montado: no se pierde lo escrito en un formulario al cambiar de
 * pestaña y al imprimir salen todas las secciones. Un enlace «#algo» abre la pestaña que contiene ese destino.
 */
export function SectionTabs({ label, tabs, initial, value, onValueChange }: {
  label: string;
  tabs: readonly SectionTab[];
  /** Pestaña con la que abre; sin esto, la primera. */
  initial?: string;
  value?: string;
  onValueChange?: (id: string) => void;
}) {
  const base = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(initial ?? tabs[0]?.id ?? "");
  const wanted = value ?? own;
  const active = tabs.some((tab) => tab.id === wanted) ? wanted : tabs[0]?.id;
  const select = (id: string) => { setOwn(id); onValueChange?.(id); };
  const selectRef = useRef(select);
  useEffect(() => { selectRef.current = select; });

  useEffect(() => {
    const reveal = (hash: string) => {
      const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      const panel = target?.closest<HTMLElement>("[data-section-panel]");
      if (!target || !panel || !rootRef.current?.contains(panel)) return;
      selectRef.current(panel.dataset.sectionPanel ?? "");
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    };
    const onHash = () => reveal(window.location.hash);
    // El clic cubre el caso de volver a tocar un enlace cuyo «#» ya está en la dirección.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
      if (link) reveal(link.getAttribute("href") ?? "");
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => { window.removeEventListener("hashchange", onHash); document.removeEventListener("click", onClick); };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    const next = event.key === "ArrowRight" ? (index === last ? 0 : index + 1) : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    select(tabs[next].id);
    document.getElementById(`${base}-tab-${tabs[next].id}`)?.focus();
  };

  return (
    <div ref={rootRef} className={styles.root}>
      <div className={styles.bar} role="tablist" aria-label={label} data-testid="section-tabs">
        {tabs.map((tab, index) => (
          <button key={tab.id} id={`${base}-tab-${tab.id}`} type="button" role="tab" className={styles.tab}
            aria-selected={tab.id === active} aria-controls={`${base}-panel-${tab.id}`} tabIndex={tab.id === active ? 0 : -1}
            onClick={(event) => { select(tab.id); event.currentTarget.scrollIntoView({ block: "nearest", inline: "center" }); }}
            onKeyDown={(event) => onKeyDown(event, index)}>
            {tab.label}{tab.count !== undefined ? <span className={styles.count}>{tab.count}</span> : null}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} id={`${base}-panel-${tab.id}`} role="tabpanel" aria-labelledby={`${base}-tab-${tab.id}`} hidden={tab.id !== active}
          data-section-panel={tab.id} className={styles.panel}>
          {tab.content}
        </div>
      ))}
    </div>
  );
}
