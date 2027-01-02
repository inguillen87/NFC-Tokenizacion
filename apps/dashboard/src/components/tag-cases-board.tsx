"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowUpRight, Check, CheckCircle2, CircleHelp, ClipboardCopy, Eye, Globe2, Lightbulb, Link2, LoaderCircle, MapPinned, Plus, RotateCcw, ShieldCheck, ShieldX, Tag, Unlock, type LucideIcon } from "lucide-react";
import { CaseLeftOpen, followTagCase, reopenTagCase, reviewTagCase } from "../lib/tag-case-actions";
import { REVIEW_REASONS, caseDateTime, sortTagCases, tagCaseReport, tagCasesSummary, type CaseKind, type TagCase } from "../lib/tag-cases";
import { countryName, saveBatchMarket } from "../lib/markets";
import { PENDING_CHANGED_EVENT } from "../lib/pending-work";
import { MarketSpread } from "./market-spread";
import { TouchLadder } from "./touch-ladder";
import styles from "./tag-cases-board.module.css";

const ICONS: Record<CaseKind, LucideIcon> = { "same-link": Link2, "spreading-link": Link2, "bad-signature": ShieldX, inactive: Tag, seal: Unlock, market: MapPinned, other: CircleHelp };
const shortTag = (uid: string) => uid.length > 9 ? `${uid.slice(0, 4)}…${uid.slice(-4)}` : uid;
/** Un caso de mercado es de un lote entero; los demás, de una etiqueta. */
const subject = (item: TagCase) => item.market ? item.bid : shortTag(item.uid);
const countLabel = (item: TagCase) => item.market ? (item.riskCount === 1 ? "unidad" : "unidades") : item.riskCount === 1 ? "lectura de alerta" : "lecturas de alerta";
const outsideOf = (item: TagCase) => item.market?.countries.filter((entry) => entry.outside).map((entry) => entry.country) ?? [];
type Patch = Partial<Pick<TagCase, "state" | "incident" | "again">> & { lastRiskId: string };
type Notice = { key: string; tone: "good" | "bad"; text: string; undo?: () => void };

