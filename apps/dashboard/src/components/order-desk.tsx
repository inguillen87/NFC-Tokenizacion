"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Ban, Check, CheckCircle2, Gift, Inbox, LoaderCircle, Mail, MessageCircle, MessagesSquare, Package, RotateCcw, Search, ShoppingBag, UserRound } from "lucide-react";
import { MAX_BRAND_REPLY, MAX_ORDERS_PER_CHANGE, type OrderStatus } from "@product/core";
import { BENEFIT_DECLINES, BENEFIT_IDEAS, DECLINE_REPLIES, NEED_TEXT, REPLY_IDEAS, STALE_DAYS, STALE_REPLY, agoLabel, contactLinks, orderDeskSummary, orderItemsText, ordersIn, sendOrderChange, staleOrders, type OrderGroup, type OrderView } from "../lib/order-desk";
import { PENDING_CHANGED_EVENT } from "../lib/pending-work";
import styles from "./order-desk.module.css";

type Patch = Pick<OrderGroup, "status" | "trail" | "benefit">;
type Notice = { tone: "good" | "bad"; text: string; undo?: () => void };
const VIEWS: ReadonlyArray<{ id: OrderView; label: string }> = [{ id: "requested", label: "Nuevos" }, { id: "contacted", label: "En conversación" }, { id: "closed", label: "Cerrados" }];
const STATUS: Record<OrderStatus, string> = { requested: "Nuevo", contacted: "En conversación", completed: "Completado", cancelled: "Cancelado" };
const DONE: Record<OrderStatus, string> = { requested: "volvió a Nuevos", contacted: "pasó a En conversación", completed: "quedó completado", cancelled: "quedó cancelado" };
const EMPTY: Record<OrderView, string> = { requested: "Nada para responder. Los pedidos nuevos aparecen acá.", contacted: "No hay conversaciones abiertas.", closed: "Todavía no cerraste ningún pedido." };
const PAGE = 40;
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const shortDate = (iso: string) => iso ? new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" }) : "sin fecha";

