"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowUpRight, Check, CheckCircle2, CircleHelp, ClipboardCopy, Eye, Lightbulb, Link2, LoaderCircle, RotateCcw, ShieldCheck, ShieldX, Tag, Unlock, type LucideIcon } from "lucide-react";
import { CaseLeftOpen, followTagCase, reopenTagCase, reviewTagCase } from "../lib/tag-case-actions";
import { REVIEW_REASONS, caseDateTime, sortTagCases, tagCaseReport, tagCasesSummary, type CaseKind, type TagCase } from "../lib/tag-cases";
import { TouchLadder } from "./touch-ladder";
import styles from "./tag-cases-board.module.css";

const ICONS: Record<CaseKind, LucideIcon> = { "same-link": Link2, "spreading-link": Link2, "bad-signature": ShieldX, inactive: Tag, seal: Unlock, other: CircleHelp };
const shortTag = (uid: string) => uid.length > 9 ? `${uid.slice(0, 4)}…${uid.slice(-4)}` : uid;
type Patch = Partial<Pick<TagCase, "state" | "incident" | "again">> & { lastRiskId: string };
type Notice = { key: string; tone: "good" | "bad"; text: string; undo?: boolean };

/** Un caso por etiqueta: qué pasó, por qué lo pensamos, qué no sabemos y cómo cerrarlo. El cambio se ve en el acto. */
export function TagCasesBoard({ cases: initial, limitReached = false, canWrite, showTenant = false, available = true, readOnlyNote }: {
  cases: readonly TagCase[];
  limitReached?: boolean;
  canWrite: boolean;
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
  const summary = tagCasesSummary(cases, limitReached);
  const selected = cases.find((item) => item.key === selectedKey) ?? cases[0] ?? null;
  const good = available && summary.tone === "good";

  useEffect(() => {
    if (!notice || notice.tone === "bad") return;
    const timer = setTimeout(() => setNotice(null), 9_000);
    return () => clearTimeout(timer);
  }, [notice]);

  const change = async (item: TagCase, next: TagCase["state"], action: () => Promise<NonNullable<TagCase["incident"]>>, done: string, undo = false) => {
    const before = patches[item.key];
    setSelectedKey(item.key); setBusy(item.key); setNotice(null);
    setPatches((all) => ({ ...all, [item.key]: { ...all[item.key], state: next, again: 0, lastRiskId: item.lastRiskId } }));
    try {
      const incident = await action();
      setPatches((all) => ({ ...all, [item.key]: { state: next, again: 0, incident, lastRiskId: item.lastRiskId } }));
      setNotice({ key: item.key, tone: "good", text: done, undo });
    } catch (error) {
      setPatches((all) => { const rest = { ...all }; if (error instanceof CaseLeftOpen) rest[item.key] = { state: "following", again: 0, incident: error.incident, lastRiskId: item.lastRiskId }; else if (before) rest[item.key] = before; else delete rest[item.key]; return rest; });
      setNotice({ key: item.key, tone: "bad", text: error instanceof Error ? error.message : "No se pudo guardar. El caso quedó como estaba." });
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
    <section className={styles.board} aria-label="Casos por etiqueta" data-testid="tag-cases-board">
      <div className={styles.verdict} data-tone={available ? summary.tone : "warn"}>
        <span className={styles.seal} aria-hidden="true">{good ? <ShieldCheck /> : available && summary.tone === "calm" ? <Eye /> : <AlertTriangle />}</span>
        <div role="status"><h2>{available ? summary.title : "No pudimos leer las lecturas"}</h2><p>{available ? summary.text : "No es cero: la consulta no respondió. Probá de nuevo en unos minutos."}</p></div>
        <span className={styles.window}>Últimos 30 días</span>
      </div>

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
                      <span className={styles.who}><b>{item.product}</b><small>{shortTag(item.uid)}{showTenant ? ` · ${item.tenant}` : ""}</small><small>{item.headline}</small></span>
                      <span className={styles.count} title={`${item.riskCount} ${item.riskCount === 1 ? "lectura de alerta" : "lecturas de alerta"}`}>{item.riskCount}<span className="sr-only"> lecturas de alerta</span></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <CaseDetail key={selected.key} item={selected} busy={busy === selected.key} canWrite={canWrite} readOnlyNote={readOnlyNote} showTenant={showTenant} notice={notice?.key === selected.key ? notice : null}
            onReview={(reason) => void change(selected, "reviewed", () => reviewTagCase(selected, reason), "Caso cerrado. Si vuelve a pasar, aparece de nuevo.", true)}
            onFollow={() => void change(selected, "following", () => followTagCase(selected, "Se sigue desde el tablero de casos."), "En seguimiento. También quedó en la cola de soporte.")}
            onReopen={() => void change(selected, "following", () => reopenTagCase(selected), "Caso reabierto: quedó en seguimiento.")}
            onCopy={() => void copy(selected)} />
        </div>
      ) : available ? (
        <div className={styles.empty}><CheckCircle2 aria-hidden="true" /><p>Cuando una etiqueta tenga una lectura rara, acá vas a ver qué pasó y qué conviene hacer.</p><Link href="/events" prefetch={false}>Ver todas las lecturas <ArrowUpRight aria-hidden="true" /></Link></div>
      ) : null}
    </section>
  );
}

