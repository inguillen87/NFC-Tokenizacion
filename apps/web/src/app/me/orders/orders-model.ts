import { orderStatus, type OrderStatus } from "@product/core";

export type ConsumerOrderLine = { id: string; product: string; image: string | null; quantity: number };
export type ConsumerOrder = {
  key: string; brand: string; status: OrderStatus; lines: ConsumerOrderLine[]; createdAt: string;
  reply: string | null; repliedAt: string | null; at: Partial<Record<OrderStatus, string>>; cancelledBy: "brand" | "customer" | null;
  /** Un beneficio pedido con puntos. `spentAt` dice cuándo se descontaron, si se descontaron. */
  benefit: { id: string; points: number; spentAt: string | null } | null;
};
export type ConsumerOrdersSource = { status: "ready"; orders: ConsumerOrder[] } | { status: "unavailable"; orders: null };

const TOGETHER_MS = 10 * 60_000;
const record = (value: unknown): Record<string, unknown> | null => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const moment = (value: unknown) => { const date = new Date(text(value)); return text(value) && !Number.isNaN(date.getTime()) ? date.toISOString() : ""; };

/** Lo que se pidió junto a una misma marca se lee como un solo pedido. Una fila que no se entiende deja la fuente como no disponible: no se esconde. */
export function buildConsumerOrders(payload: unknown): ConsumerOrdersSource {
  const envelope = record(payload);
  if (envelope?.ok !== true || !Array.isArray(envelope.items)) return { status: "unavailable", orders: null };
  const orders: ConsumerOrder[] = [];
  const latest = new Map<string, ConsumerOrder>();
  const rows = envelope.items.map(record);
  if (rows.some((row) => !row || !text(row.id) || !orderStatus(row.status))) return { status: "unavailable", orders: null };
  const sorted = (rows as Array<Record<string, unknown>>).sort((a, b) => moment(b.created_at).localeCompare(moment(a.created_at)));
  for (const row of sorted) {
    const status = orderStatus(row.status)!;
    const createdAt = moment(row.created_at);
    const stamps = record(row.status_at) ?? {};
    const at: ConsumerOrder["at"] = {};
    for (const key of ["contacted", "completed", "cancelled"] as const) { const value = moment(stamps[key]); if (value) at[key] = value; }
    const cancelledBy = row.cancelled_by === "brand" || row.cancelled_by === "customer" ? row.cancelled_by : null;
    const reply = text(row.reply) || null;
    const line = { id: text(row.id), product: text(row.product_title) || "Producto sin nombre", image: /^(https:\/\/|\/(?!\/))/.test(text(row.product_image_url)) ? text(row.product_image_url) : null, quantity: Math.max(1, Math.trunc(Number(row.quantity)) || 1) };
    const bucket = [text(row.tenant_slug), status, cancelledBy ?? "", reply ?? ""].join("|");
    const ask = record(row.reward);
    const benefit = ask && text(ask.id) && typeof ask.points === "number" && Number.isSafeInteger(ask.points) ? { id: text(ask.id).toLowerCase(), points: ask.points, spentAt: moment(ask.spent_at) || null } : null;
    const near = benefit ? undefined : latest.get(bucket);
    if (near && near.createdAt && createdAt && Date.parse(near.createdAt) - Date.parse(createdAt) <= TOGETHER_MS) { near.lines.push(line); near.createdAt = createdAt; continue; }
    const order: ConsumerOrder = { key: line.id, brand: text(row.brand_name) || text(row.tenant_slug) || "Marca", status, lines: [line], createdAt, reply, repliedAt: moment(row.replied_at) || null, at, cancelledBy, benefit };
    orders.push(order);
    if (!benefit) latest.set(bucket, order);
  }
  return { status: "ready", orders };
}

/** Beneficios que ya están pedidos y siguen abiertos, por beneficio: así la tarjeta no ofrece pedirlos dos veces. */
export const openBenefitAsks = (orders: readonly ConsumerOrder[]): Record<string, "requested" | "contacted"> => Object.fromEntries(orders.flatMap((order) => order.benefit && (order.status === "requested" || order.status === "contacted") ? [[order.benefit.id, order.status] as const] : []));

export const isOpenOrder = (order: Pick<ConsumerOrder, "status">) => order.status === "requested" || order.status === "contacted";

const names = (brands: string[]) => { const list = [...new Set(brands)]; return list.length === 1 ? list[0] : list.length === 2 ? `${list[0]} y ${list[1]}` : `${list.length} marcas`; };
/** La frase que abre la pantalla: en qué está cada cosa, sin prometer stock ni entrega. */
export function ordersSummary(orders: readonly ConsumerOrder[]): { tone: "good" | "calm"; title: string; text: string } {
  const replied = orders.filter((order) => order.status === "contacted" && order.reply);
  const talking = orders.filter((order) => order.status === "contacted");
  const waiting = orders.filter((order) => order.status === "requested");
  const waitingText = waiting.length === 1 ? `${waiting[0].brand} todavía no respondió tu pedido.` : `${waiting.length} pedidos esperan respuesta de ${names(waiting.map((order) => order.brand))}.`;
  const brands = (list: ConsumerOrder[]) => new Set(list.map((order) => order.brand)).size;
  if (replied.length) return { tone: "good", title: `${names(replied.map((order) => order.brand))} ${brands(replied) === 1 ? "te respondió" : "te respondieron"}`, text: waiting.length ? waitingText : "Mirá qué te dijo y coordiná directo con la marca." };
  if (talking.length) return { tone: "good", title: `${names(talking.map((order) => order.brand))} ya ${brands(talking) === 1 ? "está" : "están"} con tu pedido`, text: waiting.length ? waitingText : "Te va a contactar para coordinar." };
  if (waiting.length) return { tone: "calm", title: waiting.length === 1 ? "Tu pedido ya le llegó a la marca" : brands(waiting) === 1 ? "Tus pedidos ya le llegaron a la marca" : "Tus pedidos ya les llegaron a las marcas", text: waitingText };
  return { tone: "calm", title: "No tenés pedidos en curso", text: "Los que ya terminaron quedan guardados acá." };
}

export async function cancelConsumerOrder(order: Pick<ConsumerOrder, "lines">) {
  let done = 0;
  const left = (reason: string) => new Error(done ? `Se canceló ${done === 1 ? "un producto" : `${done} productos`} y faltó el resto. Actualizá la pantalla y probá de nuevo.` : reason);
  for (const line of order.lines) {
    let response: Response;
    try { response = await fetch(`/api/consumer/purchases/${encodeURIComponent(line.id)}/cancel`, { method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: "{}" }); }
    catch { throw left("Sin conexión: el pedido sigue como estaba."); }
    if (response.ok) { done += 1; continue; }
    if (response.status === 401) throw left("Tu sesión venció. Volvé a entrar para cancelar el pedido.");
    if (response.status === 409) throw left("La marca acaba de cambiar este pedido. Actualizá la pantalla para ver en qué quedó.");
    throw left("No se pudo cancelar. El pedido sigue como estaba.");
  }
}
