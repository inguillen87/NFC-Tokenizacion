"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Clock, Gift, MessageCircleReply, MessagesSquare, Package, PackageCheck, Store, TriangleAlert, X } from "lucide-react";
import { LocalMoment, useDeviceClock } from "../_components/local-moment";
import { PortalTabs } from "../_components/portal-tabs";
import { cancelConsumerOrder, isOpenOrder, ordersSummary, type ConsumerOrder } from "./orders-model";
import styles from "./orders.module.css";

const LABEL = { requested: "Esperando respuesta", contacted: "En conversación", completed: "Completado", cancelled: "Cancelado" } as const;
/** El día del teléfono: a la noche, en UTC ya es mañana. Hasta conocer su zona horaria se usa la de Argentina. */
const day = (iso: string, device = false) => new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric", timeZone: device ? undefined : "America/Argentina/Buenos_Aires" });

/** Pedidos de la persona: en qué está cada uno, qué le respondió la marca y cómo retirarlo si ya no lo necesita. */
export function OrdersClient({ orders: initial }: { orders: readonly ConsumerOrder[] }) {
  const [cancelled, setCancelled] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<Record<string, string>>({});
  const orders = useMemo<ConsumerOrder[]>(() => initial.map((order) => cancelled[order.key] ? { ...order, status: "cancelled", cancelledBy: "customer", at: { ...order.at, cancelled: cancelled[order.key] } } : order), [initial, cancelled]);
  const summary = ordersSummary(orders);
  // El pedido que se acaba de cancelar se queda a la vista donde estaba: así se ve que funcionó.
  const open = orders.filter((order) => isOpenOrder(order) || cancelled[order.key]);
  const closed = orders.filter((order) => !isOpenOrder(order) && !cancelled[order.key]);

  const cancel = async (order: ConsumerOrder) => {
    setFailed((all) => ({ ...all, [order.key]: "" }));
    setCancelled((all) => ({ ...all, [order.key]: new Date().toISOString() }));
    try { await cancelConsumerOrder(order); }
    catch (error) {
      setCancelled((all) => { const rest = { ...all }; delete rest[order.key]; return rest; });
      setFailed((all) => ({ ...all, [order.key]: error instanceof Error ? error.message : "No se pudo cancelar. El pedido sigue como estaba." }));
    }
  };

  if (!orders.length) return (
    <section className={styles.empty} data-testid="orders-empty">
      <span aria-hidden="true"><Package /></span>
      <h2>Todavía no pediste nada</h2>
      <p>Elegí un producto en el catálogo y pedíselo a la marca. Acá vas a ver cuándo te responde y en qué quedó.</p>
      <Link href="/me/marketplace" prefetch={false}>Ver el catálogo<ArrowRight aria-hidden="true" /></Link>
    </section>
  );
  const list = (items: ConsumerOrder[], none: string) => items.length
    ? <ul className={styles.list}>{items.map((order, index) => <li key={order.key} style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}><OrderCard order={order} error={failed[order.key]} onCancel={() => void cancel(order)} /></li>)}</ul>
    : <p className={styles.none}>{none}</p>;
  return (
    <div className={styles.orders} data-testid="consumer-orders">
      <div className={styles.summary} data-tone={summary.tone}>
        <span aria-hidden="true">{summary.tone === "good" ? <MessageCircleReply /> : <Clock />}</span>
        <div role="status"><h2>{summary.title}</h2><p>{summary.text}</p></div>
        <Link href="/me/marketplace" prefetch={false}><Store aria-hidden="true" />Ver el catálogo</Link>
      </div>
      <PortalTabs label="Mis pedidos" initial={open.length ? "en-curso" : "terminados"} tabs={[
        { id: "en-curso", label: "En curso", count: open.filter(isOpenOrder).length, content: list(open, "No tenés pedidos en curso.") },
        { id: "terminados", label: "Terminados", count: closed.length, content: list(closed, "Todavía no terminó ningún pedido.") },
      ]} />
    </div>
  );
}

