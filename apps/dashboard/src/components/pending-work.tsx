"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, BadgeCheck, CheckCircle2, LifeBuoy, ListTodo, LoaderCircle, MessageSquareQuote, RotateCcw, ScanSearch, ShoppingBag, TriangleAlert, UserPlus, X, type LucideIcon } from "lucide-react";
import { DASHBOARD_DESTINATIONS } from "../lib/dashboard-destination-policy";
import { agoLabel } from "../lib/order-desk";
import { PENDING_CHANGED_EVENT, PENDING_COPY, PENDING_WORK_EVENT, isLate, loadPendingWork, pendingLabel, pendingServerSnapshot, pendingSnapshot, pendingSummary, pendingView, subscribePending, type PendingAccess, type PendingKey } from "../lib/pending-work";
import styles from "./pending-work.module.css";

const ICONS: Record<PendingKey, LucideIcon> = { orders: ShoppingBag, cases: ScanSearch, tickets: LifeBuoy, leads: UserPlus, reviews: MessageSquareQuote, certificates: BadgeCheck };
const FRESH_MS = 120_000;
const usePending = () => useSyncExternalStore(subscribePending, pendingSnapshot, pendingServerSnapshot);

/** Botón con la cantidad de cosas por resolver. Puede ir en cualquier encabezado: todos abren la misma ventana. */
export function PendingWorkTrigger({ surface = "shell" }: { surface?: "shell" | "crm" }) {
  const { items } = usePending();
  // En la portada el botón aparece cuando hay respuesta: esa pantalla no sabe si la cuenta tiene pendientes.
  if (surface === "crm" && !items) return null;
  const count = items ? pendingView(items).todo.length : 0;
  const detail = count ? count === 1 ? "Una cosa para resolver" : `${count} cosas para resolver` : items ? "Está todo al día" : "";
  return (
    <button type="button" className={styles.trigger} data-surface={surface} data-testid="pending-work-trigger" aria-haspopup="dialog" title={detail || undefined} onClick={() => window.dispatchEvent(new Event(PENDING_WORK_EVENT))}>
      <ListTodo aria-hidden="true" /><span className={styles.triggerText}>Pendientes</span>{detail ? <span className="sr-only">: {detail}</span> : null}{count ? <b key={count} aria-hidden="true">{count}</b> : null}
    </button>
  );
}

/** Lo que espera una respuesta de esta persona, en un solo lugar y con el enlace para resolverlo. */
export function PendingWorkDrawer({ access }: { access: PendingAccess }) {
  const { items, loading } = usePending();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const accessRef = useRef(access);
  accessRef.current = access;
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(0);
  const load = useCallback((maxAge: number) => void loadPendingWork(accessRef.current, maxAge).then(() => setNow(Date.now())), []);

  useEffect(() => setMounted(true), []);
  // No compite con la pantalla que se está abriendo: se consulta cuando el navegador queda libre.
  useEffect(() => {
    const run = () => load(FRESH_MS);
    if (typeof window.requestIdleCallback === "function") { const id = window.requestIdleCallback(run, { timeout: 4_000 }); return () => window.cancelIdleCallback(id); }
    const timer = setTimeout(run, 1_500);
    return () => clearTimeout(timer);
  }, [load, pathname, access.key]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const open = () => { const dialog = dialogRef.current; if (!dialog || dialog.open || document.querySelector("dialog[open]")) return; setNow(Date.now()); dialog.showModal(); load(15_000); };
    const changed = () => { clearTimeout(timer); timer = setTimeout(() => load(0), 1_200); };
    window.addEventListener(PENDING_WORK_EVENT, open);
    window.addEventListener(PENDING_CHANGED_EVENT, changed);
    return () => { clearTimeout(timer); window.removeEventListener(PENDING_WORK_EVENT, open); window.removeEventListener(PENDING_CHANGED_EVENT, changed); };
  }, [load]);
  const close = () => dialogRef.current?.close();
  useEffect(() => { dialogRef.current?.close(); }, [pathname]);

  if (!mounted) return null;
  const view = pendingView(items ?? []);
  const summary = pendingSummary(items ?? []);
  const names = (list: typeof view.clear) => list.map((item) => PENDING_COPY[item.key].name).join(", ");
  return createPortal(
    <dialog ref={dialogRef} className={styles.drawer} aria-labelledby="pending-work-title" data-testid="pending-work" onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className={styles.panel}>
        <div className={styles.head} data-tone={items ? summary.tone : "calm"}>
          <span className={styles.seal} aria-hidden="true">{!items ? <LoaderCircle className={styles.spin} /> : summary.tone === "good" ? <CheckCircle2 /> : summary.tone === "warn" ? <TriangleAlert /> : <ListTodo />}</span>
          <div role="status"><h2 id="pending-work-title">{items ? summary.title : "Revisando qué falta…"}</h2><p>{items ? summary.text : "Pedidos, consultas, etiquetas y certificados."}</p></div>
          <button type="button" className={styles.close} aria-label="Cerrar pendientes" onClick={close}><X aria-hidden="true" /></button>
        </div>
        <div className={styles.content}>
          {!items ? <div className={styles.skeleton} aria-hidden="true"><i /><i /><i /></div> : (
            <>
              {view.todo.length ? <ul>{view.todo.map((item, index) => {
                const Icon = ICONS[item.key];
                const late = isLate(item, now);
                return (
                  <li key={item.key} style={{ animationDelay: `${index * 45}ms` }}>
                    <Link href={DASHBOARD_DESTINATIONS[PENDING_COPY[item.key].destination].href} prefetch={false} data-late={late || undefined} onClick={close}>
                      <span className={styles.icon} aria-hidden="true"><Icon /></span>
                      <span className={styles.text}><b>{pendingLabel(item)}</b>{item.oldest ? <small>{item.total === 1 ? "Desde" : "Lo más viejo,"} {agoLabel(item.oldest, now)}</small> : null}</span>
                      <span className={styles.go}><i>{PENDING_COPY[item.key].action}</i><ArrowRight aria-hidden="true" /></span>
                    </Link>
                  </li>
                );
              })}</ul> : null}
              {view.clear.length ? <p className={styles.clear}><CheckCircle2 aria-hidden="true" /><span><b>Al día:</b> {names(view.clear)}</span></p> : null}
              {view.failed.length ? <p className={styles.failed}><TriangleAlert aria-hidden="true" /><span><b>No respondió:</b> {names(view.failed)}. No significa que no haya nada.</span><button type="button" disabled={loading} onClick={() => load(0)}><RotateCcw aria-hidden="true" />Reintentar</button></p> : null}
            </>
          )}
        </div>
        <p className={styles.foot}>{loading && items ? "Actualizando…" : "Sólo ves lo que tu cuenta puede atender."}</p>
      </div>
    </dialog>, document.body);
}