/** Escritorio de pedidos: quién pidió, qué pidió y en qué quedó. El cambio se ve en el acto, pasa solo al siguiente y se puede deshacer. */
export function OrderDesk({ orders: initial, now, canWrite, showTenant = false, readOnlyNote }: {
  orders: readonly OrderGroup[];
  now: number;
  canWrite: boolean;
  showTenant?: boolean;
  readOnlyNote?: string;
}) {
  const [patches, setPatches] = useState<Record<string, Patch>>({});
  const orders = useMemo(() => initial.map((order) => patches[order.key] ? { ...order, ...patches[order.key] } : order), [initial, patches]);
  const [view, setView] = useState<OrderView>(() => initial.some((order) => order.status === "requested") ? "requested" : initial.some((order) => order.status === "contacted") ? "contacted" : initial.length ? "closed" : "requested");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const turn = useRef(0);

  const summary = orderDeskSummary(orders, now);
  const all = ordersIn(orders, view);
  const words = fold(query).split(/\s+/).filter(Boolean);
  const found = words.length ? all.filter((order) => { const text = fold(`${order.person} ${order.contact} ${orderItemsText(order)} ${order.message ?? ""} ${showTenant ? order.brand : ""}`); return words.every((word) => text.includes(word)); }) : all;
  const shown = found.slice(0, limit);
  const selected = found.find((order) => order.key === selectedKey) ?? found[0] ?? null;
  // El servidor acepta hasta cien productos por vez: se toman pedidos enteros hasta llegar a ese tope.
  let room: number = MAX_ORDERS_PER_CHANGE;
  const stale = staleOrders(orders, now).filter((order) => (room -= order.lines.length) >= 0);

  useEffect(() => {
    if (!notice || notice.tone === "bad") return;
    const timer = setTimeout(() => setNotice(null), 9_000);
    return () => clearTimeout(timer);
  }, [notice]);

  /** Mueve uno o varios pedidos juntos. `back` es la vuelta atrás: no ofrece deshacer otra vez. */
  const move = async (targets: readonly OrderGroup[], status: OrderStatus, reply: string | null | undefined, done: string, { back = false, spend = false }: { back?: boolean; spend?: boolean } = {}) => {
    const mine = ++turn.current;
    const expected = targets[0].status;
    const before = targets.map((order) => ({ key: order.key, patch: patches[order.key] }));
    const ids = targets.flatMap((order) => order.lines.map((line) => line.id));
    const stamp = new Date().toISOString();
    setBusy(targets[0].key); setNotice(null); setSweeping(false);
    setPatches((current) => {
      const next = { ...current };
      for (const order of targets) next[order.key] = { status, benefit: order.benefit ? { ...order.benefit, spentAt: spend ? stamp : null } : null, trail: { ...order.trail, reply: status === "requested" ? null : reply === undefined ? order.trail.reply : reply, at: { ...order.trail.at, [status]: stamp }, cancelledBy: status === "cancelled" ? "brand" : null } };
      return next;
    });
    // Al responder, se abre el siguiente; al deshacer, vuelve a quedar abierto el mismo.
    const index = found.findIndex((order) => order.key === targets[0].key);
    setSelectedKey(back ? targets[0].key : targets.length === 1 ? found[index + 1]?.key ?? found[index - 1]?.key ?? null : null);
    try {
      const result = await sendOrderChange({ ids, status, expected, reply, spend });
      window.dispatchEvent(new Event(PENDING_CHANGED_EVENT));
      if (targets.length === 1) setPatches((current) => ({ ...current, [targets[0].key]: { status, trail: result.trail, benefit: result.benefit } }));
      const note = result.skipped.length ? ` ${result.skipped.length === 1 ? "Un producto ya había cambiado" : `${result.skipped.length} productos ya habían cambiado`}: actualizá la pantalla.` : "";
      if (mine === turn.current) setNotice({ tone: "good", text: done + note, undo: back ? undefined : () => void undo(targets, status, expected, spend) });
    } catch (error) {
      setPatches((current) => { const next = { ...current }; for (const { key, patch } of before) { if (patch) next[key] = patch; else delete next[key]; } return next; });
      setSelectedKey(targets[0].key);
      if (mine === turn.current) setNotice({ tone: "bad", text: error instanceof Error ? error.message : "No se pudo guardar. El pedido quedó como estaba." });
    } finally { if (mine === turn.current) setBusy(null); }
  };
  const undo = (targets: readonly OrderGroup[], from: OrderStatus, to: OrderStatus, spent: boolean) => {
    setView(to === "requested" || to === "contacted" ? to : "closed");
    return move(targets.map((order) => ({ ...order, status: from })), to, targets[0].trail.reply, targets.length > 1 ? "Listo, los pedidos volvieron a como estaban." : spent ? "Listo, volvió a como estaba y los puntos se devolvieron." : "Listo, volvió a como estaba.", { back: true, spend: to === "completed" && Boolean(targets[0].benefit?.spentAt) });
  };
  const onListKey = (event: React.KeyboardEvent, index: number) => {
    const next = event.key === "ArrowDown" || event.key === "j" ? index + 1 : event.key === "ArrowUp" || event.key === "k" ? index - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const button = listRef.current?.querySelectorAll<HTMLButtonElement>("button[data-order]")[Math.min(Math.max(next, 0), shown.length - 1)];
    button?.focus(); button?.click();
  };

  return (
    <section className={styles.desk} aria-label="Pedidos para responder" data-testid="order-desk">
      <div className={styles.verdict} data-tone={summary.tone}>
        <span className={styles.seal} aria-hidden="true">{summary.tone === "good" ? <CheckCircle2 /> : summary.tone === "warn" ? <AlertTriangle /> : <Inbox />}</span>
        <div role="status"><h2>{summary.title}</h2><p>{summary.text}</p></div>
      </div>

      {canWrite && stale.length >= 3 && view === "requested" ? (
        <div className={styles.sweep}>
          <p><b>{stale.length} llevan más de {STALE_DAYS} días sin respuesta.</b> {sweeping ? "Cada persona va a leer esto en su cuenta:" : "Podés cerrarlos juntos con una explicación."}{sweeping ? <q>{STALE_REPLY}</q> : null}</p>
          {sweeping ? <span><button type="button" className={styles.main} disabled={busy !== null} onClick={() => void move(stale, "cancelled", STALE_REPLY, `${stale.length} pedidos cerrados con la explicación.`)}>Cerrar los {stale.length}</button><button type="button" onClick={() => setSweeping(false)}>Mejor no</button></span>
            : <button type="button" onClick={() => setSweeping(true)}>Cerrarlos juntos</button>}
        </div>
      ) : null}

      {orders.length ? (
        <div className={styles.bar}>
          <div className={styles.views} role="group" aria-label="Qué pedidos ver">
            {VIEWS.map(({ id, label }) => <button key={id} type="button" aria-pressed={view === id} onClick={() => { setView(id); setSelectedKey(null); setLimit(PAGE); setSweeping(false); }}>{label}<span>{ordersIn(orders, id).length}</span></button>)}
          </div>
          <label className={styles.search}><Search aria-hidden="true" /><span className="sr-only">Buscar un pedido por persona o producto</span><input type="search" value={query} placeholder="Persona o producto" autoComplete="off" onChange={(event) => { setQuery(event.target.value); setSelectedKey(null); setLimit(PAGE); }} /></label>
        </div>
      ) : null}

      <p className={styles.notice} role="status" data-tone={notice?.tone}>{notice ? <>{notice.tone === "good" ? <Check aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}<span>{notice.text}</span>{notice.undo ? <button type="button" disabled={busy !== null} onClick={notice.undo}><RotateCcw aria-hidden="true" />Deshacer</button> : null}</> : null}</p>

      {selected ? (
        <div className={styles.stage}>
          <ul ref={listRef} className={styles.list} aria-label={VIEWS.find((item) => item.id === view)!.label}>
            {shown.map((order, index) => (
              <li key={order.key} style={{ animationDelay: `${Math.min(index, 12) * 25}ms` }}>
                <button type="button" data-order aria-pressed={order.key === selected.key} onClick={() => { setSelectedKey(order.key); setNotice((current) => current?.undo ? current : null); }} onKeyDown={(event) => onListKey(event, index)}>
                  <Thumb image={order.lines[0].image} more={order.lines.length - 1} gift={Boolean(order.benefit)} />
                  <span className={styles.who}><b>{order.person}</b><small>{orderItemsText(order)}</small></span>
                  <span className={styles.when} data-late={order.status === "requested" && now - Date.parse(order.createdAt) > 2 * 86_400_000 || undefined}>{agoLabel(order.createdAt, now)}</span>
                </button>
              </li>
            ))}
            {found.length > shown.length ? <li><button type="button" className={styles.more} onClick={() => setLimit((value) => value + PAGE)}>Ver {Math.min(PAGE, found.length - shown.length)} más</button></li> : null}
          </ul>
          <OrderDetail key={selected.key} order={selected} now={now} busy={busy === selected.key} canWrite={canWrite} readOnlyNote={readOnlyNote} showTenant={showTenant}
            onMove={(status, reply, spend) => void move([selected], status, reply, spend ? `${selected.person} recibió el beneficio y se descontaron ${selected.benefit?.points} puntos.` : `El pedido de ${selected.person} ${DONE[status]}${selected.benefit?.spentAt ? ` y se devolvieron ${selected.benefit.points} puntos` : ""}.`, { spend })} />
        </div>
      ) : orders.length ? (
        <div className={styles.empty}><Inbox aria-hidden="true" /><p>{words.length ? `Ningún pedido coincide con «${query.trim()}».` : EMPTY[view]}</p>{words.length ? <button type="button" onClick={() => setQuery("")}>Borrar la búsqueda</button> : null}</div>
      ) : null}
    </section>
  );
}

