"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { AlertTriangle, BadgeCheck, Check, CircleDashed, CircleOff, ExternalLink, FlaskConical, Hourglass, LoaderCircle, Play, RefreshCw, RotateCcw, Search } from "lucide-react";
import { CERTIFICATE_GROUPS, certificateSummary, certificateView, type CertificateGroup, type CertificateView, type ChainCheck } from "../lib/certificate-status";
import styles from "./certificates-board.module.css";

export type CertificateRequest = {
  id: string;
  bid: string;
  uid_hex: string;
  status: string;
  network?: string;
  tx_hash?: string | null;
  token_id?: string | null;
  external_ref?: string | null;
  requested_at?: string;
  processed_at?: string | null;
  attempt_count?: number;
  last_error?: string | null;
  tenant_slug?: string | null;
};
export type IssuanceState = "live" | "simulation" | "starting" | "paused" | "off" | "checking";

const ICONS: Record<CertificateGroup, typeof Check> = { issued: BadgeCheck, waiting: Hourglass, review: AlertTriangle, simulated: FlaskConical, blocked: CircleOff };
const shortTag = (value?: string | null) => { const tag = String(value || ""); return tag.length > 9 ? `${tag.slice(0, 4)}…${tag.slice(-4)}` : tag || "sin dato"; };
const wallet = (value: string) => `${value.slice(0, 6)}…${value.slice(-4)}`;

