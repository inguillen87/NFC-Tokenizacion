"use client";

import { ShieldAlert, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import styles from "./risk-event-board.module.css";

export type RiskBoardEvent = { key: string; date: string; place: string; unit: string; result: string; detail: string; level: string; levelLabel: string; score: string; rules: string[]; ruleLabels: string; action: string };
export type RiskBoardRule = { rule: string; label: string; events: number };

/** Reglas activadas y lecturas en un mismo lugar: tocar una regla deja sólo las lecturas que la dispararon. */
export function RiskEventBoard({ events, rules, note, empty }: { events: RiskBoardEvent[]; rules: RiskBoardRule[]; note: string; empty: ReactNode }) {
  const [rule, setRule] = useState<string | null>(null);
  const active = rules.find((item) => item.rule === rule);
  const shown = active ? events.filter((event) => event.rules.includes(active.rule)) : events;
  const top = Math.max(1, ...rules.map((item) => item.events));

  return (
    <div className={styles.board} data-testid="risk-event-board">
      <aside className={styles.rules} aria-labelledby="risk-rules-title">
        <h2 id="risk-rules-title">Por qué saltaron alertas</h2>
        {rules.length ? <>
          <p>Tocá un motivo para ver sus lecturas.</p>
          <ul>
            {rules.map((item) => (
              <li key={item.rule}>
                <button type="button" title={item.rule} aria-pressed={rule === item.rule} onClick={() => setRule(rule === item.rule ? null : item.rule)}>
                  <span>{item.label}</span><b>{item.events.toLocaleString("es-AR")}</b>
                  <i aria-hidden="true"><em style={{ inlineSize: `${Math.max(4, (item.events / top) * 100)}%` }} /></i>
                </button>
              </li>
            ))}
          </ul>
        </> : <p>Ninguna regla de riesgo se activó con estos filtros.</p>}
      </aside>

      <section className={styles.events} aria-labelledby="risk-events-title">
        <header>
          <div><h2 id="risk-events-title">Eventos explicables</h2><p>{note}</p></div>
          <p role="status" className={styles.count}>{shown.length} de {events.length} {events.length === 1 ? "lectura" : "lecturas"}</p>
        </header>
        {active ? <p className={styles.filter}><span>Motivo: <b>{active.label}</b></span><button type="button" onClick={() => setRule(null)}><X aria-hidden="true" />Quitar</button></p> : null}
        {!events.length ? empty : shown.length ? (
          <ul className={styles.list} tabIndex={0} aria-label="Lecturas con su explicación">
            {shown.map((event) => (
              <li key={event.key} data-level={event.level}>
                <div className={styles.when}><b>{event.date}</b><span>{event.place}</span><small>{event.unit}</small></div>
                <div className={styles.what}><b>{event.result}</b><span>{event.detail}</span></div>
                <div className={styles.why}><b>{event.ruleLabels}</b><span>{event.action}</span></div>
                <span className={styles.level}>{event.levelLabel}{event.score ? <small>{event.score}</small> : null}</span>
              </li>
            ))}
          </ul>
        ) : <p className={styles.none}><ShieldAlert aria-hidden="true" />Las lecturas con este motivo no están entre las {events.length} de la lista. Subí «Eventos visibles» en los filtros para traer más.</p>}
      </section>
    </div>
  );
}
