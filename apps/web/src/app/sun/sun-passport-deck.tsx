"use client";

import { Activity, MapPin, Package, Sparkles, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSunLocale } from "./sun-locale-provider";
import { passportTabForAnchor, PASSPORT_TABS, type PassportTab } from "./sun-passport-deck-model";
import { settleOnSection } from "./settle-on-section";
import styles from "./sun-passport-deck.module.css";

const ICONS: Record<PassportTab, LucideIcon> = { producto: Package, origen: MapPin, estado: Activity, servicios: Sparkles };

/**
 * Muestra una sección del pasaporte por vez, debajo del resultado de la lectura,
 * que queda siempre visible. Es una mejora progresiva: el servidor entrega todas
 * las secciones y sólo se pliegan cuando esta barra está activa.
 */
export function SunPassportDeck() {
  const { text } = useSunLocale();
  const bar = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<PassportTab>("producto");

  const show = useCallback((next: PassportTab) => {
    // El atributo se cambia en el momento para que el navegador encuentre el destino visible.
    const root = bar.current?.parentElement;
    if (root) root.dataset.passportTab = next;
    setTab(next);
  }, []);

  useEffect(() => {
    const root = bar.current?.parentElement;
    if (!root) return;
    root.dataset.passportTab = "producto";

    let release = () => {};
    const settle = (target: HTMLElement) => { release(); release = settleOnSection(target); };
    const reveal = (hash: string) => {
      const id = decodeURIComponent(hash.replace(/^#/, ""));
      const target = id ? document.getElementById(id) : null;
      const panel = target?.closest<HTMLElement>("[data-passport-panel]")?.dataset.passportPanel;
      const next = passportTabForAnchor(id, panel, Boolean(target));
      if (next) show(next);
      return next ? target : null;
    };
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLElement>('a[href^="#"], button[data-sun-report-link^="#"]');
      const hash = link?.getAttribute("href") || link?.dataset.sunReportLink;
      const target = hash ? reveal(hash) : null;
      // Un enlace dentro de la página se acomoda acá; los botones de aviso tienen su propio destino.
      if (target && link?.hasAttribute("href")) settle(target);
    };
    const onHash = () => {
      const target = reveal(window.location.hash);
      if (target) settle(target);
    };
    if (window.location.hash) onHash();
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHash, true);
    return () => {
      release();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHash, true);
      delete root.dataset.passportTab;
    };
  }, [show]);

  function choose(next: PassportTab) {
    show(next);
    requestAnimationFrame(() => {
      const nav = bar.current;
      const panel = nav?.parentElement?.querySelector<HTMLElement>(`[data-passport-panel="${next}"]`);
      if (!nav || !panel) return;
      const overlap = panel.getBoundingClientRect().top - nav.getBoundingClientRect().bottom - 12;
      // Sólo se reubica si la persona ya había bajado más allá del comienzo de la sección.
      if (overlap < 0) window.scrollBy({ top: overlap, behavior: "instant" });
    });
  }

  return <nav ref={bar} className={styles.deck} data-testid="sun-passport-deck" aria-label={text("Secciones del producto")}>
    <span className={styles.pill} style={{ transform: `translateX(${PASSPORT_TABS.findIndex((item) => item.id === tab) * 100}%)` }} aria-hidden="true" />
    {PASSPORT_TABS.map(({ id, label }) => {
      const Icon = ICONS[id];
      return <button key={id} type="button" aria-pressed={tab === id} onClick={() => choose(id)}><Icon aria-hidden="true" strokeWidth={1.9} /><span>{text(label)}</span></button>;
    })}
  </nav>;
}
