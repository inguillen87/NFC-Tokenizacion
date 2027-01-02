import { orderStatus, orderTrail, readBenefitAsk, type BenefitAsk, type BenefitNeed, type OrderStatus, type OrderTrail } from "@product/core";
import { readContactActions } from "./contact-actions";

export type OrderLine = { id: string; product: string; image: string | null; quantity: number };
export type OrderGroup = {
  key: string;
  tenant: string;
  brand: string;
  person: string;
  contact: string;
  email: string | null;
  phone: string | null;
  status: OrderStatus;
  lines: OrderLine[];
  /** Lo que escribió la persona; los textos que arma el sitio se muestran como datos sueltos. */
  message: string | null;
  facts: Array<{ label: string; value: string }>;
  createdAt: string;
  trail: OrderTrail;
  otherOrders: number;
  /** Un beneficio del club que la persona pidió con sus puntos. Va siempre solo, nunca junto a productos. */
  benefit: BenefitAsk | null;
};

/** Motivos que se mandan de un toque y que la persona lee en su cuenta. */
export const DECLINE_REPLIES = ["Por ahora no tenemos stock.", "No hacemos envíos a tu zona.", "Ya teníamos otro pedido tuyo igual."] as const;
export const REPLY_IDEAS: Record<"requested" | "contacted", readonly string[]> = {
  requested: ["Te escribimos para coordinar la entrega.", "Estamos confirmando si hay stock."],
  contacted: ["¡Listo! Gracias por tu pedido.", "Ya está en camino."],
};
export const BENEFIT_DECLINES = ["Por ahora no está disponible.", "Ya no quedan cupos.", "No pudimos confirmar los requisitos."] as const;
export const BENEFIT_IDEAS: typeof REPLY_IDEAS = {
  requested: ["Traé tu documento y te lo damos.", "Te escribimos para elegir la fecha."],
  contacted: ["¡Que lo disfrutes!", "Te esperamos, mostrá este mensaje al llegar."],
};
/** Qué tiene que comprobar la marca antes de entregarlo. */
export const NEED_TEXT: Record<BenefitNeed, string> = {
  age_verification_required: "Comprobar que es mayor de edad, con su documento.",
  brand_conditions_review: "Confirmar que cumple las condiciones del beneficio.",
};
export const STALE_DAYS = 30;
export const STALE_REPLY = "No llegamos a responderte a tiempo. Si todavía lo querés, pedilo de nuevo y te contestamos.";
const DAY = 86_400_000;
/** Un envío del catálogo guarda una fila por producto; las que salen juntas se leen como un solo pedido. */
const TOGETHER_MS = 10 * 60_000;

