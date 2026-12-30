import Link from "next/link";
import styles from "./monthly-report.module.css";
import { MonthlyReportMailButton } from "./monthly-report-mail-button";
import { PrintButton } from "./print-button";
import { change, countryName, monthHeadlines, monthName, shiftMonth, type MonthlyReport } from "../lib/monthly-report";

const n = (v: number) => v.toLocaleString("es-AR");

export function MonthlyReportSheet({ report: r, tenantName, tenant }: { report: MonthlyReport; tenantName: string; tenant: string }) {
  const href = (month: string) => `/analytics/monthly?tenant=${encodeURIComponent(tenant)}&month=${month}`;
  const peak = Math.max(1, ...r.daily.map((d) => d.taps));
  const topCountries = r.countries.slice(0, 6), max = Math.max(1, topCountries[0]?.taps ?? 0), maxProduct = Math.max(1, r.products[0]?.taps ?? 0);
  const today = new Date(Date.parse(r.generatedAt) - 3 * 3_600_000).toISOString().slice(0, 10);
  return (
    <div className={styles.root} data-testid="monthly-report">
      <nav className={styles.bar} aria-label="Elegir mes">
        <Link prefetch={false} href={href(shiftMonth(r.month, -1))}>← {monthName(shiftMonth(r.month, -1))}</Link>
        {r.complete ? <Link prefetch={false} href={href(shiftMonth(r.month, 1))}>{monthName(shiftMonth(r.month, 1))} →</Link> : null}
        <PrintButton className={styles.primary}>Imprimir o guardar como PDF</PrintButton>
        <MonthlyReportMailButton tenant={tenant} month={r.month} />
      </nav>
      <article className={styles.sheet}>
        <header className={styles.head}>
          <div><p className={styles.muted}>Informe mensual</p><h1>{tenantName}</h1><p className={styles.muted}>{monthName(r.month)}{r.complete ? "" : ` · en curso, datos hasta el ${today.slice(8)}/${today.slice(5, 7)}`}</p></div>
          <span className={styles.brand}>nexID</span>
        </header>
        <ul className={styles.lead}>{monthHeadlines(r).map((line) => <li key={line}>{line}</li>)}</ul>
        <dl className={styles.kpis}>
          <div className={styles.kpi}><dt>Lecturas</dt><dd>{n(r.current.taps)}</dd><small>{r.complete ? change(r.current.taps, r.previous.taps) : `Mes anterior completo: ${n(r.previous.taps)}`}</small></div>
          <div className={styles.kpi}><dt>Productos distintos</dt><dd>{n(r.current.units)}</dd><small>Unidades tocadas al menos una vez</small></div>
          <div className={styles.kpi}><dt>Premios canjeados</dt><dd>{n(r.prizes.redeemed)}</dd><small>{n(r.prizes.won)} {r.prizes.won === 1 ? "entregado" : "entregados"} en el mes</small></div>
          <div className={styles.kpi}><dt>Señales para revisar</dt><dd>{n(r.current.duplicates + r.current.tamper)}</dd><small>{n(r.current.duplicates)} repetidas · {n(r.current.tamper)} de precinto</small></div>
        </dl>
        <section className={styles.section}>
          <h2>Lecturas por día</h2>
          <div className={styles.chart} role="img" aria-label={`Lecturas por día en ${monthName(r.month)}. Máximo: ${peak}`}>{r.daily.map((d) => <span key={d.d} className={styles.col} title={`${Number(d.d.slice(8))}: ${d.taps}`} style={{ height: d.taps ? `${Math.max(4, (d.taps / peak) * 100)}%` : 0 }} />)}</div>
          <div className={styles.axis}><span>1</span><span>{r.current.taps ? `máximo diario: ${n(peak)}` : "sin lecturas"}</span><span>{r.daily.length}</span></div>
        </section>
        <div className={styles.two}>
          <section className={styles.section}><h2>Desde dónde</h2>{topCountries.length ? <ul className={styles.rows}>{topCountries.map((c) => <li key={c.code}><span>{countryName(c.code)}</span><b>{n(c.taps)}</b><span className={styles.track} aria-hidden="true"><i style={{ width: `${(c.taps / max) * 100}%` }} /></span></li>)}</ul> : <p className={styles.muted}>Sin lecturas en el período.</p>}</section>
          <section className={styles.section}><h2>Lotes más leídos</h2>{r.products.length ? <ul className={styles.rows}>{r.products.map((p) => <li key={p.bid}><span>{p.name ? `${p.name} · ${p.bid}` : p.bid}</span><b>{n(p.taps)}</b><span className={styles.track} aria-hidden="true"><i style={{ width: `${(p.taps / maxProduct) * 100}%` }} /></span></li>)}</ul> : <p className={styles.muted}>Sin lecturas en el período.</p>}</section>
        </div>
        <section className={styles.section}>
          <h2>Sensores conectados</h2>
          {!r.sensors.monitored ? <p className={styles.muted}>No hubo sensores conectados enviando datos este mes. Los datos de demostración no se cuentan.</p> : (
            <>
              <p className={styles.muted}>{n(r.sensors.monitored)} {r.sensors.monitored === 1 ? "métrica controlada" : "métricas controladas"} · {n(r.sensors.excursionCount)} {r.sensors.excursionCount === 1 ? "desvío" : "desvíos"}</p>
              {r.sensors.excursions.length ? <ul className={styles.rows} style={{ marginTop: ".7rem" }}>{r.sensors.excursions.map((e, i) => <li key={i}><span>{e.metric} · {e.stage} · {e.bid} (rango {n(e.min)}–{n(e.max)}{e.unit})</span><b>{n(e.peak)}{e.unit}</b></li>)}</ul> : null}
            </>
          )}
        </section>
        <footer className={styles.foot}>
          Generado el {new Date(r.generatedAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", hour12: false, timeZone: "America/Argentina/Buenos_Aires" })} (hora de Argentina). Solo lecturas reales, sin robots ni demostraciones. Una lectura no equivale a una persona ni a una venta. El país es aproximado. Las lecturas repetidas y las alertas de precinto son señales para revisar, no fraudes confirmados.
        </footer>
      </article>
    </div>
  );
}