function Thumb({ image, more = 0, gift = false }: { image: string | null; more?: number; gift?: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={styles.thumb} data-gift={gift || undefined} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- la foto la publica cada empresa desde su propio dominio */}
      {image && !broken ? <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} /> : gift ? <Gift /> : <Package />}
      {more > 0 ? <i>+{more}</i> : null}
    </span>
  );
}

function OrderDetail({ order, now, busy, canWrite, readOnlyNote, showTenant, onMove }: {
  order: OrderGroup; now: number; busy: boolean; canWrite: boolean; readOnlyNote?: string; showTenant: boolean;
  onMove: (status: OrderStatus, reply: string | null | undefined, spend?: boolean) => void;
}) {
  const [reply, setReply] = useState("");
  const [wrote, setWrote] = useState(false);
  const links = contactLinks(order);
  const isOpen = order.status === "requested" || order.status === "contacted";
  const benefit = order.benefit;
  const ideas = benefit ? BENEFIT_IDEAS : REPLY_IDEAS;
  const byCustomer = order.trail.cancelledBy === "customer";
  // Sin texto nuevo se conserva lo que ya se le había dicho.
  const text = reply.trim() || undefined;
  const steps: Array<{ label: string; at: string | undefined; on: boolean }> = [
    { label: "Lo pidió", at: order.createdAt, on: true },
    { label: "En conversación", at: order.trail.at.contacted, on: order.status !== "requested" && (order.status === "contacted" || Boolean(order.trail.at.contacted)) },
    { label: order.status === "cancelled" ? (byCustomer ? "Lo canceló la persona" : "Cancelado") : benefit ? "Entregado" : "Completado", at: order.trail.at[order.status === "cancelled" ? "cancelled" : "completed"], on: !isOpen },
  ];
  return (
    <article className={styles.detail} aria-busy={busy} data-status={order.status}>
      <div className={styles.top}>
        <span className={styles.avatar} aria-hidden="true"><UserRound /></span>
        <div><h3>{order.person}</h3><p>{order.contact}{showTenant ? ` · ${order.brand}` : ""}</p></div>
        <span className={styles.pill}>{busy ? <LoaderCircle className={styles.spin} aria-hidden="true" /> : null}{benefit && order.status === "completed" ? "Entregado" : STATUS[order.status]}</span>
      </div>

      <div className={styles.body}>
        <div>
          <h4>{benefit ? "Beneficio que pidió" : "Qué pidió"}</h4>
          <ul className={styles.items}>{order.lines.map((line) => <li key={line.id}><Thumb image={line.image} gift={Boolean(benefit)} /><span>{line.product}</span><b>{benefit ? `${benefit.points} puntos` : `${line.quantity} ${line.quantity === 1 ? "unidad" : "unidades"}`}</b></li>)}</ul>
          {benefit ? <p className={styles.points} data-spent={Boolean(benefit.spentAt) || undefined}>{benefit.spentAt ? <><Check aria-hidden="true" />Ya se descontaron {benefit.points} puntos.</> : order.status === "completed" ? "Se entregó sin descontar puntos." : "Todavía no se descontó ningún punto."}</p> : null}
        </div>
        <div className={styles.side}>
          {benefit?.needs.length && isOpen ? <div><h4>Antes de entregarlo</h4><ul className={styles.needs}>{benefit.needs.map((need) => <li key={need}>{NEED_TEXT[need]}</li>)}</ul></div> : null}
          {order.message ? <div><h4>Te escribió</h4><blockquote>{order.message}</blockquote></div> : null}
          {order.facts.length ? <dl>{order.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl> : null}
          {order.trail.reply ? <div><h4>Lo que le respondiste</h4><blockquote data-mine>{order.trail.reply}</blockquote></div> : null}
          {order.otherOrders ? <p className={styles.hint}>{order.otherOrders === 1 ? "Tiene otro pedido con vos." : `Tiene otros ${order.otherOrders} pedidos con vos.`}</p> : null}
        </div>
      </div>

      <ol className={styles.steps} aria-label="En qué quedó">{steps.map((step) => <li key={step.label} data-on={step.on || undefined} data-off={(step.on && order.status === "cancelled" && !isOpen && step === steps[2]) || undefined}><i aria-hidden="true" /><span>{step.label}</span><small>{step.on ? step.at ? shortDate(step.at) : "sin fecha" : "todavía no"}</small></li>)}</ol>

      {isOpen ? (
        <div className={styles.reach}>
          {links.whatsapp ? <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => setWrote(true)}><MessageCircle aria-hidden="true" />Escribir por WhatsApp</a> : null}
          {links.email ? <a href={links.email} onClick={() => setWrote(true)}><Mail aria-hidden="true" />Escribir un correo</a> : null}
          {!links.whatsapp && !links.email ? <p className={styles.hint}>No dejó un teléfono internacional ni un correo. La respuesta de abajo la va a leer en su cuenta.</p> : null}
        </div>
      ) : null}

      {!canWrite ? <p className={styles.hint}>{readOnlyNote ?? "Tu cuenta puede ver los pedidos, pero no responderlos."}</p>
        : isOpen ? (
          <div className={styles.answer}>
            <label htmlFor={`reply-${order.key}`}>Respuesta que va a leer en su cuenta <small>(opcional)</small></label>
            <input id={`reply-${order.key}`} type="text" value={reply} maxLength={MAX_BRAND_REPLY} autoComplete="off" placeholder={`Ej.: ${ideas.requested[0]}`} disabled={busy} onChange={(event) => setReply(event.target.value)} />
            <div className={styles.ideas} role="group" aria-label="Respuestas sugeridas">{ideas[order.status as "requested" | "contacted"].map((idea) => <button key={idea} type="button" aria-pressed={reply === idea} disabled={busy} onClick={() => setReply(reply === idea ? "" : idea)}>{idea}</button>)}</div>
            <div className={styles.actions}>
              {order.status === "requested" ? <button type="button" className={styles.main} data-nudge={wrote || undefined} disabled={busy} onClick={() => onMove("contacted", text)}><MessagesSquare aria-hidden="true" />{wrote ? "Ya le escribí: en conversación" : "En conversación"}</button> : null}
              {benefit ? <>
                <button type="button" className={order.status === "contacted" ? styles.main : undefined} disabled={busy} onClick={() => onMove("completed", text, true)}><Gift aria-hidden="true" />{benefit.points ? `Entregado: descontar ${benefit.points} puntos` : "Entregado"}</button>
                {benefit.points ? <button type="button" disabled={busy} onClick={() => onMove("completed", text)}>Entregado sin descontar</button> : null}
              </> : <button type="button" className={order.status === "contacted" ? styles.main : undefined} disabled={busy} onClick={() => onMove("completed", text)}><ShoppingBag aria-hidden="true" />Completado</button>}
              <div className={styles.decline} role="group" aria-label="No se puede: elegí el motivo que va a leer"><span><Ban aria-hidden="true" />No se puede:</span>{(benefit ? BENEFIT_DECLINES : DECLINE_REPLIES).map((reason) => <button key={reason} type="button" disabled={busy} onClick={() => onMove("cancelled", reason)}>{reason}</button>)}{text ? <button type="button" disabled={busy} onClick={() => onMove("cancelled", text)}>Cancelar con mi respuesta</button> : null}</div>
            </div>
          </div>
        ) : byCustomer ? <p className={styles.hint}>La persona avisó que ya no lo necesita. No hace falta responder.</p>
          : <div className={styles.actions}><button type="button" disabled={busy} onClick={() => onMove("contacted", undefined)}><RotateCcw aria-hidden="true" />{benefit?.spentAt ? `Volver a abrir y devolver ${benefit.points} puntos` : "Volver a abrir"}</button></div>}
      <p className={styles.last}>Pedido {agoLabel(order.createdAt, now)} · {shortDate(order.createdAt)}. {benefit ? "Pedirlo no reserva un cupo ni descuenta puntos: eso pasa cuando lo marcás entregado." : "Pedir no es pagar: el cobro y la entrega los acordás vos."}</p>
    </article>
  );
}
