import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroImmersiveSignal } from "./hero-immersive-signal";
import { HeroTapDemo } from "./hero-tap-demo";
import nexIdDppHero from "../../public/landing/nexid-dpp-hero-v3.webp";
import styles from "./home-sections.module.css";
import fx from "./home-enhancements.module.css";

// The home hero lives in its own module: it pulls the animated tap demo and its
// animation library, and /platform imports the other home sections without it.
type Content = {
  hero: {
    badge: string;
    title: string;
    body: string;
    primary: string;
    secondary: string;
  };
};

export function HeroSection({ content, locale }: { content: Content; locale: string }) {
  const isEn = locale === "en";
  const isBr = locale === "pt-BR";
  const hero = content.hero;
  const proofPoints = isEn
    ? ["Model, batch or item identity", "Available information and history", "NFC + QR, no app"]
    : isBr
      ? ["Identidade por modelo, lote ou unidade", "Informação e história disponíveis", "NFC + QR, sem app"]
      : ["Identidad por modelo, lote o unidad", "Información e historia disponibles", "NFC + QR, sin app"];

  return (
    <section className={`landing-hero-section ${styles.hero}`} data-hero-presentation="immersive" data-pause-offscreen aria-labelledby="home-title">
      <div className={fx.aurora} aria-hidden="true"><span /><span /><span /></div>
      <div className={`hero-immersive-media ${styles.media} ${fx.depth}`} aria-hidden="true">
        <Image src={nexIdDppHero} alt="" fill priority placeholder="blur" sizes="100vw" className="hero-immersive-image" />
        <div className="hero-immersive-veil" />
        <HeroImmersiveSignal locale={locale} />
      </div>
      <div className="hero-signal-field pointer-events-none absolute inset-0 z-0" aria-hidden="true" />
      <div className={`container-shell hero-story-grid ${styles.grid}`}>
          <div className={styles.copy}>
            <p className={styles.eyebrow}>{hero.badge}</p>
            <h1 id="home-title" className={styles.title}>{hero.title}</h1>
            <p className={styles.body}>{hero.body}</p>
            <div className={styles.actions} role="group" aria-label={isEn ? "Main actions" : isBr ? "Ações principais" : "Acciones principales"}>
                <Link href="/demo-lab" prefetch={false} className={styles.primary} data-demo-entry="demo-lab">
                  {isEn ? "Try the demo" : isBr ? "Testar a demo" : "Probar demo"}<ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/?contact=demo#contact-modal" prefetch={false} className={styles.secondary}>{hero.secondary}</Link>
            </div>
            <ul className={styles.proof} aria-label={isEn ? "Experience highlights" : isBr ? "Destaques da experiência" : "Claves de la experiencia"}>
              {proofPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <p className={styles.caption}>
              <span>{isEn ? "The product is the starting point" : isBr ? "O produto é o ponto de partida" : "El producto es el punto de partida"}</span>
              <small>{isEn ? "Illustrative NFC experience" : isBr ? "Experiência NFC ilustrativa" : "Experiencia NFC ilustrativa"}</small>
            </p>
          </div>
      </div>
      <HeroTapDemo locale={locale} />
    </section>
  );
}
