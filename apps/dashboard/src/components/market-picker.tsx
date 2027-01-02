"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Globe2, LoaderCircle, Pencil, Plus, RotateCcw, Search, TriangleAlert, X } from "lucide-react";
import { COUNTRY_GROUPS, countryName, findCountries, marketSummary, sameMarket, saveBatchMarket } from "../lib/markets";
import styles from "./market-picker.module.css";

type Status = { kind: "idle" | "saving" } | { kind: "saved"; previous: readonly string[] } | { kind: "failed"; message: string; attempt: readonly string[] };

/**
 * Dónde se vende un lote, en palabras. Se toca, se eligen los países y el cambio se ve en el acto; si el servidor no lo
 * confirma, vuelve el anterior y se explica por qué. Después de guardar queda «Deshacer» unos segundos.
 */
export function MarketPicker({ bid, value, seen = [], canEdit = true, onChange, save = saveBatchMarket }: {
  bid: string;
  value: readonly string[];
  /** Países donde ya se tocó el producto: se ofrecen primero. */
  seen?: readonly string[];
  canEdit?: boolean;
  onChange?: (next: string[]) => void;
  save?: (bid: string, codes: readonly string[]) => Promise<string[]>;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const turn = useRef(0);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [optimistic, setOptimistic] = useState<readonly string[] | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const shown = optimistic ?? value;
  const results = useMemo(() => findCountries(query), [query]);
  const suggestions = seen.filter((code) => !draft.includes(code)).slice(0, 4);

  useEffect(() => { if (optimistic && sameMarket(optimistic, value) && status.kind !== "saving") setOptimistic(null); }, [optimistic, status.kind, value]);
  useEffect(() => {
    if (status.kind !== "saved") return;
    const timer = setTimeout(() => setStatus({ kind: "idle" }), 8_000);
    return () => clearTimeout(timer);
  }, [status]);
  useEffect(() => {
    if (!open || dialog.current?.open) return;
    dialog.current?.showModal();
    // Con mouse y teclado se escribe directo; en el teléfono no se abre el teclado encima de la lista.
    if (window.matchMedia("(pointer: coarse)").matches) dialog.current?.focus(); else field.current?.focus();
  }, [open]);

  const start = (codes = shown) => { setDraft([...codes]); setQuery(""); setStatus({ kind: "idle" }); setOpen(true); };
  const close = () => { dialog.current?.close(); };
  const toggle = (code: string) => setDraft((codes) => codes.includes(code) ? codes.filter((item) => item !== code) : [...codes, code]);
  const toggleGroup = (codes: readonly string[]) => setDraft((current) => codes.every((code) => current.includes(code)) ? current.filter((code) => !codes.includes(code)) : [...new Set([...current, ...codes])]);
  const commit = async (next: readonly string[], undoTo: readonly string[] | null) => {
    const mine = ++turn.current;
    setOptimistic(next); setStatus({ kind: "saving" });
    try {
      const saved = await save(bid, next);
      if (mine !== turn.current) return;
      setOptimistic(saved); onChange?.(saved);
      setStatus(undoTo ? { kind: "saved", previous: undoTo } : { kind: "idle" });
    } catch (error) {
      if (mine !== turn.current) return;
      setOptimistic(null);
      setStatus({ kind: "failed", message: error instanceof Error ? error.message : "No se pudo guardar.", attempt: next });
    }
  };
  const confirm = () => { const before = shown; close(); if (!sameMarket(draft, before)) void commit(draft, before); };

  const label = shown.length ? marketSummary(shown) : canEdit ? "Elegir dónde se vende" : "Mercado sin definir";
  return (
    <span className={styles.value} data-status={status.kind}>
      {canEdit ? (
        <button ref={trigger} type="button" className={styles.trigger} data-empty={!shown.length || undefined} aria-haspopup="dialog" aria-label={`${shown.length ? `Se vende en ${label}` : label}. Cambiar los países`} title={shown.map(countryName).join(", ") || undefined} onClick={() => start()}>
          <Globe2 aria-hidden="true" /><span>{shown.length ? <small>Se vende en </small> : null}{label}</span><Pencil aria-hidden="true" />
        </button>
      ) : <span className={styles.plain} title={shown.map(countryName).join(", ") || undefined}><Globe2 aria-hidden="true" /><span>{shown.length ? <small>Se vende en </small> : null}{label}</span></span>}
      <span className={styles.status} role="status">
        {status.kind === "saving" ? <><LoaderCircle className={styles.spin} aria-hidden="true" />Guardando</> : null}
        {status.kind === "saved" ? <><Check aria-hidden="true" />Guardado <button type="button" onClick={() => void commit(status.previous, null)}><RotateCcw aria-hidden="true" />Deshacer</button></> : null}
        {status.kind === "failed" ? <><TriangleAlert aria-hidden="true" />{status.message} <button type="button" onClick={() => start(status.attempt)}>Volver a intentar</button></> : null}
      </span>

      {open ? createPortal(
        <dialog ref={dialog} tabIndex={-1} className={styles.dialog} aria-labelledby={`${id}-title`} data-testid="market-picker"
          onClose={() => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); }}
          onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
          <div className={styles.panel}>
            <div className={styles.head}>
              <div><h2 id={`${id}-title`}>¿Dónde se vende este lote?</h2><p>Si una unidad aparece en otro país, te avisamos en Casos.</p></div>
              <button type="button" className={styles.close} aria-label="Cerrar sin guardar" onClick={close}><X aria-hidden="true" /></button>
            </div>
            <label className={styles.search}>
              <Search aria-hidden="true" /><span className="sr-only">Buscar un país</span>
              <input ref={field} type="search" value={query} placeholder="Buscar un país" autoComplete="off" enterKeyHint="done" onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); if (query.trim() && results[0]) { toggle(results[0].code); setQuery(""); } else if (!query.trim()) confirm(); } }} />
            </label>
            {draft.length ? (
              <ul className={styles.chips} aria-label="Países elegidos">
                {draft.map((code) => <li key={code}><button type="button" aria-label={`Quitar ${countryName(code)}`} onClick={() => toggle(code)}>{countryName(code)}<X aria-hidden="true" /></button></li>)}
              </ul>
            ) : null}
            {!query.trim() ? (
              <div className={styles.quick}>
                {suggestions.length ? <p><span>Ya se tocó en</span>{suggestions.map((code) => <button key={code} type="button" onClick={() => toggle(code)}><Plus aria-hidden="true" />{countryName(code)}</button>)}</p> : null}
                <p><span>Grupos</span>{COUNTRY_GROUPS.map((group) => { const on = group.codes.every((code) => draft.includes(code)); return <button key={group.id} type="button" aria-pressed={on} onClick={() => toggleGroup(group.codes)}>{on ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}{group.label}</button>; })}</p>
              </div>
            ) : null}
            <ul className={styles.list} aria-label="Todos los países">
              {results.map((option) => (
                <li key={option.code}><label><input type="checkbox" checked={draft.includes(option.code)} onChange={() => toggle(option.code)} /><span>{option.name}</span><small>{option.code}</small></label></li>
              ))}
              {results.length ? null : <li className={styles.none}>Ningún país se llama así. Probá con otra palabra.</li>}
            </ul>
            <div className={styles.foot}>
              <span role="status">{draft.length ? `${draft.length} ${draft.length === 1 ? "país elegido" : "países elegidos"}` : "Sin países no hay avisos"}</span>
              <button type="button" onClick={close}>Cancelar</button>
              <button type="button" className={styles.primary} disabled={sameMarket(draft, shown)} onClick={confirm}>Guardar</button>
            </div>
          </div>
        </dialog>, document.body) : null}
    </span>
  );
}
