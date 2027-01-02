"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { applyTheme } from "@product/ui";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, ArrowRight, Compass, Cpu, Layers, Search, Sparkles, X, Zap } from "lucide-react";
import type { DashboardDestinationKey } from "../lib/dashboard-destination-policy";
import { parseBatchWorkRows, type BatchWorkRow } from "../lib/batch-workbench";
import { COMMAND_COPY, buildActionCommands, buildBatchCommands, buildTaskCommands, commandLocale, rankCommands, readTagUid, type CommandAction, type CommandItem, type CommandKind } from "../lib/command-center";
import { PENDING_WORK_EVENT } from "../lib/pending-work";
import styles from "./command-center.module.css";

type Destination = { destination: DashboardDestinationKey; href: string; label: string; icon?: React.ComponentType<{ className?: string }> };
export type PageSection = { title: string; element: HTMLElement };

const ICONS: Record<CommandKind, React.ComponentType<{ className?: string }>> = { page: ArrowDownToLine, task: Sparkles, section: Compass, tag: Cpu, record: Layers, action: Zap };
const ORDER: readonly CommandKind[] = ["tag", "record", "task", "action", "page", "section"];
/** Cualquier pantalla puede abrir el buscador con este aviso; la principal tapa el encabezado donde vive el botón. */
export const COMMAND_CENTER_EVENT = "nexid:command-center";
const RECORDS_FRESH_MS = 60_000;

/** Títulos visibles de la pantalla abierta, en orden. */
export function readPageSections(root: HTMLElement | null, limit = 14): PageSection[] {
  const seen = new Set<string>();
  const sections: PageSection[] = [];
  for (const element of root?.querySelectorAll<HTMLElement>('h2, [data-testid="section-tabs"] > [role="tab"]') ?? []) {
    const title = (element.getAttribute("role") === "tab" ? element.firstChild : element)?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (title.length < 3 || title.length > 70 || seen.has(title)) continue;
    if (!element.getClientRects().length || element.getBoundingClientRect().width < 8 || element.closest("dialog, [role='dialog'], nav")) continue;
    seen.add(title);
    sections.push({ title, element });
    if (sections.length === limit) break;
  }
  return sections;
}

export function goToSection(element: HTMLElement) {
  if (element.getAttribute("role") === "tab") { element.click(); element.focus(); return; }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  // El foco acompaña: quien usa teclado o lector sigue desde ahí.
  if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
  element.focus({ preventScroll: true });
  if (!calm) element.animate([{ color: "#22d3ee" }, {}], { duration: 1200, easing: "ease-out" });
}

