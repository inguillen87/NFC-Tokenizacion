"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, LoaderCircle, Pencil, RotateCcw, TriangleAlert, X } from "lucide-react";
import { decideInlineEdit } from "../lib/inline-edit";
import styles from "./inline-edit.module.css";

type Status = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; previous: string | null } | { kind: "failed"; message: string; attempt: string };
const SAVED_MS = 8_000;

/**
 * Un dato que se cambia tocándolo. Se ve el valor nuevo en el acto y se guarda por detrás: si el servidor no lo
 * confirma, vuelve el anterior y se explica por qué. Después de guardar queda «Deshacer» unos segundos.
 * Enter guarda, Escape cancela, salir del campo guarda.
 */
export function InlineEdit({ value, label, placeholder, hint, required, maxLength = 160, onSave }: {
  value: string;
  label: string;
  placeholder: string;
  hint?: string;
  required?: string;
  maxLength?: number;
  /** Rechaza con un Error cuyo mensaje se le muestra a la persona. */
  onSave: (next: string) => Promise<void>;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const turn = useRef(0);
  const closing = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState("");
  const [optimistic, setOptimistic] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const shown = optimistic ?? value;

  // Cuando la lista trae el valor ya guardado, deja de hacer falta el provisorio.
  useEffect(() => { if (optimistic !== null && optimistic === value && status.kind !== "saving") setOptimistic(null); }, [optimistic, status.kind, value]);
  useEffect(() => {
    if (status.kind !== "saved") return;
    const timer = setTimeout(() => setStatus({ kind: "idle" }), SAVED_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const start = (text = shown) => {
    closing.current = false;
    setDraft(text); setInvalid(""); setStatus({ kind: "idle" }); setEditing(true);
    requestAnimationFrame(() => { field.current?.focus(); field.current?.select(); });
  };
  const stop = (refocus: boolean) => {
    closing.current = true;
    setEditing(false); setInvalid("");
    if (refocus) requestAnimationFrame(() => trigger.current?.focus());
  };
  const save = async (next: string, undoTo: string | null) => {
    const mine = ++turn.current;
    setOptimistic(next); setStatus({ kind: "saving" });
    try {
      await onSave(next);
      if (mine === turn.current) setStatus({ kind: "saved", previous: undoTo });
    } catch (error) {
      if (mine !== turn.current) return;
      setOptimistic(null);
      setStatus({ kind: "failed", message: error instanceof Error && error.message ? error.message : "No se pudo guardar.", attempt: next });
    }
  };
  const confirm = (refocus: boolean) => {
    if (closing.current) return;
    const decision = decideInlineEdit(draft, shown, { required, maxLength });
    if (decision.kind === "invalid") { setInvalid(decision.message); field.current?.focus(); return; }
    stop(refocus);
    if (decision.kind === "save") void save(decision.value, shown);
  };

  if (editing) return (
    <span className={styles.editor} data-testid="inline-edit-field">
      <input
        ref={field}
        value={draft}
        maxLength={maxLength + 40}
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={Boolean(invalid)}
        aria-describedby={`${id}-help`}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(event) => { setDraft(event.target.value); setInvalid(""); }}
        onBlur={(event) => { if (!(event.relatedTarget as HTMLElement | null)?.closest?.(`[data-inline="${id}"]`)) confirm(false); }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Enter") { event.preventDefault(); confirm(true); }
          if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); stop(true); }
        }}
      />
      <span className={styles.buttons} data-inline={id}>
        <button type="button" aria-label={`Guardar ${label}`} onClick={() => confirm(true)}><Check aria-hidden="true" /></button>
        <button type="button" aria-label="Cancelar" onClick={() => stop(true)}><X aria-hidden="true" /></button>
      </span>
      <small id={`${id}-help`} role={invalid ? "alert" : undefined} data-invalid={Boolean(invalid) || undefined}>{invalid || <>{hint} <span className={styles.keys}>Enter guarda · Esc cancela</span></>}</small>
    </span>
  );

  return (
    <span className={styles.value} data-status={status.kind}>
      <button ref={trigger} type="button" className={styles.trigger} data-empty={!shown || undefined} title={`Cambiar ${label}`} aria-label={`${shown || placeholder}. Cambiar ${label}`} onClick={() => start()}>
        <span>{shown || placeholder}</span><Pencil aria-hidden="true" />
      </button>
      <span className={styles.status} role="status">
        {status.kind === "saving" ? <><LoaderCircle className={styles.spin} aria-hidden="true" /><span>Guardando</span></> : null}
        {status.kind === "saved" ? <><Check aria-hidden="true" /><span>Guardado</span>{status.previous !== null ? <button type="button" onClick={() => void save(status.previous as string, null)}><RotateCcw aria-hidden="true" />Deshacer</button> : null}</> : null}
        {status.kind === "failed" ? <><TriangleAlert aria-hidden="true" /><span>{status.message}</span><button type="button" onClick={() => start(status.attempt)}>Corregir</button></> : null}
      </span>
    </span>
  );
}