const text = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").trim();
const cartOf = (message: string) => message.match(/\bcart-[a-z0-9]+\b/i)?.[0].toLowerCase() ?? null;
/** Una foto guardada como «/ruta» vive en el sitio público, no en el panel. */
const productImage = (value: unknown) => { const path = text(value); return /^https:\/\//.test(path) ? path : /^\/(?![/\\])/.test(path) ? `https://nexid.lat${path}` : null; };
const toIso = (value: unknown) => { const date = new Date(text(value)); return Number.isNaN(date.getTime()) ? "" : date.toISOString(); };

/** El sitio arma textos propios («Carrito cart-…», «Lista de solicitudes cart-…»): se separan de lo que escribió la persona. */
export function readOrderMessage(value: unknown): Pick<OrderGroup, "message" | "facts"> {
  const message = text(value);
  if (!message) return { message: null, facts: [] };
  if (!/^(Carrito|Lista de solicitudes) cart-/i.test(message)) return { message, facts: [] };
  const method = message.match(/Método elegido: ([^.]+)\./i)?.[1];
  const total = message.match(/Total estimado: (.+?)\.?$/i)?.[1];
  return { message: null, facts: [...(method ? [{ label: "Pago que prefiere", value: method }] : []), ...(total ? [{ label: "Total que vio en el sitio", value: total }] : [])] };
}

export function groupOrders(items: ReadonlyArray<Record<string, unknown>>): OrderGroup[] {
  const groups: OrderGroup[] = [];
  const open = new Map<string, OrderGroup>();
  const sorted = [...items].sort((a, b) => toIso(b.created_at).localeCompare(toIso(a.created_at)));
  for (const item of sorted) {
    const id = text(item.id);
    const status = orderStatus(item.status);
    if (!id || !status) continue;
    const email = text(item.email);
    const tenant = text(item.tenant_slug).toLowerCase();
    const contact = [email, text(item.phone)].filter(Boolean).join(" · ");
    const who = text(item.consumer_id) || contact;
    const cart = cartOf(text(item.consumer_message));
    const createdAt = toIso(item.created_at);
    const line: OrderLine = { id, product: text(item.product_title) || "Producto sin nombre", image: productImage(item.product_image_url), quantity: Math.max(1, Math.trunc(Number(item.quantity)) || 1) };
    const trail = orderTrail(item.source_context_json);
    const benefit = readBenefitAsk(item.source_context_json);
    const bucket = `${tenant}|${who}|${status}|${trail.cancelledBy ?? ""}|${trail.reply ?? ""}|${cart ?? ""}`;
    const near = benefit ? undefined : open.get(bucket);
    if (near && (cart || (createdAt && Date.parse(near.createdAt) - Date.parse(createdAt) <= TOGETHER_MS))) {
      near.lines.push(line);
      near.createdAt = createdAt || near.createdAt;
      if (!near.message) near.message = readOrderMessage(item.consumer_message).message;
      continue;
    }
    const reach = readContactActions(contact);
    const group: OrderGroup = {
      key: id, tenant, brand: text(item.tenant_name) || tenant, contact: contact || "Sin datos de contacto",
      person: text(item.display_name) || email.split("@")[0] || text(item.phone) || "Cliente sin nombre",
      email: reach.email, phone: reach.phone, status, lines: [line], ...readOrderMessage(item.consumer_message), createdAt, trail, otherOrders: 0, benefit,
    };
    groups.push(group);
    if (!benefit) open.set(bucket, group);
  }
  const perPerson = new Map<string, number>();
  const personKey = (group: OrderGroup) => `${group.tenant}|${group.contact}`;
  for (const group of groups) perPerson.set(personKey(group), (perPerson.get(personKey(group)) ?? 0) + 1);
  return groups.map((group) => ({ ...group, otherOrders: (perPerson.get(personKey(group)) ?? 1) - 1 }));
}

export type OrderView = "requested" | "contacted" | "closed";
export const inView = (group: Pick<OrderGroup, "status">, view: OrderView) => view === "closed" ? group.status === "completed" || group.status === "cancelled" : group.status === view;
/** Los que esperan van del más viejo al más nuevo: el que más esperó va primero. Los cerrados, al revés. */
export function ordersIn(groups: readonly OrderGroup[], view: OrderView) {
  const list = groups.filter((group) => inView(group, view));
  return view === "closed" ? list : [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
const ageDays = (iso: string, now: number) => iso ? Math.max(0, Math.floor((now - Date.parse(iso)) / DAY)) : 0;
export const staleOrders = (groups: readonly OrderGroup[], now: number) => groups.filter((group) => group.status === "requested" && ageDays(group.createdAt, now) >= STALE_DAYS);

export function agoLabel(iso: string, now: number) {
  if (!iso) return "fecha no informada";
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 2) return "recién";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = ageDays(iso, now);
  if (days < 2) return "ayer";
  if (days < 60) return `hace ${days} días`;
  const months = Math.round(days / 30.4);
  return months < 24 ? `hace ${months} meses` : `hace ${Math.round(days / 365)} años`;
}

export function orderDeskSummary(groups: readonly OrderGroup[], now: number): { tone: "good" | "calm" | "warn"; title: string; text: string } {
  const waiting = ordersIn(groups, "requested");
  const talking = groups.filter((group) => group.status === "contacted").length;
  const talkingText = talking ? `${talking === 1 ? "Hay 1" : `Hay ${talking}`} en conversación.` : "";
  if (!waiting.length) return { tone: "good", title: groups.length ? "No hay pedidos esperando respuesta" : "Todavía no llegaron pedidos", text: groups.length ? talkingText || "Los nuevos aparecen acá apenas llegan." : "Cuando alguien pida un producto desde su cuenta, lo vas a ver y responder acá." };
  const oldest = waiting[0];
  return {
    tone: ageDays(oldest.createdAt, now) >= 2 ? "warn" : "calm",
    title: waiting.length === 1 ? "1 pedido espera tu respuesta" : `${waiting.length} pedidos esperan tu respuesta`,
    text: [waiting.length === 1 ? `Llegó ${agoLabel(oldest.createdAt, now)}.` : `El que más espera llegó ${agoLabel(oldest.createdAt, now)}.`, talkingText].filter(Boolean).join(" "),
  };
}

export const orderItemsText = (group: Pick<OrderGroup, "lines">) => group.lines.map((line) => line.quantity > 1 ? `${line.quantity} × ${line.product}` : line.product).join(", ");
export function contactLinks(group: OrderGroup) {
  const greeting = `Hola, ¿cómo estás? Te escribimos de ${group.brand} por ${group.benefit ? "el beneficio que pediste" : "tu pedido"}: ${orderItemsText(group)}. ¿Te sigue interesando?`;
  return {
    whatsapp: group.phone ? `https://wa.me/${group.phone}?text=${encodeURIComponent(greeting)}` : null,
    email: group.email ? `mailto:${group.email}?subject=${encodeURIComponent(`${group.benefit ? "Tu beneficio" : "Tu pedido"} en ${group.brand}`)}&body=${encodeURIComponent(greeting)}` : null,
  };
}

const FAILURES: Readonly<Record<string, string>> = {
  order_changed: "Este pedido cambió mientras lo mirabas: lo movió alguien del equipo o lo canceló la persona. Actualizá la pantalla.",
  benefit_points_short: "La persona ya no tiene puntos suficientes para este beneficio. No se descontó nada. Podés entregarlo sin descontar.",
  benefit_out_of_stock: "Este beneficio ya no tiene cupos. No se descontó nada. Podés sumar cupos en Beneficios o entregarlo sin descontar.",
  order_open_duplicate: "La persona ya hizo otro pedido de este producto, que sigue abierto. Respondé ese.",
};
export type OrderChange = { ids: string[]; status: OrderStatus; expected: OrderStatus; reply?: string | null; spend?: boolean };
export type OrderChangeResult = { trail: OrderTrail; benefit: BenefitAsk | null; skipped: string[] };

export async function sendOrderChange({ ids, status, expected, reply, spend }: OrderChange): Promise<OrderChangeResult> {
  let response: Response;
  try {
    response = await fetch("/api/admin/consumer-portal/order-requests", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids, status, expected, ...(reply === undefined ? {} : { reply }), ...(spend ? { spend: true } : {}) }) });
  } catch {
    throw new Error("Sin conexión: el pedido quedó como estaba.");
  }
  const body = await response.json().catch(() => null) as { ok?: boolean; reason?: string; updated?: Array<{ source_context_json?: unknown }>; skipped?: string[] } | null;
  if (response.ok && body?.ok === true && Array.isArray(body.updated) && body.updated.length) return { trail: orderTrail(body.updated[0].source_context_json), benefit: readBenefitAsk(body.updated[0].source_context_json), skipped: body.skipped ?? [] };
  if (response.status === 401 || response.status === 403) throw new Error("Tu cuenta puede ver los pedidos, pero no responderlos. Pedile ese permiso a quien administra la empresa.");
  if (response.status === 429) throw new Error("Hubo demasiados cambios seguidos. Esperá un momento y repetilo.");
  throw new Error(FAILURES[String(body?.reason ?? "")] ?? "No se pudo guardar. El pedido quedó como estaba.");
}
