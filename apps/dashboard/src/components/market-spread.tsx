"use client";

import { useState } from "react";
import { countryName } from "../lib/markets";
import type { MarketCoverage } from "../lib/market-coverage";
import { caseDateTime } from "../lib/tag-cases";
import styles from "./market-spread.module.css";

const VISIBLE = 6;
const plural = (count: number, one: string, many: string) => `${count.toLocaleString("es-AR")} ${count === 1 ? one : many}`;

/** Dónde se toca el producto frente a dónde se vende. Color, trama y palabra dicen lo mismo: no depende sólo del color. */
export function MarketSpread({ coverage, title = "Dónde se tocó" }: { coverage: MarketCoverage; title?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  // Un mercado sin toques también es una respuesta: el producto todavía no llegó, o nadie lo tocó.
  const quiet = coverage.targets.filter((code) => !coverage.countries.some((item) => item.country === code));
  const rows = [...coverage.countries.filter((item) => item.outside), ...coverage.countries.filter((item) => !item.outside)];
  const most = Math.max(1, ...rows.map((item) => item.units));
  const shown = all ? rows : rows.slice(0, VISIBLE);

  return (
    <figure className={styles.figure} data-testid="market-spread">
      <figcaption>{title}<small>{coverage.units ? plural(coverage.units, "unidad", "unidades") : "Sin toques todavía"}{" · 90 días"}</small></figcaption>
      {rows.length ? (
        <ul className={styles.rows}>
          {shown.map((item, index) => {
            const open = active === item.country;
            return (
              <li key={item.country} data-outside={item.outside || undefined} data-known={coverage.targets.length > 0 || undefined} style={{ animationDelay: `${index * 45}ms` }}>
                <button type="button" aria-expanded={open} onMouseEnter={() => setActive(item.country)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(item.country)} onBlur={() => setActive(null)} onClick={() => setActive(item.country)}>
                  <span className={styles.name}>{countryName(item.country)}{item.outside ? <em>Fuera</em> : null}</span>
                  <span className={styles.track} aria-hidden="true"><i style={{ width: `${Math.max(4, item.units / most * 100)}%` }} /></span>
                  <b>{item.units.toLocaleString("es-AR")}<span className="sr-only"> {item.units === 1 ? "unidad" : "unidades"}</span></b>
                </button>
                {open ? (
                  <span className={styles.tip} role="tooltip">
                    <strong>{countryName(item.country)}{coverage.targets.length ? item.outside ? " · no es un mercado de este lote" : " · se vende acá" : ""}</strong>
                    <span>{plural(item.units, "unidad", "unidades")} en {plural(item.touches, "toque", "toques")}{item.cities.length ? ` · ${item.cities.join(", ")}` : ""}</span>
                    {item.lastAt ? <span>Último: {caseDateTime(item.lastAt)}</span> : null}
                    <span>{item.confirmed === item.touches ? "Confirmado con la ubicación del teléfono" : item.confirmed ? `${item.confirmed} de ${item.touches} con la ubicación del teléfono` : "País estimado por la red"}</span>
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : <p className={styles.quiet}>Cuando alguien toque una etiqueta de este lote, acá vas a ver en qué país fue.</p>}
      {rows.length > VISIBLE ? <button type="button" className={styles.more} aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Ver menos" : `Ver ${rows.length - VISIBLE} países más`}</button> : null}
      {rows.length && quiet.length ? <p className={styles.quiet}>Todavía sin toques en {quiet.length > 4 ? `${quiet.length} de tus mercados` : quiet.map(countryName).join(", ")}.</p> : null}
      {coverage.withoutCountry ? <p className={styles.quiet}>{plural(coverage.withoutCountry, "toque no informó", "toques no informaron")} el país.</p> : null}
    </figure>
  );
}
