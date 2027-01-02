/**
 * Lleva la pantalla a una sección y la mantiene ahí mientras la página termina de cargar.
 * Sin esto, el navegador calcula el destino una sola vez: si algo de arriba cambia de alto, la sección queda tapada.
 * Se detiene apenas la persona toca, escribe o desplaza.
 */
export function settleOnSection(target: HTMLElement, browser: Window = window, duration = 1_600) {
  const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  const margin = Number.parseFloat(browser.getComputedStyle(target).scrollMarginTop) || 0;
  let frame = 0;
  let observer: ResizeObserver | undefined;
  const until = browser.performance.now() + duration;
  const stop = () => {
    browser.cancelAnimationFrame(frame);
    observer?.disconnect();
    for (const event of events) browser.removeEventListener(event, stop);
  };
  const align = () => {
    if (Math.abs(target.getBoundingClientRect().top - margin) > 1) target.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const step = () => {
    if (!target.isConnected || browser.performance.now() > until) return stop();
    align();
    frame = browser.requestAnimationFrame(step);
  };
  // Avisa antes de pintar: el cambio de alto no llega a verse.
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(align);
    observer.observe(target.ownerDocument.body);
  }
  for (const event of events) browser.addEventListener(event, stop, { passive: true });
  frame = browser.requestAnimationFrame(step);
  return stop;
}
