"use client";

import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { knownTenantName } from "../lib/tenant-display-name";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  Package,
  RefreshCw,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import type {
  CustomerSignal,
  CustomerSignalCollections,
  CustomerSignalKind,
} from "../lib/customer-signal-timeline";
import { customerSignalMatchesQuery } from "../lib/customer-signal-timeline";
import { readContactActions } from "../lib/contact-actions";
import { signalIsReachable, signalIsWaiting } from "../lib/signal-attention";
import { SupportTicketDetails } from "./support-ticket-details";
import styles from "./customer-signal-timeline.module.css";

type CustomerSignalTimelineProps = {
  signals: CustomerSignal[];
  collections: CustomerSignalCollections;
  query?: string;
  ticketEntry?: { label: string; available: (reference: unknown) => boolean; disabled: boolean; onOpen: (reference: string) => void };
};

const KIND_COPY: Record<CustomerSignalKind, { label: string; plural: string; icon: typeof Inbox }> = {
  lead: { label: "Prospecto", plural: "Prospectos", icon: Inbox },
  ticket: { label: "Ticket", plural: "Tickets", icon: MessageSquare },
  order: { label: "Pedido", plural: "Pedidos", icon: Package },
};

const SOURCE_COPY = {
  leads: { label: "Prospectos", kind: "lead" as const },
  tickets: { label: "Tickets", kind: "ticket" as const },
  orders: { label: "Pedidos", kind: "order" as const },
};

const CLOSED = "";
const PAGE = 12;
const WIDE = "(min-width: 1024px)";
const subscribeWide = (notify: () => void) => {
  const media = window.matchMedia(WIDE);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
const readWide = () => window.matchMedia(WIDE).matches;
const signalKey = (signal: CustomerSignal) => `${signal.kind}-${signal.id}`;

function formatShort(value: string | null) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.valueOf())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-AR", date.getFullYear() === new Date().getFullYear() ? { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" } : { day: "numeric", month: "short", year: "2-digit", timeZone: "America/Argentina/Buenos_Aires" }).format(date);
}

function formatMoment(value: string | null) {
  if (!value) return "Fecha no informada";
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "Fecha no informada";
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short", hour12: false,
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(date);
}

function availabilityCopy(
  availability: CustomerSignalCollections[keyof CustomerSignalCollections]["availability"],
  source: CustomerSignalCollections[keyof CustomerSignalCollections]["source"],
  count: number,
) {
  if (availability === "access_denied") return { label: "Sin permiso", tone: "amber" };
  if (availability === "upstream_error") return { label: "Error de origen", tone: "rose" };
  if (availability === "invalid_payload") return { label: "Respuesta no válida", tone: "rose" };
  if (availability === "unreachable") return { label: "Fuente sin conexión", tone: "rose" };
  if (source === "demo") return { label: count ? `Demo · ${count}` : "Demo sin registros", tone: "violet" };
  return { label: count ? `Producción · ${count}` : "Vacío confirmado", tone: "emerald" };
}

const SIGNAL_STATUS_LABEL: Record<string, string> = {
  new: "Nuevo", open: "Abierto", requested: "Solicitado", pending: "Pendiente", contacted: "Contactado", qualified: "Calificado",
  won: "Ganado", lost: "Perdido", closed: "Cerrado", resolved: "Resuelto", in_progress: "En curso", cancelled: "Cancelado", canceled: "Cancelado", paid: "Pagado", confirmed: "Confirmado",
};
const SIGNAL_CHANNEL_LABEL: Record<string, string> = {
  twilio_whatsapp_campaign: "Campaña de WhatsApp", whatsapp: "WhatsApp", whatsapp_campaign: "Campaña de WhatsApp", web: "Sitio web", web_form: "Formulario web",
  assistant: "Asistente", chatbot: "Asistente", sun_passport: "Pasaporte del producto", passport: "Pasaporte del producto", email: "Correo", marketplace: "Marketplace",
};
const SIGNAL_INTEREST_LABEL: Record<string, string> = {
  voucher_claim: "Canje de beneficio", reward_claim: "Canje de beneficio", warranty: "Garantía", warranty_claim: "Reclamo de garantía", tasting: "Cata",
  tour: "Visita", club: "Club", membership: "Membresía", purchase: "Compra", reorder: "Recompra", distributor: "Distribución", partnership: "Alianza comercial", demo: "Demostración",
};
function humanSignalCode(value: string | null | undefined, labels: Record<string, string>) {
  const raw = String(value ?? "").trim();
  return labels[raw.toLowerCase()] ?? raw;
}
function humanSignalTitle(title: string) {
  const match = /^Interés registrado: (.+)$/.exec(title);
  return match ? `Interés registrado: ${humanSignalCode(match[1], SIGNAL_INTEREST_LABEL)}` : title;
}

