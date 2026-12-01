import type { Metadata } from "next";
import { productUrls } from "@product/config";
import { ConnectedProductIndustryProvider } from "../../components/connected-product-industry-context";
import { AudienceSection, ControlCenterSection, ReadingOutcomesSection } from "../../components/home-extra-sections";
import { CommercialValueSection, SimpleTrustFlowSection } from "../../components/home-sections";
import homeStyles from "../../components/home-sections.module.css";
import { LandingMotion } from "../../components/landing-motion";
import { PublicSiteHeader } from "../../components/public-site-header";
import { SecurityExplainer } from "../../components/security-explainer";
import { getWebI18n } from "../../lib/locale";
import styles from "./platform.module.css";

const introByLocale = {
  "es-AR": { eyebrow: "Plataforma nexID", title: "Del producto físico a un pasaporte digital que se puede verificar", lead: "Cada unidad lleva una etiqueta NFC segura. Al acercar el celular, la plataforma valida la lectura, muestra el pasaporte del producto y le da a la marca datos reales de origen, canal y comunidad." },
  "pt-BR": { eyebrow: "Plataforma nexID", title: "Do produto físico a um passaporte digital verificável", lead: "Cada unidade leva uma etiqueta NFC segura. Ao aproximar o celular, a plataforma valida a leitura, mostra o passaporte do produto e entrega à marca dados reais de origem, canal e comunidade." },
  en: { eyebrow: "nexID platform", title: "From a physical product to a digital passport anyone can verify", lead: "Every unit carries a secure NFC tag. A phone tap is validated, the product passport opens, and the brand gets real data on origin, channel and community." },
} as const;

const metadataByLocale = {
  "es-AR": {
    title: "Cómo funciona la plataforma | nexID",
    description: "El recorrido completo de nexID: del producto a su pasaporte por rubro, qué muestra cada lectura, qué ve cada participante y cómo lo configura la marca.",
  },
  "pt-BR": {
    title: "Como a plataforma funciona | nexID",
    description: "O percurso completo da nexID: do produto ao passaporte por setor, o que cada leitura mostra, o que cada participante vê e como a marca configura.",
  },
  en: {
    title: "How the platform works | nexID",
    description: "The complete nexID journey: from product to passport by industry, what each reading shows, what every participant sees and how the brand sets it up.",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getWebI18n();
  const copy = metadataByLocale[locale];
  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical: "/platform" },
    openGraph: { title: copy.title, description: copy.description, url: "/platform" , images: [{ url: "/opengraph-image?surface=platform&campaign=default", width: 1200, height: 630 }] },
  };
}

// The detailed explanation that the short home links to.
export default async function PlatformPage() {
  const { locale } = await getWebI18n();
  const loginHref = `${process.env.NEXT_PUBLIC_APP_URL || productUrls.app}/login`;

  return (
    <>
      <PublicSiteHeader />
      <main id="main-content" tabIndex={-1} data-nav-inert className={`landing-root ${homeStyles.landing}`}>
        <LandingMotion />
        <header className={styles.intro} data-testid="platform-intro">
          <p className={styles.eyebrow}>{introByLocale[locale].eyebrow}</p>
          <h1 className={styles.title}>{introByLocale[locale].title}</h1>
          <p className={styles.lead}>{introByLocale[locale].lead}</p>
        </header>
        <ConnectedProductIndustryProvider>
          <SimpleTrustFlowSection locale={locale} />
          <ReadingOutcomesSection locale={locale} />
          <SecurityExplainer locale={locale} />
          <CommercialValueSection locale={locale} />
          <ControlCenterSection locale={locale} />
        </ConnectedProductIndustryProvider>
        <AudienceSection locale={locale} loginHref={loginHref} />
      </main>
    </>
  );
}
