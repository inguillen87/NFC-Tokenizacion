"use client"; // Los límites de error tienen que ser componentes de cliente.

import { useEffect, useRef, useState } from "react";
import styles from "./not-found.module.css";
import errorStyles from "./error.module.css";

type Locale = "es-AR" | "pt-BR" | "en";

const COPY: Record<Locale, { code: string; title: string; body: string; retry: string; home: string; tagTitle: string; tag: string; reference: string }> = {
  "es-AR": {
    code: "Algo falló",
    title: "Esta página no se pudo mostrar",
    body: "Tuvimos un problema al cargarla. No se perdió nada de tu cuenta ni de tus productos. Probá de nuevo; si sigue igual, volvé al inicio.",
    retry: "Reintentar",
    home: "Ir al inicio",
    tagTitle: "¿Llegaste desde una etiqueta?",
    tag: "Volvé a acercar el teléfono al producto: cada lectura abre un enlace nuevo.",
    reference: "Referencia para soporte",
  },
  "pt-BR": {
    code: "Algo falhou",
    title: "Não foi possível mostrar esta página",
    body: "Tivemos um problema ao carregá-la. Nada da sua conta nem dos seus produtos foi perdido. Tente de novo; se continuar, volte ao início.",
    retry: "Tentar de novo",
    home: "Ir para o início",
    tagTitle: "Chegou por uma etiqueta?",
    tag: "Aproxime o telefone do produto de novo: cada leitura abre um link novo.",
    reference: "Referência para o suporte",
  },
  en: {
    code: "Something failed",
    title: "This page could not be displayed",
    body: "We hit a problem while loading it. Nothing in your account or your products was lost. Try again; if it keeps happening, go back to the home page.",
    retry: "Try again",
    home: "Go to home",
    tagTitle: "Did you come from a tag?",
    tag: "Hold your phone to the product again: every read opens a new link.",
    reference: "Reference for support",
  },
};

function localeFromDocument(): Locale {
  const lang = typeof document === "undefined" ? "" : document.documentElement.lang.toLowerCase();
  if (lang.startsWith("pt")) return "pt-BR";
  if (lang.startsWith("en")) return "en";
  return "es-AR";
}

/**
 * Pantalla de error de toda la web pública y de la cuenta del cliente. Antes, un fallo inesperado dejaba la pantalla
 * genérica del framework, en inglés y sin salida; ahora conserva la marca, el idioma y ofrece reintentar.
 */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  const [locale, setLocale] = useState<Locale>("es-AR");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest?: unknown }).digest ?? "") : "";

  useEffect(() => {
    setLocale(localeFromDocument());
    // El foco va al título para que un lector de pantalla anuncie qué pasó.
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    console.error(error);
  }, [error]);

  const c = COPY[locale];
  return (
    <main className={styles.page} data-testid="site-error">
      <section className={styles.card} aria-labelledby="site-error-title">
        <div className={styles.signal} aria-hidden="true">
          <span className={styles.mark}>Ni</span>
        </div>
        <p className={styles.code}>{c.code}</p>
        <h1 id="site-error-title" ref={titleRef} tabIndex={-1} className={`${styles.title} ${errorStyles.title}`}>
          {c.title}
        </h1>
        <p className={styles.body}>{c.body}</p>
        <div className={styles.actions}>
          <button type="button" onClick={() => retry()} className={`${styles.action} ${styles.primary} ${errorStyles.button}`}>
            {c.retry}
          </button>
          {/* Enlace común (no <Link>): una carga completa deja atrás el estado que falló. */}
          <a href="/" className={styles.action}>
            {c.home}
          </a>
        </div>
        <p className={styles.tag}>
          <strong>{c.tagTitle}</strong> {c.tag}
        </p>
        {digest ? (
          <p className={errorStyles.reference}>
            {c.reference}: <code>{digest}</code>
          </p>
        ) : null}
      </section>
    </main>
  );
}
