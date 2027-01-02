import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Globe2, Minus, PauseCircle, Star, TrendingUp, UserPlus, type LucideIcon } from "lucide-react";
import type { PeriodChange, PeriodChanges } from "../lib/period-changes";
import styles from "./period-changes.module.css";

const ICONS: Record<PeriodChange["id"], LucideIcon> = { quiet: PauseCircle, country: Globe2, surge: TrendingUp, people: UserPlus, top: Star };

/** Lo primero de la analítica: qué cambió contra el período anterior y qué se puede hacer con eso. */
export function PeriodChangesPanel({ data, links }: { data: PeriodChanges; links: (action: PeriodChange["action"]) => string | null }) {
  const Trend = data.now > data.before ? ArrowUpRight : data.now < data.before ? ArrowDownRight : Minus;
  return (
    <section className={styles.panel} aria-label="Qué cambió" data-testid="period-changes">
      <div className={styles.lead} data-tone={data.tone}>
        <span className={styles.seal} aria-hidden="true"><Trend /></span>
        <div><h2>{data.title}</h2><p>{data.text}</p></div>
        {data.now || data.before ? <Bars now={data.now} before={data.before} /> : null}
      </div>
      {data.changes.length ? <ul className={styles.list}>{data.changes.map((change, index) => {
        const Icon = ICONS[change.id];
        const href = links(change.action);
        const body = <><span className={styles.icon} aria-hidden="true"><Icon /></span><span className={styles.text}><b>{change.title}</b><small>{change.text}</small>{href ? <i>{change.action.label}<ArrowRight aria-hidden="true" /></i> : null}</span>{change.before === null ? null : <Bars now={change.now} before={change.before} />}</>;
        return <li key={change.id} data-tone={change.tone} style={{ animationDelay: `${60 + index * 45}ms` }}>{href ? <Link href={href} prefetch={false}>{body}</Link> : <div>{body}</div>}</li>;
      })}</ul> : null}
    </section>
  );
}

/** Antes y ahora, a la misma escala. Las cifras están en el texto: acá sólo se ve la proporción. */
function Bars({ now, before }: { now: number; before: number }) {
  const top = Math.max(now, before, 1);
  return <span className={styles.bars} aria-hidden="true">{([["Antes", before], ["Ahora", now]] as const).map(([label, value]) => <span key={label} data-now={label === "Ahora" || undefined}><em>{value.toLocaleString("es-AR")}</em><i style={{ blockSize: `${Math.max(4, Math.round((value / top) * 100))}%` }} /><small>{label}</small></span>)}</span>;
}