export function CommandCenter({ destinations, locale, getRoot, frequent, pending = false }: {
  destinations: readonly Destination[];
  locale: string;
  getRoot: () => HTMLElement | null;
  frequent: readonly string[];
  /** La cuenta tiene la ventana de pendientes. */
  pending?: boolean;
}) {
  const lang = commandLocale(locale);
  const copy = COMMAND_COPY[lang];
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [sections, setSections] = useState<PageSection[]>([]);
  const [shortcut, setShortcut] = useState("Ctrl K");
  const [mounted, setMounted] = useState(false);
  const [notice, setNotice] = useState("");
  const [batches, setBatches] = useState<BatchWorkRow[]>([]);
  const batchesAt = useRef(0);
  const canReadBatches = destinations.some((item) => item.destination === "batches");

  // Se piden al abrir, una vez por minuto como máximo. Si fallan, el resto del buscador sigue igual.
  const loadBatches = useCallback(async () => {
    if (!canReadBatches || Date.now() - batchesAt.current < RECORDS_FRESH_MS) return;
    batchesAt.current = Date.now();
    try {
      const response = await fetch("/api/admin/batches", { cache: "no-store", signal: AbortSignal.timeout(12_000) });
      if (!response.ok || response.headers.get("x-nexid-data-mode") === "demo") throw new Error("batches_unavailable");
      setBatches(parseBatchWorkRows(await response.json(), ""));
    } catch { batchesAt.current = 0; }
  }, [canReadBatches]);

  const open = useCallback(() => {
    const dialog = dialogRef.current;
    // Otra ventana modal abierta conserva la prioridad.
    if (!dialog || dialog.open || document.querySelector("dialog[open]")) return;
    setSections(readPageSections(getRoot()));
    setQuery("");
    setActive(0);
    dialog.showModal();
    inputRef.current?.focus();
    void loadBatches();
  }, [getRoot, loadBatches]);

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘ K");
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (dialogRef.current?.open) dialogRef.current.close();
      else open();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(COMMAND_CENTER_EVENT, open);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener(COMMAND_CENTER_EVENT, open); };
  }, [open]);
  useEffect(() => setMounted(true), []);

  const results = useMemo(() => {
    const unique = [...new Map(destinations.map((item) => [item.href, item])).values()];
    const sectionItems: CommandItem[] = unique.map((item) => ({ id: `go-${item.href}`, kind: "section", title: item.label, detail: "", href: item.href, keywords: item.href.replaceAll("/", " ") }));
    const pageItems: CommandItem[] = sections.map((item, index) => ({ id: `here-${index}`, kind: "page", title: item.title, detail: "", href: "", keywords: "" }));
    const tasks = buildTaskCommands(unique, lang);
    const uid = readTagUid(query);
    const tagsHref = unique.find((item) => item.destination === "tags")?.href;
    const tag: CommandItem[] = uid && tagsHref ? [{ id: "tag", kind: "tag", title: copy.openTag, detail: uid, href: `${tagsHref}/${uid}`, keywords: "" }] : [];
    let found: CommandItem[];
    if (query.trim()) found = [...tag, ...rankCommands(buildBatchCommands(batches, lang), query).slice(0, 5), ...rankCommands([...tasks, ...buildActionCommands(lang, { pending }), ...pageItems, ...sectionItems], query).slice(0, 12)];
    else {
      const usual = frequent.flatMap((href) => sectionItems.filter((item) => item.href === href));
      found = [...tasks.slice(0, 5), ...pageItems, ...usual];
    }
    return ORDER.flatMap((kind) => found.filter((item) => item.kind === kind));
  }, [batches, copy.openTag, destinations, frequent, lang, pending, query, sections]);

  const current = Math.min(active, Math.max(results.length - 1, 0));
  useEffect(() => {
    dialogRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current, results]);

  const run = (item: CommandItem | undefined) => {
    if (!item) return;
    dialogRef.current?.close();
    if (item.kind === "page") {
      const target = sections[Number(item.id.slice(5))]?.element;
      // Al cerrarse, el navegador devuelve el foco al botón; se salta después.
      if (target?.isConnected) requestAnimationFrame(() => goToSection(target));
      return;
    }
    if (item.kind === "action") { void act(item.id.slice(3) as CommandAction); return; }
    router.push(item.href);
  };

  const act = async (action: CommandAction) => {
    if (action === "pending") requestAnimationFrame(() => window.dispatchEvent(new Event(PENDING_WORK_EVENT)));
    else if (action === "theme") applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
    else if (action === "refresh") router.refresh();
    else if (action === "print") requestAnimationFrame(() => window.print());
    else setNotice(await navigator.clipboard.writeText(window.location.href).then(() => copy.copied, () => copy.notCopied));
  };
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3_000);
    return () => clearTimeout(timer);
  }, [notice]);

  const onInputKey = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const last = results.length - 1;
    if (event.key === "ArrowDown") setActive(current >= last ? 0 : current + 1);
    else if (event.key === "ArrowUp") setActive(current <= 0 ? Math.max(last, 0) : current - 1);
    else if (event.key === "Enter") run(results[current]);
    else return;
    event.preventDefault();
  };

  return (
    <>
      <button type="button" className={styles.trigger} onClick={open} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" data-testid="command-center-trigger">
        <Search aria-hidden="true" />
        <span className={styles.triggerText}>{copy.open}</span>
        <kbd aria-hidden="true">{shortcut}</kbd>
      </button>

      {/* Va al final del documento: dentro de un encabezado oculto se abría invisible y dejaba la página trabada. */}
      {mounted ? createPortal(<dialog ref={dialogRef} className={styles.dialog} aria-label={copy.dialog} data-testid="command-center" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className={styles.panel}>
          <div className={styles.field}>
            <Search aria-hidden="true" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={onInputKey}
              placeholder={copy.placeholder}
              role="combobox"
              aria-label={copy.open}
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={results.length ? `${listId}-${current}` : undefined}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="go"
            />
            <button type="button" className={styles.close} onClick={() => dialogRef.current?.close()} aria-label={copy.close}><X aria-hidden="true" /></button>
          </div>

          <div id={listId} className={styles.list} role="listbox" aria-label={copy.dialog}>
            {ORDER.map((kind) => {
              if (!results.some((item) => item.kind === kind)) return null;
              return (
                <div key={kind} role="group" aria-label={copy[kind]} data-kind={kind}>
                  <p className={styles.group} aria-hidden="true">{copy[kind]}</p>
                  {results.map((item, index) => {
                    if (item.kind !== kind) return null;
                    const Icon = (kind === "task" || kind === "section" ? destinations.find((entry) => entry.href === item.href)?.icon : undefined) ?? ICONS[kind];
                    return (
                      <div
                        key={item.id}
                        id={`${listId}-${index}`}
                        role="option"
                        aria-selected={index === current}
                        className={styles.option}
                        onPointerMove={() => { if (index !== current) setActive(index); }}
                        onClick={() => run(item)}
                      >
                        <span className={styles.icon} aria-hidden="true"><Icon /></span>
                        <span className={styles.text}><b>{item.title}</b>{item.detail ? <small>{item.detail}</small> : null}</span>
                        <ArrowRight aria-hidden="true" className={styles.arrow} />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          {results.length ? null : <p className={styles.empty}>{copy.empty}</p>}

          <footer className={styles.footer}>
            <span role="status" aria-live="polite">{results.length === 1 ? copy.one : copy.results.replace("{n}", String(results.length))}</span>
            <span className={styles.keys} aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> {copy.move} <kbd>↵</kbd> {copy.enter} <kbd>Esc</kbd> {copy.esc}</span>
          </footer>
        </div>
      </dialog>, document.body) : null}
      {mounted ? createPortal(<p className={styles.notice} role="status">{notice}</p>, document.body) : null}
    </>
  );
}

/** Brillo que sigue al cursor sobre las tarjetas de [data-glow]. Un solo oyente para todo el panel. */
export function PointerGlow() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest?.<HTMLElement>("[data-glow] > *");
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--gx", `${event.clientX - box.left}px`);
      card.style.setProperty("--gy", `${event.clientY - box.top}px`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return null;
}

/** Índice lateral de las pantallas largas: muestra dónde estás y salta a cada parte sin bajar a mano. */
export function PageIndex({ locale, getRoot, pathname }: { locale: string; getRoot: () => HTMLElement | null; pathname: string }) {
  const copy = COMMAND_COPY[commandLocale(locale)];
  const [sections, setSections] = useState<PageSection[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const root = getRoot();
    setSections([]);
    if (!root) return;
    let timer = 0;
    const read = () => {
      const next = root.scrollHeight > window.innerHeight * 1.8 ? readPageSections(root).filter((item) => item.element.tagName === "H2") : [];
      setSections((before) => (before.length === next.length && before.every((item, i) => item.element === next[i].element) ? before : next));
    };
    // El contenido llega por partes: se relee cuando cambia el alto, con una pausa para no hacerlo en cada cuadro.
    const observer = new ResizeObserver(() => { window.clearTimeout(timer); timer = window.setTimeout(read, 350); });
    observer.observe(root);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [getRoot, pathname]);

  useEffect(() => {
    if (sections.length < 3) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      let index = 0;
      sections.forEach((item, i) => { if (item.element.getBoundingClientRect().top < window.innerHeight * 0.35) index = i; });
      setCurrent(index);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => { window.removeEventListener("scroll", onScroll, { capture: true }); cancelAnimationFrame(frame); };
  }, [sections]);

  if (sections.length < 3) return null;
  return (
    <nav className={styles.index} aria-label={copy.index} data-testid="page-index">
      <ol>
        {sections.map((item, i) => (
          <li key={`${i}-${item.title}`}>
            <button type="button" aria-current={i === current ? "location" : undefined} onClick={() => goToSection(item.element)}>
              <span className={styles.indexLabel}>{item.title}</span>
              <span className={styles.indexMark} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
