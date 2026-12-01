"use client";

import { useEffect } from "react";

/**
 * Pausa las animaciones CSS infinitas de las secciones que no están en pantalla.
 * Cada sección marcada con data-pause-offscreen recibe data-offscreen="true" cuando sale del viewport;
 * motion-runtime.css congela sus animaciones. Ahorra CPU/GPU en celulares sin cambiar lo que se ve.
 */
export function OffscreenMotionPauser() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        (entry.target as HTMLElement).dataset.offscreen = entry.isIntersecting ? "false" : "true";
      }
    }, { rootMargin: "120px 0px" });
    const observed = new WeakSet<Element>();
    const scan = () => document.querySelectorAll("[data-pause-offscreen]").forEach((element) => {
      if (observed.has(element)) return;
      observed.add(element);
      observer.observe(element);
    });
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, { childList: true, subtree: true });
    const pageHidden = () => document.documentElement.toggleAttribute("data-page-hidden", document.hidden);
    document.addEventListener("visibilitychange", pageHidden);
    return () => { observer.disconnect(); mutations.disconnect(); document.removeEventListener("visibilitychange", pageHidden); };
  }, []);
  return null;
}
