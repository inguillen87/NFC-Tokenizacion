"use client";

import { useMemo, useState } from "react";
import { isOutsideTargetMarket } from "@product/core";
import { countryName } from "../lib/markets";
import type { MarketCoverage } from "../lib/market-coverage";
import { MarketPicker } from "./market-picker";
import { MarketSpread } from "./market-spread";
import styles from "./batch-market-panel.module.css";

/** Dónde se vende el lote y dónde se toca, juntos. Al cambiar los países, el gráfico responde en el acto. */
export function BatchMarketPanel({ bid, targets: initial, coverage, canEdit, className }: {
  bid: string; targets: readonly string[]; coverage: MarketCoverage | null; canEdit: boolean; className?: string;
}) {
  const [targets, setTargets] = useState<readonly string[]>(initial);
  const view = useMemo(() => coverage ? { ...coverage, targets: [...targets], countries: coverage.countries.map((item) => ({ ...item, outside: isOutsideTargetMarket(item.country, targets) })) } : null, [coverage, targets]);
  const outside = view?.countries.filter((item) => item.outside) ?? [];
  return (
    <section id="batch-market" className={className} data-testid="batch-market-panel">
      <div className={styles.head}>
        <div><h2>Dónde se vende</h2><p>{!targets.length ? "Elegí los países y te avisamos si una unidad aparece en otro." : outside.length ? `Se tocó en ${outside.length === 1 ? countryName(outside[0].country) : `${outside.length} países`}, donde no se vende.` : view?.countries.length ? "Todo lo que se tocó está donde se vende." : "Si una unidad aparece en otro país, te avisamos en Casos."}</p></div>
        <MarketPicker bid={bid} value={targets} seen={view?.countries.map((item) => item.country)} canEdit={canEdit} onChange={setTargets} />
      </div>
      {view ? <MarketSpread coverage={view} /> : null}
    </section>
  );
}