export function CertificatesBoard({ rows, checks, checking, issuance, loading, error, busyId, canWrite, formatDate, networkLabel, explorerUrl, errorLabel, onRefresh, onIssue }: {
  rows: readonly CertificateRequest[];
  checks: readonly ChainCheck[];
  checking: boolean;
  issuance: IssuanceState;
  loading: boolean;
  error: string;
  busyId: string | null;
  canWrite: boolean;
  formatDate: (value?: string | null) => string;
  networkLabel: (network?: string | null) => string;
  explorerUrl: (network?: string, txHash?: string | null) => string | null;
  errorLabel: (code: string) => string;
  onRefresh: () => void;
  onIssue: (id: string) => void;
}) {
  const [group, setGroup] = useState<CertificateGroup | "all">("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const wall = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const items = useMemo(() => {
    const byId = new Map(checks.map((check) => [check.request_id, check]));
    return rows.map((row) => { const check = byId.get(row.id) || null; return { row, check, view: certificateView(row, check) }; });
  }, [rows, checks]);
  const summary = certificateSummary(items.map((item) => item.view));
  const wanted = query.trim().toUpperCase();
  const shown = items.filter(({ row, view }) => (group === "all" || view.group === group) && (!wanted || [row.uid_hex, row.bid, row.token_id, row.id].some((value) => String(value || "").toUpperCase().includes(wanted))));
  const selected = shown.find((item) => item.row.id === selectedId) || shown[0] || null;

  // El tablero se inclina apenas hacia el mouse; en pantallas táctiles y con movimiento reducido queda quieto.
  const tilt = (x: number, y: number) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => { wall.current?.style.setProperty("--tx", x.toFixed(3)); wall.current?.style.setProperty("--ty", y.toFixed(3)); });
  };
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    tilt((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
  };

  return (
    <section className={styles.board} data-testid="certificates-board" aria-label="Certificados de tus productos">
      <div className={styles.verdict} data-tone={error ? "warn" : summary.counts.review && !checking ? "warn" : summary.counts.issued ? "good" : "calm"}>
        <span className={styles.seal} aria-hidden="true">{loading && !rows.length ? <LoaderCircle className={styles.spin} /> : error || (summary.counts.review && !checking) ? <AlertTriangle /> : summary.counts.issued ? <BadgeCheck /> : <CircleDashed />}</span>
        <div role="status">
          <h2>{error ? "No pudimos traer tus certificados" : loading && !rows.length ? "Buscando tus certificados…" : checking ? "Comprobando tus certificados en la red…" : summary.title}</h2>
          <p>{error || (loading && !rows.length ? "Un momento." : checking ? "Leemos cada certificado en Polygon y lo comparamos con su etiqueta." : summary.text || "Cuando alguien pida el certificado de un producto, aparece acá.")}</p>
        </div>
        <button type="button" className={styles.button} disabled={loading || checking} onClick={onRefresh}><RefreshCw className={loading || checking ? styles.spin : undefined} aria-hidden="true" /> Comprobar ahora</button>
      </div>

      {issuance === "starting" ? (
        <p className={styles.notice} role="status"><LoaderCircle className={styles.spin} aria-hidden="true" /><span><b>Estamos encendiendo la emisión.</b> Descansa cuando nadie la usa: puede tardar hasta un minuto. El botón para emitir aparece solo.</span></p>
      ) : null}
      {issuance === "paused" || issuance === "off" ? (
        <p className={styles.notice}><Hourglass aria-hidden="true" /><span><b>La emisión de certificados nuevos está en pausa.</b> Los que ya emitiste siguen en la red. Los pedidos quedan guardados: no hace falta volver a pedirlos.</span></p>
      ) : null}

      <div className={styles.tools}>
        <div className={styles.filters} role="group" aria-label="Filtrar certificados">
          <button type="button" aria-pressed={group === "all"} onClick={() => setGroup("all")}>Todos <b>{items.length}</b></button>
          {CERTIFICATE_GROUPS.filter(({ id }) => summary.counts[id] > 0 || id === group).map(({ id, label, detail }) => (
            <button key={id} type="button" data-group={id} aria-pressed={group === id} title={detail} onClick={() => setGroup(id)}><i aria-hidden="true" />{label} <b>{summary.counts[id]}</b></button>
          ))}
        </div>
        {items.length > 8 ? <label className={styles.search}><Search aria-hidden="true" /><span className="sr-only">Buscar por etiqueta, lote o número de certificado</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Etiqueta, lote o número" /></label> : null}
      </div>

      {shown.length ? (
        <div className={styles.stage}>
          <div ref={wall} className={styles.wall} onPointerMove={follow} onPointerLeave={() => tilt(0, 0)}>
            <ul aria-label="Cadena de certificados">
              {shown.map(({ row, view }, index) => {
                const Icon = ICONS[view.group];
                return (
                  <li key={row.id} style={{ animationDelay: `${Math.min(index, 20) * 28}ms` }}>
                    <button type="button" className={styles.block} data-group={view.group} data-checking={(checking && Boolean(row.token_id)) || undefined} aria-pressed={selected?.row.id === row.id} onClick={() => setSelectedId(row.id)}>
                      <Icon aria-hidden="true" />
                      <strong>{row.token_id ? `N.º ${row.token_id}` : view.group === "simulated" ? "Ensayo" : "Sin número"}</strong>
                      <small>{shortTag(row.uid_hex)}</small>
                      <span className="sr-only">{view.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {selected ? <CertificateDetail key={selected.row.id} item={selected} checking={checking} issuance={issuance} canWrite={canWrite} busy={busyId === selected.row.id} formatDate={formatDate} networkLabel={networkLabel} link={explorerUrl(selected.row.network, selected.row.tx_hash)} errorLabel={errorLabel} onIssue={onIssue} /> : null}
        </div>
      ) : !loading && !error ? (
        <p className={styles.empty}>{items.length ? "Ningún certificado coincide con lo que buscás." : "Todavía no hay pedidos. El certificado se pide desde el pasaporte del producto, después de leer la etiqueta."}{items.length ? <button type="button" className={styles.button} onClick={() => { setGroup("all"); setQuery(""); }}>Ver todos</button> : null}</p>
      ) : null}
    </section>
  );
}

function CertificateDetail({ item, checking, issuance, canWrite, busy, formatDate, networkLabel, link, errorLabel, onIssue }: {
  item: { row: CertificateRequest; check: ChainCheck | null; view: CertificateView };
  checking: boolean;
  issuance: IssuanceState;
  canWrite: boolean;
  busy: boolean;
  formatDate: (value?: string | null) => string;
  networkLabel: (network?: string | null) => string;
  link: string | null;
  errorLabel: (code: string) => string;
  onIssue: (id: string) => void;
}) {
  const { row, check, view } = item;
  const onChain = Boolean(row.token_id && row.tx_hash);
  const canIssueNow = view.canIssue && canWrite && (issuance === "live" || issuance === "simulation");
  // Con la emisión activa, lo que falta ya no es la red: es que alguien con permiso la confirme.
  const explain = view.group === "waiting" && view.canIssue && issuance === "live"
    ? canWrite ? "El pedido está guardado y la emisión está activa: ya podés emitirlo." : "El pedido está guardado y la emisión está activa. Lo emite nexID o alguien de tu equipo con permiso para emitir."
    : view.explain;
  const steps: Array<[string, string, "ok" | "wait" | "bad"]> = [
    ["Etiqueta del producto", `${shortTag(row.uid_hex)} · lote ${row.bid || "sin informar"}`, "ok"],
    ["Huella digital de la etiqueta", check?.state === "linked" ? "La calculamos y es la misma que está escrita en la red" : check?.state === "unlinked" ? "La que está escrita en la red es otra" : checking && onChain ? "Comparando con la red…" : "Todavía sin comparar con la red", check?.state === "linked" ? "ok" : check?.state === "unlinked" ? "bad" : "wait"],
    ["Certificado en Polygon", !onChain ? "Todavía no se emitió" : check?.state === "missing" ? "No aparece en la red" : `N.º ${row.token_id} · ${check?.receipt === "confirmed" ? "recibo confirmado" : "recibo guardado"} · ${formatDate(row.processed_at)}`, !onChain ? "wait" : check?.state === "missing" || check?.receipt === "failed" ? "bad" : check?.receipt === "confirmed" || view.group === "issued" ? "ok" : "wait"],
  ];
  return (
    <article className={styles.detail} data-group={view.group} aria-live="polite">
      <div className={styles.top}><div><p>{networkLabel(row.network)}</p><h3>{row.token_id ? `Certificado N.º ${row.token_id}` : "Certificado sin emitir"}</h3></div><span className={styles.pill}>{checking && onChain ? "Comprobando…" : view.label}</span></div>
      <p className={styles.explain}>{checking && onChain ? "Lo estamos leyendo en la red." : explain}</p>
      <ol className={styles.steps}>{steps.map(([name, text, state]) => <li key={name} data-state={state}><i aria-hidden="true">{state === "ok" ? <Check /> : state === "bad" ? <AlertTriangle /> : <Hourglass />}</i><div><strong>{name}</strong><span>{text}</span></div></li>)}</ol>
      {check?.owner && view.group === "issued" ? <p className={styles.owner}>{check.custody === "nexid" ? "Lo guarda nexID en custodia" : "Está en la billetera"} <code>{wallet(check.owner)}</code></p> : null}
      <div className={styles.actions}>
        {link && onChain ? <a className={styles.primary} href={link} target="_blank" rel="noreferrer">Ver en Polygonscan <ExternalLink aria-hidden="true" /></a> : null}
        {canIssueNow ? <button type="button" className={link && onChain ? styles.button : styles.primary} disabled={busy} onClick={() => onIssue(row.id)}>{busy ? <LoaderCircle className={styles.spin} aria-hidden="true" /> : view.label === "Con error" ? <RotateCcw aria-hidden="true" /> : <Play aria-hidden="true" />}{busy ? "Procesando…" : issuance === "simulation" ? "Simular" : view.label === "Con error" ? "Reintentar" : "Emitir en Polygon"}</button> : null}
      </div>
      <details className={styles.tech}>
        <summary>Datos técnicos</summary>
        <dl>
          <div><dt>Pedido</dt><dd><code>{row.id}</code></dd></div>
          <div><dt>Etiqueta (UID)</dt><dd><code>{row.uid_hex}</code></dd></div>
          {row.tx_hash ? <div><dt>Recibo</dt><dd><code>{row.tx_hash}</code></dd></div> : null}
          {view.group === "simulated" && row.external_ref ? <div><dt>Referencia interna</dt><dd><code>{row.external_ref}</code></dd></div> : null}
          <div><dt>Pedido el</dt><dd>{formatDate(row.requested_at)}</dd></div>
          <div><dt>Intentos</dt><dd>{Number(row.attempt_count || 0)}</dd></div>
          {row.last_error ? <div><dt>Nota del registro</dt><dd>{errorLabel(row.last_error)} <code>{row.last_error}</code></dd></div> : null}
        </dl>
      </details>
    </article>
  );
}
