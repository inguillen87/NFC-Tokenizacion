"use client";
import { useEffect, useState } from "react";
import { Wine, ArrowUpRight } from "lucide-react";
import { elabelLinkLocale } from "../../lib/wine-elabel";
import { useSunLocale } from "./sun-locale-provider";
import styles from "./wine-elabel-link.module.css";

const copy = {
  "es-AR": { title: "Ingredientes e información nutricional", detail: "Etiqueta electrónica declarada por la bodega" },
  en: { title: "Ingredients and nutrition information", detail: "Electronic label declared by the winery" },
  "pt-BR": { title: "Ingredientes e informação nutricional", detail: "Rótulo eletrônico declarado pela vinícola" },
} as const;

// Aparece solo si la bodega publicó la etiqueta electrónica de este lote.
export function WineElabelLink({ tenant, bid, enabled }: { tenant: string; bid: string; enabled: boolean }) {
  const { locale } = useSunLocale();
  const [path, setPath] = useState<string | null>(null);
  useEffect(() => {
    setPath(null);
    if (!enabled || !tenant || !bid) return;
    const controller = new AbortController();
    fetch("/api/e-label?" + new URLSearchParams({ tenant, bid }), { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => { if (body?.ok === true && body.published === true && typeof body.path === "string" && body.path.startsWith("/e/")) setPath(body.path); })
      .catch(() => undefined);
    return () => controller.abort();
  }, [tenant, bid, enabled]);
  if (!path) return null;
  const c = copy[locale] ?? copy["es-AR"];
  const lang = elabelLinkLocale(locale, navigator.languages);
  return (
    <a className={styles.link} href={`${path}?lang=${lang}`} data-testid="wine-elabel-link">
      <span className={styles.icon}><Wine size={18} aria-hidden="true" /></span>
      <span className={styles.text}><strong>{c.title}</strong><small>{c.detail}</small></span>
      <ArrowUpRight size={18} className={styles.arrow} aria-hidden="true" />
    </a>
  );
}
