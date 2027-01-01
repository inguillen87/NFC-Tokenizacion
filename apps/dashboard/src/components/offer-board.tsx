"use client";

import { Check, Copy, ExternalLink, Gift, Search, Users } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { filterOffers, groupOffers, offerBucket, type BoardOffer, type OfferFilter } from "../lib/offer-board";
import { PhoneFold } from "./phone-fold";
import styles from "./offer-board.module.css";

const FILTERS: readonly { id: OfferFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "active", label: "Activas" },
  { id: "draft", label: "Borradores" },
  { id: "other", label: "Pausadas y otras" },
];

/** Ofertas a la izquierda y, al lado, cómo se lee la elegida del lado del cliente. */
export function OfferBoard({ offers, company, catalogHref }: { offers: BoardOffer[]; company: string; catalogHref: string }) {
  const groups = useMemo(() => groupOffers(offers), [offers]);
  const [filter, setFilter] = useState<OfferFilter>("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const preview = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);
  const shown = filterOffers(groups, filter, query);
  const current = shown.find((offer) => offer.id === picked) ?? shown[0];

  async function copy() {
    if (!current) return;
    try { await navigator.clipboard.writeText([current.title, current.description].filter(Boolean).join("\n")); setCopied("ok"); }
    catch { setCopied("error"); }
  }

  return (
    <section className={styles.board} aria-label="Ofertas de la empresa" data-testid="offer-board">
      <div className={styles.tools}>
        <div className={styles.filters} role="group" aria-label="Filtrar por estado">
          {FILTERS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}<b>{filterOffers(groups, id, "").length}</b></button>
          ))}
        </div>
        <label className={styles.search}><Search aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar oferta o producto" aria-label="Buscar oferta o producto" /></label>
      </div>
      {current ? (
        <div className={styles.layout}>
          <div className={styles.results}><PhoneFold key={`${filter}:${query}`} as="ul" count={shown.length} limit={5} noun="resultados" className={styles.list} label="Resultados">
            {shown.map((offer) => (
              <li key={offer.id}>
                <button type="button" className={styles.item} aria-pressed={offer.id === current.id} onClick={() => { setPicked(offer.id); setCopied(null); if (window.matchMedia("(max-width: 860px)").matches) preview.current?.scrollIntoView({ block: "center" }); }}>
                  <span className={styles.state} data-state={offerBucket(offer.status)}>{offer.statusLabel}</span>
                  <strong>{offer.title}</strong>
                  <small>{offer.product} · <span title={offer.kindCode}>{offer.kind}</span></small>
                  {offer.copies > 1 ? <em>{offer.copies} cargadas iguales</em> : null}
                </button>
              </li>
            ))}
          </PhoneFold></div>
          <aside ref={preview} className={styles.preview} aria-live="polite" aria-label="Oferta elegida">
            <p className={styles.caption}>Así se lee del lado del cliente</p>
            <div className={styles.phone} key={current.id}>
              <span className={styles.brand}><Gift aria-hidden="true" />{company}</span>
              <h2>{current.title}</h2>
              {current.description ? <p>{current.description}</p> : <p>Sin descripción cargada.</p>}
              <span className={styles.product}>{current.product}</span>
            </div>
            <p className={styles.audience}><Users aria-hidden="true" /><span>La ven: <b title={current.audienceCode}>{current.audience}</b></span></p>
            {offerBucket(current.status) !== "active" ? <p className={styles.notice}>Está en «{current.statusLabel}»: todavía no figura como activa.</p> : null}
            <div className={styles.actions}>
              <button type="button" onClick={copy}>{copied === "ok" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied === "ok" ? "Texto copiado" : "Copiar texto"}</button>
              <a href={catalogHref} target="_blank" rel="noreferrer">Abrir catálogo del cliente<ExternalLink aria-hidden="true" /></a>
            </div>
            {copied === "error" ? <p role="status" className={styles.notice}>No se pudo copiar. Seleccioná el texto de la tarjeta.</p> : null}
          </aside>
        </div>
      ) : (
        <div className={styles.empty}>
          <Gift aria-hidden="true" />
          <p>{groups.length ? "Ninguna oferta coincide con la búsqueda." : "Todavía no hay ofertas cargadas."}</p>
          {groups.length ? <button type="button" onClick={() => { setFilter("all"); setQuery(""); }}>Ver todas</button> : null}
        </div>
      )}
    </section>
  );
}
