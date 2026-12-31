import type { Metadata } from "next";
import Link from "next/link";
import { getWebI18n } from "../lib/locale";
import styles from "./not-found.module.css";

const COPY = {
  "es-AR": {
    meta: "Página no encontrada · nexID",
    code: "Error 404",
    title: "No encontramos esta página",
    body: "Puede que el enlace esté incompleto o que la página haya cambiado de lugar. Desde acá podés seguir por donde más te sirva.",
    home: "Ir al inicio",
    demo: "Probar la demo",
    account: "Mi cuenta",
    tagTitle: "¿Llegaste desde una etiqueta?",
    tag: "Volvé a acercar el teléfono al producto: cada lectura abre un enlace nuevo, y los de lecturas anteriores vencen a los pocos minutos.",
  },
  en: {
    meta: "Page not found · nexID",
    code: "Error 404",
    title: "We couldn't find this page",
    body: "The link may be incomplete or the page may have moved. From here you can continue wherever is most useful.",
    home: "Go to home",
    demo: "Try the demo",
    account: "My account",
    tagTitle: "Did you come from a tag?",
    tag: "Hold your phone to the product again: every read opens a new link, and links from earlier reads expire within minutes.",
  },
  "pt-BR": {
    meta: "Página não encontrada · nexID",
    code: "Erro 404",
    title: "Não encontramos esta página",
    body: "O link pode estar incompleto ou a página pode ter mudado de lugar. Daqui você pode seguir por onde for mais útil.",
    home: "Ir para o início",
    demo: "Testar a demo",
    account: "Minha conta",
    tagTitle: "Chegou por uma etiqueta?",
    tag: "Aproxime o telefone do produto de novo: cada leitura abre um link novo, e os de leituras anteriores expiram em poucos minutos.",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getWebI18n();
  return { title: (COPY[locale as keyof typeof COPY] ?? COPY["es-AR"]).meta, robots: { index: false, follow: false } };
}

/** 404 de la web pública y de la cuenta del cliente: con la marca, en el idioma de la persona y con salidas útiles. */
export default async function NotFound() {
  const { locale } = await getWebI18n();
  const c = COPY[locale as keyof typeof COPY] ?? COPY["es-AR"];
  return (
    <main className={styles.page} data-testid="site-not-found">
      <section className={styles.card} aria-labelledby="not-found-title">
        <div className={styles.signal} aria-hidden="true">
          <span className={styles.ring} />
          <span className={styles.ring} />
          <span className={styles.ring} />
          <span className={styles.mark}>Ni</span>
        </div>
        <p className={styles.code}>{c.code}</p>
        <h1 id="not-found-title" className={styles.title}>{c.title}</h1>
        <p className={styles.body}>{c.body}</p>
        <nav className={styles.actions} aria-label={c.title}>
          <Link href="/" prefetch={false} className={`${styles.action} ${styles.primary}`}>{c.home}</Link>
          <Link href="/demo-lab" prefetch={false} className={styles.action}>{c.demo}</Link>
          <Link href="/me" prefetch={false} className={styles.action}>{c.account}</Link>
        </nav>
        <p className={styles.tag}><strong>{c.tagTitle}</strong> {c.tag}</p>
      </section>
    </main>
  );
}