export function CustomerSignalTimeline({ signals, collections, query = "", ticketEntry }: CustomerSignalTimelineProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [kindFilter, setKindFilter] = useState<"all" | CustomerSignalKind>("all");
  const [onlyWaiting, setOnlyWaiting] = useState(false);
  const [onlyReachable, setOnlyReachable] = useState(false);
  const [selectedKey, setSelectedKey] = useState(CLOSED);
  const [limit, setLimit] = useState(PAGE);
  const normalizedQuery = query.trim().toLocaleLowerCase("es");

  const filteredSignals = useMemo(() => signals.filter((signal) => {
    if (kindFilter !== "all" && signal.kind !== kindFilter) return false;
    if (onlyWaiting && !signalIsWaiting(signal)) return false;
    if (onlyReachable && !signalIsReachable(signal)) return false;
    return customerSignalMatchesQuery(signal, normalizedQuery);
  }), [kindFilter, normalizedQuery, onlyReachable, onlyWaiting, signals]);

  const wide = useSyncExternalStore(subscribeWide, readWide, () => true);
  const visibleSignals = wide ? filteredSignals : filteredSignals.slice(0, limit);
  // En escritorio siempre hay una ficha abierta; en el celular se abre debajo de la fila que se toca.
  const openSignal = filteredSignals.find((signal) => signalKey(signal) === selectedKey) ?? (wide ? filteredSignals[0] : undefined);
  const openKey = openSignal ? signalKey(openSignal) : CLOSED;

  const moveThroughList = (event: React.KeyboardEvent<HTMLOListElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-row]")];
    const index = rows.indexOf(document.activeElement as HTMLButtonElement);
    const next = index < 0 ? undefined : rows[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
    if (wide) next.click();
  };

  const counts = useMemo(() => signals.reduce<Record<CustomerSignalKind, number>>((result, signal) => {
    result[signal.kind] += 1;
    return result;
  }, { lead: 0, ticket: 0, order: 0 }), [signals]);

  const waitingCount = useMemo(() => signals.filter(signalIsWaiting).length, [signals]);
  const reachableCount = useMemo(() => signals.filter(signalIsReachable).length, [signals]);
  const sourceEntries = Object.entries(SOURCE_COPY) as Array<[keyof CustomerSignalCollections, typeof SOURCE_COPY[keyof typeof SOURCE_COPY]]>;
  const unavailableCount = sourceEntries.filter(([key]) => collections[key].availability !== "ready").length;
  const demoCount = sourceEntries.filter(([key]) => collections[key].source === "demo").length;
  const readyCount = sourceEntries.length - unavailableCount;

  const renderDetail = (signal: CustomerSignal) => {
    const kind = KIND_COPY[signal.kind];
    const reach = readContactActions(signal.contact);
    return (
      <>
      <article className="min-w-0 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-300">{kind.label}</span>
          <span className={signal.source === "demo" ? "rounded-full border border-violet-300/25 bg-violet-400/10 px-2 py-0.5 text-[11px] font-black uppercase tracking-[0.12em] text-violet-200" : "rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-black uppercase tracking-[0.12em] text-emerald-200"}>
            {signal.source === "demo" ? "Demo" : "Producción"}
          </span>
          {signal.status ? <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">{humanSignalCode(signal.status, SIGNAL_STATUS_LABEL)}</span> : null}
        </div>
        <h3 className="mt-3 text-lg font-black text-white">{humanSignalTitle(signal.title)}</h3>
        <p className="mt-1 flex items-center gap-2 text-sm font-bold text-slate-300">
          <UserRound className="h-4 w-4 text-slate-500" />
          {signal.subject}
        </p>
        {signal.source === "production" && (reach.phone || reach.email) ? (
          <div className={styles.reply}>
            {reach.phone ? <a href={`https://wa.me/${reach.phone}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Responder por WhatsApp<span className="sr-only"> (abre otra ventana)</span></a> : null}
            {reach.email ? <a href={`mailto:${reach.email}?subject=${encodeURIComponent(humanSignalTitle(signal.title))}`}><Mail aria-hidden="true" />Responder por correo</a> : null}
          </div>
        ) : null}
        {signal.ticket ? <SupportTicketDetails ticket={signal.ticket} /> : signal.summary ? <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-400">{signal.summary}</p> : null}
        {signal.kind === "ticket" && signal.source === "production" && signal.ticket?.reference && ticketEntry?.available(signal.ticket.reference) ? (
          <button type="button" data-testid="ticket-entry-signal" disabled={ticketEntry.disabled}
            className="mt-4 min-h-11 rounded-xl border border-cyan-300/30 px-4 py-2 text-sm font-semibold text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500 disabled:opacity-50"
            onClick={() => { if (!ticketEntry.disabled && ticketEntry.available(signal.ticket!.reference)) ticketEntry.onOpen(signal.ticket!.reference!); }}>{ticketEntry.label}</button>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
          <time dateTime={signal.occurredAt || undefined}>{formatMoment(signal.occurredAt)}</time>
          {signal.company && signal.company !== signal.subject ? <span>Empresa: {knownTenantName(signal.company)}</span> : null}
          {signal.channel ? <span>Canal informado: {humanSignalCode(signal.channel, SIGNAL_CHANNEL_LABEL)}</span> : null}
        </div>
      </article>

      <aside className="rounded-2xl border border-white/10 bg-slate-950/70 p-4" aria-label={`Contexto operativo de ${signal.title}`}>
        <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Contexto para actuar</p>
        <dl className="mt-3 space-y-3">
          {signal.owner ? (
            <div><dt className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">Responsable informado</dt><dd className="mt-1 text-sm font-bold text-white">{signal.owner}</dd></div>
          ) : null}
          {signal.objective ? (
            <div><dt className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">{signal.objectiveLabel}</dt><dd className="mt-1 text-sm font-bold text-white">{humanSignalCode(signal.objective, SIGNAL_INTEREST_LABEL)}</dd></div>
          ) : null}
          {signal.nextAction ? (
            <div className="rounded-xl border border-cyan-300/20 bg-cyan-400/10 p-3"><dt className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.12em] text-cyan-200"><ArrowRight className="h-3.5 w-3.5" />Próxima acción informada</dt><dd className="mt-1 text-sm font-black text-white">{signal.nextAction}</dd></div>
          ) : null}
        </dl>
        {!signal.owner && !signal.objective && !signal.nextAction ? (
          <p className="mt-3 text-xs leading-5 text-slate-400">La fuente no informó responsable, objetivo operativo ni próxima acción.</p>
        ) : null}
        {!signal.nextAction ? (
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><CheckCircle2 className="h-3.5 w-3.5" />Próxima acción no informada por la fuente.</p>
        ) : null}
      </aside>
      </>
    );
  };

  return (
    <section
      className="overflow-hidden rounded-3xl border border-white/10 bg-slate-950/70 shadow-[0_26px_80px_rgba(15,23,42,0.16)]"
      data-testid="customer-signal-timeline"
    >
      <header className="border-b border-white/10 bg-slate-900/70 px-5 py-3 sm:px-6">
        <div className="flex justify-between gap-3 lg:items-start">
          <div className="max-w-3xl">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-cyan-300">Señales de cliente</p>
            <h2 className="mt-1 text-xl font-black tracking-tight text-white">
              Qué hay para responder
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400 max-sm:hidden">
              Prospectos, consultas y pedidos en orden. Elegí uno para ver el detalle y responder.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
            <button
              type="button"
              onClick={() => startRefresh(() => router.refresh())}
              disabled={isRefreshing}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-slate-200 transition hover:border-cyan-300/30 hover:text-cyan-200 disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
              <span className="max-sm:sr-only">{isRefreshing ? "Actualizando" : "Actualizar"}</span>
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2" data-phone-rail aria-label="Estado de fuentes">
          {sourceEntries.map(([key, copy]) => {
            const state = collections[key];
            const stateCopy = availabilityCopy(state.availability, state.source, counts[copy.kind]);
            return (
              <div key={key} className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-1.5" data-source-state={state.availability}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-black uppercase tracking-[0.12em] text-slate-300">{copy.label}</span>
                  <span className={`rounded-full border px-2.5 py-1 text-[11px] font-black uppercase tracking-[0.1em] ${
                    stateCopy.tone === "emerald"
                      ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-200"
                      : stateCopy.tone === "violet"
                        ? "border-violet-300/25 bg-violet-400/10 text-violet-200"
                        : stateCopy.tone === "amber"
                          ? "border-amber-300/25 bg-amber-400/10 text-amber-200"
                          : "border-rose-300/25 bg-rose-400/10 text-rose-200"
                  }`}>
                    {stateCopy.label}
                  </span>
                </div>
              </div>
            );
          })}
          <p className="text-[11px] text-slate-500 lg:ml-auto">Datos al momento de cargar. Esta vista no afirma tiempo real.</p>
        </div>

        {unavailableCount ? (
          <div className="mt-4 flex gap-3 rounded-2xl border border-amber-300/25 bg-amber-400/10 p-4 text-sm text-amber-100" role="status">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              Vista parcial: {unavailableCount} {unavailableCount === 1 ? "fuente no confirmó" : "fuentes no confirmaron"} su estado.
              Sus ausencias no se contabilizan como cero actividad.
            </p>
          </div>
        ) : null}

        {demoCount ? (
          <div className="mt-4 rounded-2xl border border-violet-300/25 bg-violet-400/10 p-4 text-sm text-violet-100" role="status">
            Los registros marcados como demo están aislados y no representan clientes ni actividad productiva.
          </div>
        ) : null}
      </header>

      <div className="px-4 py-4 sm:px-6">
        <div className="mb-3 flex flex-wrap gap-2" data-phone-rail aria-label="Filtrar señales por tipo">
          <button type="button" aria-pressed={kindFilter === "all"} onClick={() => setKindFilter("all")} className={kindFilter === "all" ? "rounded-full border border-cyan-300/30 bg-cyan-400/10 px-4 py-2 text-xs font-black text-cyan-200" : "rounded-full border border-white/10 bg-slate-900/70 px-4 py-2 text-xs font-bold text-slate-400"}>
            Todas · {signals.length}
          </button>
          {(Object.keys(KIND_COPY) as CustomerSignalKind[]).map((kind) => (
            <button key={kind} type="button" aria-pressed={kindFilter === kind} onClick={() => setKindFilter(kind)} className={kindFilter === kind ? "rounded-full border border-cyan-300/30 bg-cyan-400/10 px-4 py-2 text-xs font-black text-cyan-200" : "rounded-full border border-white/10 bg-slate-900/70 px-4 py-2 text-xs font-bold text-slate-400"}>
              {KIND_COPY[kind].plural} · {counts[kind]}
            </button>
          ))}
          <span className={styles.quick} role="group" aria-label="Filtros rápidos">
            <button type="button" aria-pressed={onlyWaiting} disabled={!waitingCount && !onlyWaiting} onClick={() => setOnlyWaiting(!onlyWaiting)}><Clock3 aria-hidden="true" />Por atender <b>{waitingCount}</b></button>
            <button type="button" aria-pressed={onlyReachable} disabled={!reachableCount && !onlyReachable} onClick={() => setOnlyReachable(!onlyReachable)}><MessageCircle aria-hidden="true" />Con contacto directo <b>{reachableCount}</b></button>
          </span>
        </div>

        {filteredSignals.length ? (
          <div className={styles.inbox} data-testid="signal-inbox">
            <ol className={styles.list} aria-label="Señales, de la más nueva a la más vieja" onKeyDown={moveThroughList}>
              {visibleSignals.map((signal) => {
                const Icon = KIND_COPY[signal.kind].icon;
                const key = signalKey(signal);
                const isOpen = key === openKey;
                return (
                  <li key={key}>
                    <button type="button" className={styles.row} data-row="" aria-current={isOpen ? "true" : undefined} aria-expanded={wide ? undefined : isOpen}
                      onClick={() => setSelectedKey(isOpen && !wide ? CLOSED : key)}>
                      <span className={styles.rowIcon} aria-hidden="true"><Icon className="h-4 w-4" /></span>
                      <span className={styles.rowText}>
                        <b>{humanSignalTitle(signal.title)}</b>
                        <span>{signal.subject}</span>
                      </span>
                      <span className={styles.rowMeta}>
                        <time dateTime={signal.occurredAt || undefined}>{formatShort(signal.occurredAt)}</time>
                        {signal.status ? <em>{humanSignalCode(signal.status, SIGNAL_STATUS_LABEL)}</em> : null}
                      </span>
                    </button>
                    {!wide && isOpen ? <div className={styles.inline}>{renderDetail(signal)}</div> : null}
                  </li>
                );
              })}
              {visibleSignals.length < filteredSignals.length ? (
                <li><button type="button" className={styles.more} onClick={() => setLimit(limit + PAGE)}>Mostrar {Math.min(PAGE, filteredSignals.length - visibleSignals.length)} más</button></li>
              ) : null}
            </ol>
            {wide && openSignal ? (
              <div key={openKey} className={styles.detail} role="region" aria-label="Detalle de la señal" tabIndex={0}>{renderDetail(openSignal)}</div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/20 bg-slate-900/70 px-5 py-12 text-center" role="status">
            <Inbox className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-3 text-base font-black text-white">
              {signals.length
                ? "No hay señales que coincidan con este filtro."
                : readyCount
                  ? "No hay señales registradas en las fuentes confirmadas."
                  : "No hay una fuente confirmada para construir la línea de tiempo."}
            </p>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-400">
              {signals.length
                ? "Cambiá los filtros o la búsqueda para ampliar el resultado."
                : readyCount
                  ? "Este es un vacío confirmado para el alcance actual, no datos de ejemplo."
                  : "Reintentá las fuentes o solicitá el permiso correspondiente; nexID no reemplaza datos faltantes con registros sintéticos."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
