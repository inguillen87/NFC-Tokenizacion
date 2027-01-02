import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { settleOnSection } from "../src/app/sun/settle-on-section.ts";

function stage({ top = 300, margin = "88px" } = {}) {
  let now = 0; let queue = []; const listeners = new Map(); const scrolls = [];
  const target = { isConnected: true, ownerDocument: { body: {} }, top, getBoundingClientRect() { return { top: this.top }; }, scrollIntoView(options) { scrolls.push(options); this.top = 88; } };
  const browser = {
    performance: { now: () => now }, getComputedStyle: () => ({ scrollMarginTop: margin }),
    requestAnimationFrame: (run) => queue.push(run), cancelAnimationFrame: () => { queue = []; },
    addEventListener: (name, run) => listeners.set(name, run), removeEventListener: (name) => listeners.delete(name),
  };
  return { target, browser, scrolls, listeners, tick(ms = 16) { now += ms; const run = queue; queue = []; run.forEach((item) => item()); return queue.length; } };
}

test("vuelve a acomodar la sección si la página cambia de alto mientras carga", () => {
  const view = stage(); settleOnSection(view.target, view.browser);
  view.tick(); assert.equal(view.scrolls.length, 1); assert.deepEqual(view.scrolls[0], { block: "start", behavior: "instant" });
  view.tick(); assert.equal(view.scrolls.length, 1, "si ya está en su lugar no mueve nada");
  view.target.top = -143; view.tick(); assert.equal(view.scrolls.length, 2);
});

test("se detiene apenas la persona toca o desplaza, y también al terminar el plazo", () => {
  for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    const view = stage(); settleOnSection(view.target, view.browser); view.tick();
    view.listeners.get(event)(); view.target.top = -500; view.tick();
    assert.equal(view.scrolls.length, 1); assert.equal(view.listeners.size, 0);
  }
  const view = stage(); settleOnSection(view.target, view.browser, 100); view.tick(); view.tick(200);
  view.target.top = -500; view.tick(); assert.equal(view.scrolls.length, 1); assert.equal(view.listeners.size, 0);
});

test("un enlace repetido nunca se anuncia como toque activo", () => {
  const page = readFileSync(new URL("../src/app/sun/page.tsx", import.meta.url), "utf8");
  assert.match(page, /isReplay \? "Enlace ya usado" : isFreshHandoff \? "Tap físico activo"/);
});