function CaseDetail({ item, busy, canWrite, readOnlyNote, showTenant, notice, onReview, onFollow, onReopen, onCopy }: {
  item: TagCase; busy: boolean; canWrite: boolean; readOnlyNote?: string; showTenant: boolean; notice: Notice | null;
  onReview: (reason: string) => void; onFollow: () => void; onReopen: () => void; onCopy: () => void;
}) {
  const Icon = ICONS[item.kind];
  const state = item.state === "reviewed" ? "Revisado" : item.state === "following" ? "En seguimiento" : item.again ? "Volvió a pasar" : "Por revisar";
  return (
    <article className={styles.detail} data-tone={item.tone} data-state={item.state} aria-busy={busy}>
      <div className={styles.top}>
        <span className={styles.icon} aria-hidden="true"><Icon /></span>
        <div><p>{item.product} · {shortTag(item.uid)} · {item.bid}{showTenant ? ` · ${item.tenant}` : ""}</p><h3>{item.headline}</h3></div>
        <span className={styles.pill}>{busy ? <LoaderCircle className={styles.spin} aria-hidden="true" /> : item.state === "reviewed" ? <Check aria-hidden="true" /> : null}{state}</span>
      </div>
      <p className={styles.explain}>{item.explain}</p>

      <div className={styles.body} data-plain={item.readings.length < 2 || undefined}>
        {item.readings.length > 1 ? <TouchLadder readings={item.readings} /> : null}
        <div className={styles.reasons}>
          <div><h4>Por qué lo pensamos</h4><ul>{item.why.map((line) => <li key={line}>{line}</li>)}</ul></div>
          <div><h4>Qué no sabemos</h4><p>{item.unknown}</p></div>
        </div>
      </div>

      <div className={styles.next}><Lightbulb aria-hidden="true" /><p><b>Qué hacer.</b> {item.next}</p></div>

      <div className={styles.actions}>
        {!canWrite ? <p className={styles.readonly}>{readOnlyNote ?? "Tu cuenta puede ver los casos, pero no cerrarlos."}</p>
          : item.state === "reviewed" ? <button type="button" disabled={busy || !item.incident} onClick={onReopen}><RotateCcw aria-hidden="true" />Volver a abrir</button>
            : <>
              <div className={styles.close} role="group" aria-label="Cerrar el caso con un motivo"><span>Cerrar el caso:</span>{REVIEW_REASONS[item.kind].map((reason) => <button key={reason} type="button" className={styles.reason} disabled={busy} onClick={() => onReview(reason)}><Check aria-hidden="true" />{reason}</button>)}</div>
              {item.state === "open" ? <button type="button" disabled={busy} onClick={onFollow}><Eye aria-hidden="true" />Seguir el caso</button> : null}
            </>}
        <span className={styles.links}>
          <button type="button" onClick={onCopy}><ClipboardCopy aria-hidden="true" />Copiar resumen</button>
          <Link href={`/tags/${encodeURIComponent(item.uid)}`} prefetch={false}>Ver la etiqueta <ArrowUpRight aria-hidden="true" /></Link>
        </span>
      </div>
      <p className={styles.notice} role="status" data-tone={notice?.tone}>{notice ? <>{notice.tone === "good" ? <Check aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}<span>{notice.text}</span>{notice.undo ? <button type="button" onClick={onReopen} disabled={busy}>Deshacer</button> : null}</> : null}</p>
      <p className={styles.last}>Última lectura de alerta: {caseDateTime(item.lastRiskAt)}</p>
    </article>
  );
}
