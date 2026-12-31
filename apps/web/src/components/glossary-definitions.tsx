"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import {
  GLOSSARY_GROUP_ORDER,
  filterGlossary,
  highlightParts,
  type GlossaryDefinitionsCopy,
  type GlossaryGroupId,
} from "../lib/glossary-definitions";
import styles from "./glossary-definitions.module.css";

type GroupFilter = GlossaryGroupId | "all";

function Highlighted({ text, query }: { text: string; query: string }) {
  const parts = highlightParts(text, query);
  if (parts.length === 1 && !parts[0].match) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark key={index} className={styles.mark}>
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

/**
 * Definiciones para quien llega sin conocer el vocabulario. El listado completo
 * sale en el HTML del servidor; el buscador y los filtros solo lo acotan.
 */
export function GlossaryDefinitions({ copy }: { copy: GlossaryDefinitionsCopy }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<GroupFilter>("all");
  const titleId = useId();
  const searchId = useId();

  const visible = useMemo(() => filterGlossary(copy.items, query, group), [copy.items, query, group]);
  const countLabel =
    visible.length === 1 ? copy.countOne : copy.countMany.replace("{n}", String(visible.length));
  const filters: Array<{ id: GroupFilter; label: string }> = [
    { id: "all", label: copy.all },
    ...GLOSSARY_GROUP_ORDER.map((id) => ({ id, label: copy.groups[id] })),
  ];

  return (
    <section id="definiciones" className={styles.root} aria-labelledby={titleId}>
      <div className={styles.head}>
        <p className={styles.eyebrow}>
          <span className={styles.eyebrowDot} aria-hidden="true" />
          {copy.eyebrow}
        </p>
        <h2 id={titleId} className={styles.title}>
          {copy.title}
        </h2>
        <p className={styles.lead}>{copy.lead}</p>
      </div>

      <div className={styles.controls}>
        <div className={styles.search}>
          <label htmlFor={searchId} className={styles.searchLabel}>
            {copy.searchLabel}
          </label>
          <div className={styles.searchField}>
            <Search className={styles.searchIcon} aria-hidden="true" />
            <input
              id={searchId}
              className={styles.searchInput}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.searchPlaceholder}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
            />
            {query ? (
              <button type="button" className={styles.clear} onClick={() => setQuery("")} aria-label={copy.clearLabel}>
                <X aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className={styles.chips} role="group" aria-label={copy.filterLabel}>
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              className={styles.chip}
              data-group={filter.id}
              aria-pressed={group === filter.id}
              onClick={() => setGroup(filter.id)}
            >
              {filter.id === "all" ? null : <span className={styles.chipDot} aria-hidden="true" />}
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <p className={styles.count} role="status" aria-live="polite">
        {countLabel}
      </p>

      {visible.length ? (
        <dl className={styles.grid}>
          {visible.map((item) => (
            <div key={item.id} id={`def-${item.id}`} className={styles.card} data-group={item.group}>
              <dt className={styles.term}>
                <Highlighted text={item.term} query={query} />
              </dt>
              <dd className={styles.def}>
                <Highlighted text={item.def} query={query} />
              </dd>
              <dd className={styles.tag}>{copy.groups[item.group]}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className={styles.empty}>{copy.empty}</p>
      )}

      <div className={styles.links}>
        <Link className={styles.link} href="/normas">
          {copy.standardsLink}
          <ArrowRight aria-hidden="true" />
        </Link>
        <a className={styles.link} href="#approved">
          {copy.guideLink}
          <ArrowRight aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
