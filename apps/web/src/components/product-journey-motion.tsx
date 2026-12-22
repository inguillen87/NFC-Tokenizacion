"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import styles from "./product-journey-view.module.css";
import { formatNumber, type JourneyLocale } from "../lib/product-journey";

/** Número que cuenta hasta su valor al entrar en pantalla. Sin JavaScript o con movimiento reducido muestra el valor final. */
export function JourneyCountUp({ value, locale, suffix = "" }: { value: number; locale: JourneyLocale; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  useEffect(() => {
    const node = ref.current;
    if (!inView || reduce || !node) return;
    const controls = animate(0, value, { duration: 1.4, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { node.textContent = formatNumber(v, locale, 0) + suffix; } });
    return () => controls.stop();
  }, [inView, reduce, value, locale, suffix]);
  return <span ref={ref}>{formatNumber(value, locale, 0)}{suffix}</span>;
}

/** Línea de tiempo: la traza se llena con el scroll, las etapas aparecen al llegar y el índice marca dónde estás. */
export function JourneyRail({ items, navLabel, children }: { items: Array<{ id: string; emoji: string; title: string }>; navLabel: string; children: ReactNode }) {
  const rail = useRef<HTMLOListElement>(null);
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(items[0]?.id ?? "");
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: rail, offset: ["start 0.62", "end 0.62"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const root = rail.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const stages = (Array.from(root.children) as HTMLElement[]).filter((el) => el.tagName === "LI");
    // Solo se ocultan las etapas que todavía no se ven: lo que ya está en pantalla nunca parpadea.
    if (!reduce) for (const el of stages) if (el.getBoundingClientRect().top > window.innerHeight * 0.9) el.dataset.armed = "true";
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { (entry.target as HTMLElement).dataset.seen = "true"; reveal.unobserve(entry.target); }
    }, { rootMargin: "0px 0px -10% 0px" });
    // Etapa actual: la última cuyo inicio ya pasó la mitad de la pantalla (sirve también tras saltos largos o al llegar al final).
    let frame = 0;
    const mark = () => {
      frame = 0;
      const line = window.innerHeight * 0.5;
      let active = stages[0]?.id ?? "";
      for (const el of stages) { if (el.getBoundingClientRect().top <= line) active = el.id; else break; }
      setCurrent(active);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(mark); };
    window.addEventListener("scroll", onScroll, { passive: true });
    mark();
    for (const el of stages) reveal.observe(el);
    return () => { reveal.disconnect(); window.removeEventListener("scroll", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [reduce]);

  useEffect(() => {
    const strip = nav.current, chip = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (strip && chip) strip.scrollTo({ left: chip.offsetLeft - strip.clientWidth / 2 + chip.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
  }, [current, reduce]);

  return (
    <>
      {items.length > 2 ? (
        <nav className={styles.jump} aria-label={navLabel} ref={nav}>
          {items.map((item) => <a key={item.id} className={styles.chip} href={`#${item.id}`} onClick={(e) => { const el = document.getElementById(item.id); if (!el) return; e.preventDefault(); el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); history.replaceState(null, "", `#${item.id}`); }} aria-current={item.id === current ? "true" : undefined}><span aria-hidden="true">{item.emoji}</span>{item.title}</a>)}
        </nav>
      ) : null}
      <ol className={styles.rail} ref={rail}>
        {children}
        <motion.span className={styles.railFill} aria-hidden="true" style={{ scaleY: reduce ? 1 : fill }} />
      </ol>
    </>
  );
}

const SHARE = { es: ["Compartir", "Enlace copiado"], en: ["Share", "Link copied"], pt: ["Compartilhar", "Link copiado"] } as const;

/** Compartir la historia: hoja nativa del teléfono si existe; si no, copia el enlace. No envía nada a nexID. */
export function JourneyShare({ title, locale }: { title: string; locale: JourneyLocale }) {
  const [copied, setCopied] = useState(false);
  const [label, done] = SHARE[locale];
  const share = async () => {
    const url = `${location.origin}${location.pathname}?lang=${locale}`;
    try {
      if (typeof navigator.share === "function") { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true); setTimeout(() => setCopied(false), 2200);
    } catch { /* la persona canceló o el navegador no lo permite: no pasa nada */ }
  };
  return <button type="button" className={styles.share} onClick={share} data-testid="journey-share"><span aria-hidden="true">↗</span><span aria-live="polite">{copied ? done : label}</span></button>;
}