/** Un caso por etiqueta, o por lote si apareció donde no se vende: qué pasó, por qué lo pensamos, qué no sabemos y cómo cerrarlo. El cambio se ve en el acto. */
export function TagCasesBoard({ cases: initial, limitReached = false, canWrite, canConfigure = false, askForMarkets = false, showTenant = false, available = true, readOnlyNote }: {
  cases: readonly TagCase[];
  limitReached?: boolean;
  canWrite: boolean;
  /** Puede cambiar dónde se vende un lote. */
  canConfigure?: boolean;
  /** Ningún lote tiene mercado: se ofrece elegirlo. */
  askForMarkets?: boolean;
  showTenant?: boolean;
  available?: boolean;
  readOnlyNote?: string;
}) {
  const [patches, setPatches] = useState<Record<string, Patch>>({});
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // Un cambio local vale hasta que el servidor trae el caso con una lectura de alerta más nueva.
  const cases = useMemo(() => sortTagCases(initial.map((item) => { const patch = patches[item.key]; return patch && patch.lastRiskId === item.lastRiskId ? { ...item, ...patch } : item; })), [initial, patches]);
  // «Deshacer» corre después de guardar: necesita el registro que devolvió el servidor, no el de cuando se armó el aviso.
  const casesRef = useRef(cases);
  casesRef.current = cases;
  const summary = tagCasesSummary(cases, limitReached);
  const selected = cases.find((item) => item.key === selectedKey) ?? cases[0] ?? null;
  const good = available && summary.tone === "good";

  useEffect(() => {
    if (!notice || notice.tone === "bad") return;
    const timer = setTimeout(() => setNotice(null), 9_000);
    return () => clearTimeout(timer);
  }, [notice]);

  const change = async (item: TagCase, next: TagCase["state"], action: () => Promise<NonNullable<TagCase["incident"]>>, done: string, undo?: () => void) => {
    const before = patches[item.key];
    setSelectedKey(item.key); setBusy(item.key); setNotice(null);
    setPatches((all) => ({ ...all, [item.key]: { ...all[item.key], state: next, again: 0, lastRiskId: item.lastRiskId } }));
    try {
      const incident = await action();
      window.dispatchEvent(new Event(PENDING_CHANGED_EVENT));
      setPatches((all) => ({ ...all, [item.key]: { state: next, again: 0, incident, lastRiskId: item.lastRiskId } }));
      setNotice({ key: item.key, tone: "good", text: done, undo });
    } catch (error) {
      setPatches((all) => { const rest = { ...all }; if (error instanceof CaseLeftOpen) rest[item.key] = { state: "following", again: 0, incident: error.incident, lastRiskId: item.lastRiskId }; else if (before) rest[item.key] = before; else delete rest[item.key]; return rest; });
      setNotice({ key: item.key, tone: "bad", text: error instanceof Error ? error.message : "No se pudo guardar. El caso quedó como estaba." });
    } finally { setBusy(null); }
  };
  const reopen = (item: TagCase) => void change(item, "following", () => reopenTagCase(item), "Caso reabierto: quedó en seguimiento.");
  /** «Es un destino nuevo»: el país entra al mercado del lote y deja de ser una alerta. Si el caso estaba en seguimiento, se cierra. */
  const addMarkets = async (item: TagCase) => {
    const before = patches[item.key];
    const targets = item.market!.targets;
    const added = outsideOf(item);
    const restore = () => setPatches((all) => { const rest = { ...all }; if (before) rest[item.key] = before; else delete rest[item.key]; return rest; });
    setSelectedKey(item.key); setBusy(item.key); setNotice(null);
    setPatches((all) => ({ ...all, [item.key]: { state: "reviewed", again: 0, lastRiskId: item.lastRiskId } }));
    try {
      await saveBatchMarket(item.bid, [...targets, ...added]);
      window.dispatchEvent(new Event(PENDING_CHANGED_EVENT));
      const linked = canWrite && item.state === "following" ? await reviewTagCase(item, "Es un destino nuevo: se sumó al mercado del lote.").catch(() => null) : null;
      if (linked) setPatches((all) => ({ ...all, [item.key]: { state: "reviewed", again: 0, incident: linked, lastRiskId: item.lastRiskId } }));
      setNotice({ key: item.key, tone: "good", text: `${added.map(countryName).join(", ")}: ahora es parte del mercado de este lote.`, undo: linked ? undefined : () => {
        setNotice(null); setBusy(item.key); restore();
        saveBatchMarket(item.bid, targets)
          .then(() => setNotice({ key: item.key, tone: "good", text: "El mercado volvió a como estaba." }))
          .catch((error: unknown) => { setPatches((all) => ({ ...all, [item.key]: { state: "reviewed", again: 0, lastRiskId: item.lastRiskId } })); setNotice({ key: item.key, tone: "bad", text: error instanceof Error ? error.message : "No se pudo deshacer." }); })
          .finally(() => setBusy(null));
      } });
    } catch (error) {
      restore();
      setNotice({ key: item.key, tone: "bad", text: error instanceof Error ? error.message : "No se pudo guardar. El mercado quedó como estaba." });
    } finally { setBusy(null); }
  };
  const copy = async (item: TagCase) => {
    const text = await navigator.clipboard.writeText(tagCaseReport(item)).then(() => "Resumen copiado. Pegalo donde quieras.", () => "");
    setNotice({ key: item.key, tone: text ? "good" : "bad", text: text || "El navegador no dejó copiar el resumen." });
  };
  const onListKey = (event: React.KeyboardEvent, index: number) => {
    const next = event.key === "ArrowDown" ? index + 1 : event.key === "ArrowUp" ? index - 1 : null;
    if (next === null) return;
    event.preventDefault();
    const button = listRef.current?.querySelectorAll<HTMLButtonElement>("button")[Math.min(Math.max(next, 0), cases.length - 1)];
    button?.focus(); button?.click();
  };

  return (
    <section className={styles.board} aria-label="Casos para revisar" data-testid="tag-cases-board">
      <div className={styles.verdict} data-tone={available ? summary.tone : "warn"}>
        <span className={styles.seal} aria-hidden="true">{good ? <ShieldCheck /> : available && summary.tone === "calm" ? <Eye /> : <AlertTriangle />}</span>
        <div role="status"><h2>{available ? summary.title : "No pudimos leer las lecturas"}</h2><p>{available ? summary.text : "No es cero: la consulta no respondió. Probá de nuevo en unos minutos."}</p></div>
        <span className={styles.window}>{cases.some((item) => item.market) ? "Etiquetas: 30 días · Mercado: 90 días" : "Últimos 30 días"}</span>
      </div>

      {askForMarkets && available ? (
        <div className={styles.ask}><Globe2 aria-hidden="true" /><p><b>Enterate si un producto aparece en otro país.</b> Decinos dónde se vende cada lote y te avisamos acá.</p><Link href="/batches" prefetch={false}>Elegir mercados <ArrowUpRight aria-hidden="true" /></Link></div>
      ) : null}

      {selected ? (
        <div className={styles.stage} data-single={cases.length === 1 || undefined}>
          {cases.length > 1 ? (
            <ul ref={listRef} className={styles.list} aria-label="Casos">
              {cases.map((item, index) => {
                const Icon = ICONS[item.kind];
                return (
                  <li key={item.key} style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}>
                    <button type="button" aria-pressed={item.key === selected.key} data-tone={item.tone} data-state={item.state} onClick={() => { setSelectedKey(item.key); setNotice(null); }} onKeyDown={(event) => onListKey(event, index)}>
                      <span className={styles.icon} aria-hidden="true">{item.state === "reviewed" ? <Check /> : <Icon />}</span>
                      <span className={styles.who}><b>{item.product}</b><small>{subject(item)}{showTenant ? ` · ${item.tenant}` : ""}</small><small>{item.headline}</small></span>
                      <span className={styles.count} title={`${item.riskCount} ${countLabel(item)}`}>{item.riskCount}<span className="sr-only"> {countLabel(item)}</span></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <CaseDetail key={selected.key} item={selected} busy={busy === selected.key} canWrite={canWrite} canConfigure={canConfigure} readOnlyNote={readOnlyNote} showTenant={showTenant} notice={notice?.key === selected.key ? notice : null}
            onReview={(reason) => void change(selected, "reviewed", () => reviewTagCase(selected, reason), "Caso cerrado. Si vuelve a pasar, aparece de nuevo.", () => reopen(casesRef.current.find((item) => item.key === selected.key) ?? selected))}
            onFollow={() => void change(selected, "following", () => followTagCase(selected, "Se sigue desde el tablero de casos."), "En seguimiento. También quedó en la cola de soporte.")}
            onReopen={() => reopen(selected)} onAddMarkets={() => void addMarkets(selected)}
            onCopy={() => void copy(selected)} />
        </div>
      ) : available ? (
        <div className={styles.empty}><CheckCircle2 aria-hidden="true" /><p>Cuando una etiqueta tenga una lectura rara o aparezca en otro país, acá vas a ver qué pasó y qué conviene hacer.</p><Link href="/events" prefetch={false}>Ver todas las lecturas <ArrowUpRight aria-hidden="true" /></Link></div>
      ) : null}
    </section>
  );
}

function CaseDetail({ item, busy, canWrite, canConfigure, readOnlyNote, showTenant, notice, onReview, onFollow, onReopen, onAddMarkets, onCopy }: {
  item: TagCase; busy: boolean; canWrite: boolean; canConfigure: boolean; readOnlyNote?: string; showTenant: boolean; notice: Notice | null;
  onReview: (reason: string) => void; onFollow: () => void; onReopen: () => void; onAddMarkets: () => void; onCopy: () => void;
}) {
  const Icon = ICONS[item.kind];
  const state = item.state === "reviewed" ? "Revisado" : item.state === "following" ? "En seguimiento" : item.again ? "Volvió a pasar" : "Por revisar";
  return (
    <article className={styles.detail} data-tone={item.tone} data-state={item.state} aria-busy={busy}>
      <div className={styles.top}>
        <span className={styles.icon} aria-hidden="true"><Icon /></span>
        <div><p>{item.product}{item.market ? "" : ` · ${shortTag(item.uid)}`} · {item.bid}{showTenant ? ` · ${item.tenant}` : ""}</p><h3>{item.headline}</h3></div>
        <span className={styles.pill}>{busy ? <LoaderCircle className={styles.spin} aria-hidden="true" /> : item.state === "reviewed" ? <Check aria-hidden="true" /> : null}{state}</span>
      </div>
      <p className={styles.explain}>{item.explain}</p>

      <div className={styles.body} data-plain={(!item.market && item.readings.length < 2) || undefined}>
        {item.market ? <MarketSpread coverage={item.market} /> : item.readings.length > 1 ? <TouchLadder readings={item.readings} /> : null}
        <div className={styles.reasons}>
          <div><h4>Por qué lo pensamos</h4><ul>{item.why.map((line) => <li key={line}>{line}</li>)}</ul></div>
          <div><h4>Qué no sabemos</h4><p>{item.unknown}</p></div>
        </div>
      </div>

      <div className={styles.next}><Lightbulb aria-hidden="true" /><p><b>Qué hacer.</b> {item.next}</p></div>

      <div className={styles.actions}>
        {item.market && canConfigure && item.state !== "reviewed" ? <button type="button" className={styles.reason} disabled={busy} onClick={onAddMarkets}><Plus aria-hidden="true" />{outsideOf(item).length === 1 ? `También se vende en ${countryName(outsideOf(item)[0])}` : "Son destinos nuevos: sumarlos"}</button> : null}
        {!canWrite ? <p className={styles.readonly}>{readOnlyNote ?? "Tu cuenta puede ver los casos, pero no cerrarlos."}</p>
          : item.state === "reviewed" ? item.market && !item.incident ? null : <button type="button" disabled={busy || !item.incident} onClick={onReopen}><RotateCcw aria-hidden="true" />Volver a abrir</button>
            : <>
              <div className={styles.close} role="group" aria-label="Cerrar el caso con un motivo"><span>Cerrar el caso:</span>{REVIEW_REASONS[item.kind].map((reason) => <button key={reason} type="button" className={styles.reason} disabled={busy} onClick={() => onReview(reason)}><Check aria-hidden="true" />{reason}</button>)}</div>
              {item.state === "open" ? <button type="button" disabled={busy} onClick={onFollow}><Eye aria-hidden="true" />Seguir el caso</button> : null}
            </>}
        <span className={styles.links}>
          <button type="button" onClick={onCopy}><ClipboardCopy aria-hidden="true" />Copiar resumen</button>
          {item.market ? <Link href={`/batches/${encodeURIComponent(item.bid)}?${new URLSearchParams({ tenant: item.tenant })}`} prefetch={false}>Ver el lote <ArrowUpRight aria-hidden="true" /></Link>
            : <Link href={`/tags/${encodeURIComponent(item.uid)}`} prefetch={false}>Ver la etiqueta <ArrowUpRight aria-hidden="true" /></Link>}
        </span>
      </div>
      <p className={styles.notice} role="status" data-tone={notice?.tone}>{notice ? <>{notice.tone === "good" ? <Check aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}<span>{notice.text}</span>{notice.undo ? <button type="button" onClick={notice.undo} disabled={busy}>Deshacer</button> : null}</> : null}</p>
      <p className={styles.last}>{item.market ? "Último toque fuera del mercado:" : "Última lectura de alerta:"} {caseDateTime(item.lastRiskAt)}</p>
    </article>
  );
}