function OrderCard({ order, error, onCancel }: { order: ConsumerOrder; error?: string; onCancel: () => void }) {
  const [asking, setAsking] = useState(false);
  const device = useDeviceClock();
  const open = isOpenOrder(order);
  const off = order.status === "cancelled";
  const steps = [
    { label: "Lo pediste", at: order.createdAt, done: true },
    { label: "Te responden", at: order.at.contacted ?? (order.status === "contacted" ? order.repliedAt ?? "" : ""), done: order.status === "contacted" || order.status === "completed" || Boolean(order.at.contacted) },
    { label: off ? order.cancelledBy === "customer" ? "Lo cancelaste" : "Cancelado" : order.benefit ? "Lo recibiste" : "Completado", at: order.at[off ? "cancelled" : "completed"] ?? "", done: !open },
  ];
  return (
    <article className={styles.card} data-status={order.status} aria-label={`Pedido a ${order.brand}`}>
      <div className={styles.top}><h3>{order.brand}</h3><span className={styles.pill}>{order.status === "completed" ? <PackageCheck aria-hidden="true" /> : order.status === "contacted" ? <MessagesSquare aria-hidden="true" /> : off ? <X aria-hidden="true" /> : <Clock aria-hidden="true" />}{off && order.cancelledBy === "customer" ? "Lo cancelaste" : LABEL[order.status]}</span></div>
      <ul className={styles.items}>{order.lines.map((line) => <li key={line.id}><Photo source={line.image} gift={Boolean(order.benefit)} /><span>{line.product}</span><b>{order.benefit ? `${order.benefit.points} pts` : line.quantity > 1 ? `× ${line.quantity}` : ""}</b></li>)}</ul>
      {order.reply ? <figure className={styles.reply}><figcaption>{order.brand} te respondió{order.repliedAt ? <> · <LocalMoment dateTime={order.repliedAt} fallback={day(order.repliedAt)} /></> : null}</figcaption><blockquote>{order.reply}</blockquote></figure> : null}
      <ol className={styles.steps} aria-label="En qué está">{steps.map((step, index) => <li key={step.label} data-done={step.done || undefined} data-off={(off && index === 2) || undefined} aria-current={step.done && !steps[index + 1]?.done ? "step" : undefined}><i aria-hidden="true">{step.done ? off && index === 2 ? <X /> : <Check /> : null}</i><span>{step.label}</span><small>{step.at ? day(step.at, device) : ""}</small></li>)}</ol>
      {open ? (
        <div className={styles.foot}>
          <p>{order.benefit ? order.status === "requested" ? "La marca confirma los requisitos y cómo usarlo. Todavía no se descontó ningún punto." : "Los puntos se descuentan recién cuando la marca te lo entrega." : order.status === "requested" ? "La marca te confirma stock, precio y entrega. Pedir no te cobra nada." : "Coordiná el pago y la entrega directo con la marca."}</p>
          {asking ? <span role="group" aria-label={`¿Cancelar el pedido a ${order.brand}?`}><button type="button" autoFocus onClick={() => { setAsking(false); onCancel(); }}>Sí, cancelar</button><button type="button" onClick={() => setAsking(false)}>No, lo quiero</button></span>
            : <button type="button" onClick={() => setAsking(true)}>Ya no lo necesito</button>}
        </div>
      ) : null}
      {order.benefit && order.status === "completed" ? <p className={styles.spent}>{order.benefit.spentAt ? `Se descontaron ${order.benefit.points} puntos de tu club.` : "No se descontaron puntos."}</p> : null}
      <p className={styles.error} role="alert">{error ? <><TriangleAlert aria-hidden="true" />{error}</> : null}</p>
    </article>
  );
}

function Photo({ source, gift = false }: { source: string | null; gift?: boolean }) {
  const [broken, setBroken] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element -- la publica cada marca desde su propio dominio
  return <span className={styles.photo} aria-hidden="true">{source && !broken ? <img src={source} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} /> : gift ? <Gift /> : <Package />}</span>;
}
