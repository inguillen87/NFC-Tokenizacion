"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, ExternalLink, Menu, X } from "lucide-react";
import { LocaleSwitcher, ThemeToggle, type Theme } from "@product/ui";
import type { AppLocale } from "@product/config";
import { MarketingHeaderBrand } from "./marketing-header-brand";
import { focusInitialPassportFragment } from "./passport-fragment-restoration";
import { SUN_DEMO_GALLERY_HREF } from "../lib/sun-demo-links";
import styles from "./marketing-mega-nav.module.css";

type NavItem = {
  label: string;
  description: string;
  href: string;
  badge?: string;
  external?: boolean;
};

type NavGroup = {
  id: string;
  label: string;
  eyebrow: string;
  description: string;
  featured: NavItem;
  items: NavItem[];
};

type NavigationCopy = {
  ariaLabel: string;
  passport: string;
  about: string;
  account: string;
  login: string;
  demo: string;
  menu: string;
  close: string;
  groups: NavGroup[];
};

type MarketingMegaNavProps = {
  locale: AppLocale;
  locales: readonly AppLocale[];
  initialTheme: Theme;
  loginHref: string;
  meetingHref: string;
};

function getNavigationCopy(locale: AppLocale, meetingHref: string): NavigationCopy {
  if (locale === "en") {
    return {
      ariaLabel: "Main navigation",
      passport: "Demos by industry",
      about: "About us",
      account: "My account",
      login: "Business",
      demo: "Try the demo",
      menu: "Open navigation",
      close: "Close navigation",
      groups: [
        {
          id: "solutions",
          label: "Solutions",
          eyebrow: "By business need",
          description: "Start with the outcome you need. The technical depth stays available when you want it.",
          featured: { label: "Build your product passport", description: "Define information, granularity, carrier and access by role.", href: "/demo-lab" },
          items: [
            { label: "Product identity and protection", description: "Validate tag evidence without treating it as proof of the physical object.", href: "/demo-lab?scenario=nfc-424" },
            { label: "Traceability and evidence", description: "Connect declared events, controls and public proofs.", href: "/demo-lab?scenario=dual-proof" },
            { label: "Digital product passport", description: "Structure product information and history by model, batch or individual item.", href: "/demo-lab?scenario=polygon-ownership" },
            { label: "Loyalty and engagement", description: "Turn a tap into service, benefits and repeat purchase.", href: "/demo-lab?scenario=qr-gs1" },
            { label: "Plans and pilots", description: "Compare a controlled pilot, scalable rollout and enterprise scope.", href: "/pricing" },
          ],
        },
        {
          id: "industries",
          label: "Industries",
          eyebrow: "Ready-to-explore journeys",
          description: "See the same platform adapted to the language and operating reality of each industry.",
          featured: { label: "Explore every industry", description: "Compare all guided product journeys in Demo Lab.", href: "/demo-lab" },
          items: [
            { label: "Wine and beverages", description: "Origin, opening evidence and direct-to-consumer service.", href: "/demo-lab?vertical=wine" },
            { label: "Packaging", description: "Materials, product information and connected packaging experiences.", href: "/demo-lab?profile=packaging" },
            { label: "Pharma and health", description: "Controlled evidence and guided safety information.", href: "/demo-lab?vertical=pharma" },
            { label: "Agro and seeds", description: "Batch context, channel controls and field verification.", href: "/demo-lab?vertical=seeds" },
            { label: "Logistics", description: "Declared milestones, exceptions and operational handoffs.", href: "/demo-lab?vertical=logistics" },
            { label: "Events", description: "Access, benefits and post-event digital experiences.", href: "/demo-lab?vertical=bracelet" },
          ],
        },
        {
          id: "platform",
          label: "Platform",
          eyebrow: "See how nexID works",
          description: "Move from a guided experience to proof tools, field mode and integration surfaces.",
          featured: { label: "Guided experience", description: "See the complete consumer and operator flow.", href: "/demo" },
          items: [
            { label: "Demo Lab", description: "Run transparent, scope-labelled product scenarios.", href: "/demo-lab" },
            { label: "Verify public evidence", description: "Check public evidence without exposing private data.", href: "/proof/verify" },
            { label: "NFC passport demos", description: "Explore sample experiences for different industries.", href: SUN_DEMO_GALLERY_HREF },
            { label: "Offline field mode", description: "Review the controlled workflow for low-connectivity sites.", href: "/offline" },
            { label: "How it works and security", description: "The complete journey and security explained simply or technically.", href: "/platform" },
            { label: "Consumer portal", description: "Access passports, certificates, rewards and ownership.", href: "/me" },
            { label: "SDK and APIs", description: "Integrate the platform when your technical team is ready.", href: "/sdk" },
          ],
        },
        {
          id: "resources",
          label: "Resources",
          eyebrow: "Guides and support",
          description: "Explore product guides and technical documentation, or talk to the nexID team.",
          featured: { label: "Talk to a specialist", description: "Review your use case and define the next useful step.", href: meetingHref, external: true },
          items: [
            { label: "About us", description: "Meet nexID, the Inmovar Latam ecosystem and its founder.", href: "/about" },
            { label: "Documentation", description: "Guides, operating concepts and frequently asked questions.", href: "/docs" },
            { label: "Architecture", description: "Understand the platform layers and technology choices.", href: "/stack" },
            { label: "Glossary", description: "Plain-language definitions for physical and digital concepts.", href: "/glossary" },
            { label: "Compare approaches", description: "Plain QR, brand app, physical label and nexID, side by side.", href: "/compare" },
            { label: "Standards and regulations", description: "Secure NFC, GS1, EU passport, pharma and privacy, with their real status.", href: "/normas" },
            { label: "By audience", description: "A focused view for brands, resellers and institutions.", href: "/audiences" },
            { label: "Reseller program", description: "Explore the partner model and regional rollout.", href: "/resellers" },
          ],
        },
      ],
    };
  }

  if (locale === "pt-BR") {
    return {
      ariaLabel: "Navegação principal",
      passport: "Demos por setor",
      about: "Quem somos",
      account: "Minha conta",
      login: "Empresas",
      demo: "Experimentar demo",
      menu: "Abrir navegação",
      close: "Fechar navegação",
      groups: [
        {
          id: "solutions",
          label: "Soluções",
          eyebrow: "Por necessidade de negócio",
          description: "Comece pelo resultado que você busca. A profundidade técnica continua disponível quando precisar.",
          featured: { label: "Crie o passaporte do produto", description: "Defina informação, granularidade, suporte e acesso por função.", href: "/demo-lab" },
          items: [
            { label: "Identidade e proteção do produto", description: "Valide a evidência do tag sem tratá-la como prova do objeto físico.", href: "/demo-lab?scenario=nfc-424" },
            { label: "Rastreabilidade e evidência", description: "Conecte eventos declarados, controles e provas públicas.", href: "/demo-lab?scenario=dual-proof" },
            { label: "Passaporte digital de produto", description: "Estruture informação e histórico por modelo, lote ou item individual.", href: "/demo-lab?scenario=polygon-ownership" },
            { label: "Fidelização e experiência", description: "Transforme um tap em serviço, benefícios e recompra.", href: "/demo-lab?scenario=qr-gs1" },
            { label: "Planos e pilotos", description: "Compare piloto controlado, rollout escalável e escopo enterprise.", href: "/pricing" },
          ],
        },
        {
          id: "industries",
          label: "Indústrias",
          eyebrow: "Jornadas prontas para explorar",
          description: "Veja a plataforma adaptada à linguagem e à operação de cada setor.",
          featured: { label: "Explorar todos os setores", description: "Compare todas as jornadas guiadas no Demo Lab.", href: "/demo-lab" },
          items: [
            { label: "Vinhos e bebidas", description: "Origem, evidência de abertura e serviço direto.", href: "/demo-lab?vertical=wine" },
            { label: "Packaging", description: "Materiais, informação do produto e experiências com embalagens conectadas.", href: "/demo-lab?profile=packaging" },
            { label: "Farma e saúde", description: "Evidência controlada e informação de segurança guiada.", href: "/demo-lab?vertical=pharma" },
            { label: "Agro e sementes", description: "Contexto de lote, controle de canal e verificação em campo.", href: "/demo-lab?vertical=seeds" },
            { label: "Logística", description: "Marcos declarados, exceções e passagens operacionais.", href: "/demo-lab?vertical=logistics" },
            { label: "Eventos", description: "Acesso, benefícios e experiências digitais pós-evento.", href: "/demo-lab?vertical=bracelet" },
          ],
        },
        {
          id: "platform",
          label: "Plataforma",
          eyebrow: "Veja como nexID funciona",
          description: "Passe da experiência guiada para provas, modo de campo e integrações.",
          featured: { label: "Experiência guiada", description: "Veja o fluxo completo para consumidor e operador.", href: "/demo" },
          items: [
            { label: "Demo Lab", description: "Execute cenários transparentes com escopo declarado.", href: "/demo-lab" },
            { label: "Verificar evidência pública", description: "Confira evidência pública sem expor dados privados.", href: "/proof/verify" },
            { label: "Demos do passaporte NFC", description: "Explore experiências de exemplo para diferentes setores.", href: SUN_DEMO_GALLERY_HREF },
            { label: "Modo de campo offline", description: "Revise o fluxo controlado para locais sem conectividade.", href: "/offline" },
            { label: "Como funciona e segurança", description: "O percurso completo e a segurança explicada de forma simples ou técnica.", href: "/platform" },
            { label: "Portal do consumidor", description: "Acesse passaportes, certificados, benefícios e ownership.", href: "/me" },
            { label: "SDK e APIs", description: "Integre a plataforma quando sua equipe técnica estiver pronta.", href: "/sdk" },
          ],
        },
        {
          id: "resources",
          label: "Recursos",
          eyebrow: "Guias e suporte",
          description: "Consulte guias de uso e documentação técnica, ou fale com a equipe nexID.",
          featured: { label: "Falar com um especialista", description: "Revise seu caso e defina o próximo passo útil.", href: meetingHref, external: true },
          items: [
            { label: "Quem somos", description: "Conheça a nexID, o ecossistema Inmovar Latam e seu fundador.", href: "/about" },
            { label: "Documentação", description: "Guias, conceitos operacionais e perguntas frequentes.", href: "/docs" },
            { label: "Arquitetura", description: "Entenda as camadas e escolhas tecnológicas da plataforma.", href: "/stack" },
            { label: "Glossário", description: "Definições claras para conceitos físicos e digitais.", href: "/glossary" },
            { label: "Comparar abordagens", description: "QR comum, app próprio, etiqueta física e nexID, lado a lado.", href: "/compare" },
            { label: "Normas e padrões", description: "NFC seguro, GS1, passaporte da UE, farma e privacidade, com estado real.", href: "/normas" },
            { label: "Por audiência", description: "Uma visão focada para marcas, revendas e instituições.", href: "/audiences" },
            { label: "Programa reseller", description: "Explore o modelo de parceiros e rollout regional.", href: "/resellers" },
          ],
        },
      ],
    };
  }

  return {
    ariaLabel: "Navegación principal",
    passport: "Demos por rubro",
    about: "Quiénes somos",
    account: "Mi cuenta",
    login: "Empresas",
    demo: "Probar demo",
    menu: "Abrir navegación",
    close: "Cerrar navegación",
    groups: [
      {
        id: "solutions",
        label: "Soluciones",
        eyebrow: "Por necesidad de negocio",
        description: "Empezá por el resultado que buscás. La profundidad técnica sigue disponible cuando la necesitás.",
        featured: { label: "Creá el pasaporte de tu producto", description: "Definí información, granularidad, soporte y acceso según cada rol.", href: "/demo-lab" },
        items: [
          { label: "Identidad y protección de producto", description: "Validá la evidencia del tag sin tratarla como prueba del objeto físico.", href: "/demo-lab?scenario=nfc-424" },
          { label: "Trazabilidad y evidencia", description: "Conectá eventos declarados, controles y pruebas públicas.", href: "/demo-lab?scenario=dual-proof" },
          { label: "Pasaporte digital de producto", description: "Estructurá información e historia por modelo, lote o unidad.", href: "/demo-lab?scenario=polygon-ownership" },
          { label: "Fidelización y experiencia", description: "Convertí un toque en servicio, beneficios y recompra.", href: "/demo-lab?scenario=qr-gs1" },
          { label: "Planes y pilotos", description: "Compará un piloto controlado, un despliegue escalable y el alcance enterprise.", href: "/pricing" },
        ],
      },
      {
        id: "industries",
        label: "Industrias",
        eyebrow: "Recorridos listos para explorar",
        description: "Mirá la misma plataforma adaptada al lenguaje y la operación de cada sector.",
        featured: { label: "Explorar todas las industrias", description: "Compará todos los recorridos guiados en Demo Lab.", href: "/demo-lab" },
        items: [
          { label: "Vinos y bebidas", description: "Origen, evidencia de apertura y servicio directo al cliente.", href: "/demo-lab?vertical=wine" },
          { label: "Packaging", description: "Materiales, información del producto y experiencias de envases conectados.", href: "/demo-lab?profile=packaging" },
          { label: "Farma y salud", description: "Evidencia controlada e información de seguridad guiada.", href: "/demo-lab?vertical=pharma" },
          { label: "Agro y semillas", description: "Contexto de lote, control de canal y verificación en campo.", href: "/demo-lab?vertical=seeds" },
          { label: "Logística", description: "Hitos declarados, excepciones y traspasos operativos.", href: "/demo-lab?vertical=logistics" },
          { label: "Eventos", description: "Acceso, beneficios y experiencias digitales posteriores.", href: "/demo-lab?vertical=bracelet" },
        ],
      },
      {
        id: "platform",
        label: "Plataforma",
        eyebrow: "Mirá cómo funciona nexID",
        description: "Pasá de una experiencia guiada a las pruebas, el modo de campo y las integraciones.",
        featured: { label: "Experiencia guiada", description: "Mirá el flujo completo para cliente y operador.", href: "/demo" },
        items: [
          { label: "Demo Lab", description: "Probá escenarios transparentes con alcance declarado.", href: "/demo-lab" },
          { label: "Verificar evidencia pública", description: "Comprobá evidencia pública sin exponer datos privados.", href: "/proof/verify" },
          { label: "Demos del pasaporte NFC", description: "Explorá experiencias de muestra para distintos rubros.", href: SUN_DEMO_GALLERY_HREF },
          { label: "Modo de campo offline", description: "Revisá el flujo controlado para lugares sin conectividad.", href: "/offline" },
          { label: "Cómo funciona y seguridad", description: "El recorrido completo y la seguridad explicada en simple o en técnico.", href: "/platform" },
          { label: "Portal del consumidor", description: "Accedé a pasaportes, certificados, beneficios y propiedad.", href: "/me" },
          { label: "SDK y APIs", description: "Integrá la plataforma cuando tu equipo técnico esté listo.", href: "/sdk" },
        ],
      },
      {
        id: "resources",
        label: "Recursos",
        eyebrow: "Guías y ayuda",
        description: "Consultá guías de uso y documentación técnica, o hablá con el equipo de nexID.",
        featured: { label: "Hablar con un especialista", description: "Revisá tu caso y definí el próximo paso útil.", href: meetingHref, external: true },
        items: [
          { label: "Quiénes somos", description: "Conocé nexID, el ecosistema Inmovar Latam y a su fundador.", href: "/about" },
          { label: "Documentación", description: "Guías, conceptos operativos y preguntas frecuentes.", href: "/docs" },
          { label: "Arquitectura", description: "Entendé las capas y decisiones tecnológicas de la plataforma.", href: "/stack" },
          { label: "Glosario", description: "Definiciones claras para conceptos físicos y digitales.", href: "/glossary" },
          { label: "Comparar enfoques", description: "QR común, app propia, etiqueta física y nexID, lado a lado.", href: "/compare" },
            { label: "Normas y estándares", description: "NFC seguro, GS1, pasaporte de la UE, farma y privacidad, con su estado real.", href: "/normas" },
          { label: "Por audiencia", description: "Una vista enfocada para marcas, resellers e instituciones.", href: "/audiences" },
          { label: "Programa reseller", description: "Explorá el modelo de partners y despliegue regional.", href: "/resellers" },
        ],
      },
    ],
  };
}

const navigationGroupPathPrefixes: Record<string, readonly string[]> = {
  solutions: ["/pricing"],
  industries: [],
  platform: ["/demo", "/demo-lab", "/proof", "/sun", "/offline", "/login", "/sdk"],
  resources: ["/about", "/docs", "/stack", "/glossary", "/audiences", "/resellers"],
};

function isNavigationGroupCurrent(groupId: string, pathname: string) {
  return (navigationGroupPathPrefixes[groupId] ?? []).some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function MenuLink({ item, currentPath, featured = false, onNavigate }: { item: NavItem; currentPath: string; featured?: boolean; onNavigate?: () => void }) {
  const itemPath = item.href.split(/[?#]/)[0];
  const isCurrent = !item.external && !/[?#]/.test(item.href) && itemPath !== "/" && currentPath === itemPath;
  const className = featured ? `${styles.menuItem} ${styles.featuredItem}` : styles.menuItem;
  const content = (
    <>
      <span className={styles.menuItemCopy}>
        <span className={styles.menuItemTitle}>
          {item.label}
          {item.badge ? <small>{item.badge}</small> : null}
        </span>
        <span className={styles.menuItemDescription}>{item.description}</span>
      </span>
      {item.external ? <ExternalLink aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
    </>
  );

  if (item.external) {
    return <a href={item.href} target="_blank" rel="noopener noreferrer" className={className} data-menu-link onClick={onNavigate}>{content}</a>;
  }

  return (
    <Link href={item.href} prefetch={false} className={className} data-menu-link aria-current={isCurrent ? "page" : undefined} onClick={onNavigate}>
      {content}
    </Link>
  );
}

export function MarketingMegaNav({ locale, locales, initialTheme, loginHref, meetingHref }: MarketingMegaNavProps) {
  const pathname = usePathname();
  const copy = getNavigationCopy(locale, meetingHref);
  const industries = copy.groups.find((group) => group.id === "industries");
  const groups = copy.groups.filter((group) => group.id !== "industries");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigationRef = useRef<HTMLDivElement>(null);
  const mobileDialogRef = useRef<HTMLDivElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const groupButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const closeTimerRef = useRef<number | null>(null);
  const mobileCloseReasonRef = useRef<"dismiss" | "navigate">("dismiss");
  const openMenuSourceRef = useRef<"hover" | "click" | null>(null);

  function closeMobileMenu(reason: "dismiss" | "navigate" = "dismiss") {
    mobileCloseReasonRef.current = reason;
    setMobileOpen(false);
  }

  function handleDemoNavigation(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    closeDesktopMenu();
    closeMobileMenu("navigate");
  }

  function cancelScheduledClose() {
    if (closeTimerRef.current === null) return;
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }

  function openDesktopMenu(groupId: string, source: "hover" | "click") {
    cancelScheduledClose();
    openMenuSourceRef.current = source;
    setOpenMenu(groupId);
  }

  function closeDesktopMenu() {
    cancelScheduledClose();
    openMenuSourceRef.current = null;
    setOpenMenu(null);
  }

  function handleDesktopMenuEnter(event: ReactPointerEvent<HTMLDivElement>, groupId: string) {
    if (event.pointerType !== "mouse") return;
    if (openMenu === groupId && openMenuSourceRef.current === "click") {
      cancelScheduledClose();
      return;
    }
    openDesktopMenu(groupId, "hover");
  }

  function scheduleDesktopMenuClose(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (openMenuSourceRef.current === "click") return;
    const groupElement = event.currentTarget;
    cancelScheduledClose();
    if (groupElement.contains(document.activeElement)) return;
    closeTimerRef.current = window.setTimeout(() => {
      if (groupElement.contains(document.activeElement)) {
        closeTimerRef.current = null;
        return;
      }
      openMenuSourceRef.current = null;
      setOpenMenu(null);
      closeTimerRef.current = null;
    }, 340);
  }

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    closeMobileMenu("navigate");
    openMenuSourceRef.current = null;
    setOpenMenu(null);
    if (pathname === "/" || pathname === "/platform") return focusInitialPassportFragment();
  }, [pathname]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    let previousDesktop = desktop.matches;
    let displacedFocus: HTMLElement | null = null;
    let focusFrame = 0;

    function isVisible(element: HTMLElement) {
      return element.isConnected && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
    }

    function clearPendingFocus() {
      displacedFocus = null;
      window.cancelAnimationFrame(focusFrame);
    }

    function onFocusOut(event: FocusEvent) {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !navigationRef.current?.contains(target)) return;
      if (event.relatedTarget !== null || isVisible(target)) {
        // Removing the drawer can blur its last control while React commits.
        // Real changes of destination cancel restoration through the focusin listener.
        displacedFocus = null;
        return;
      }
      // CSS can remove focus before the media-query change event is delivered.
      // Retain only a control hidden by this pending layout change, never old focus.
      displacedFocus = desktop.matches !== previousDesktop ? target : null;
    }

    function onPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node) || !navigationRef.current?.contains(event.target)) clearPendingFocus();
    }

    function onBreakpointChange() {
      const activeElement = document.activeElement;
      const focusedElement = activeElement instanceof HTMLElement && navigationRef.current?.contains(activeElement)
        ? activeElement
        : activeElement === document.body ? displacedFocus : null;
      displacedFocus = null;
      previousDesktop = desktop.matches;
      closeMobileMenu("navigate");
      closeDesktopMenu();
      window.cancelAnimationFrame(focusFrame);
      if (!focusedElement) return;

      // The available controls change with the layout. Keep an existing visible focus target.
      focusFrame = window.requestAnimationFrame(() => {
        if (!document.hasFocus()) return;
        if (document.activeElement !== focusedElement && document.activeElement !== document.body) return;
        if (isVisible(focusedElement)) return;
        const target = desktop.matches ? groupButtonRefs.current.solutions : mobileTriggerRef.current;
        if (target && isVisible(target)) target.focus({ preventScroll: true });
      });
    }

    document.addEventListener("focusout", onFocusOut, true);
    document.addEventListener("focusin", clearPendingFocus);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("blur", clearPendingFocus);
    desktop.addEventListener("change", onBreakpointChange);
    return () => {
      document.removeEventListener("focusout", onFocusOut, true);
      document.removeEventListener("focusin", clearPendingFocus);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("blur", clearPendingFocus);
      desktop.removeEventListener("change", onBreakpointChange);
      window.cancelAnimationFrame(focusFrame);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    const inertTargets = Array.from(document.querySelectorAll<HTMLElement>("[data-nav-inert]"));
    const previousAria = inertTargets.map((target) => target.getAttribute("aria-hidden"));
    const previousInert = inertTargets.map((target) => target.hasAttribute("inert"));
    document.body.style.overflow = "hidden";
    inertTargets.forEach((target) => {
      target.setAttribute("inert", "");
      target.setAttribute("aria-hidden", "true");
    });

    const frame = window.requestAnimationFrame(() => {
      if (!mobileDialogRef.current?.contains(document.activeElement)) {
        mobileCloseRef.current?.focus();
      }
    });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu();
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = Array.from(
        mobileDialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], select, summary, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((target) => target.getClientRects().length > 0 && !target.closest("[inert]") && getComputedStyle(target).visibility !== "hidden");
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      inertTargets.forEach((target, index) => {
        if (!previousInert[index]) target.removeAttribute("inert");
        const ariaValue = previousAria[index];
        if (ariaValue === null) target.removeAttribute("aria-hidden");
        else target.setAttribute("aria-hidden", ariaValue);
      });
      if (mobileCloseReasonRef.current === "dismiss") {
        mobileTriggerRef.current?.focus({ preventScroll: true });
      }
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!openMenu) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node) || navigationRef.current?.contains(target)) return;
      closeDesktopMenu();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const groupId = openMenu;
      if (!groupId) return;
      closeDesktopMenu();
      window.requestAnimationFrame(() => groupButtonRefs.current[groupId]?.focus());
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  function openAndFocus(groupId: string) {
    openDesktopMenu(groupId, "click");
    window.requestAnimationFrame(() => {
      if (document.activeElement !== groupButtonRefs.current[groupId]) return;
      document.querySelector<HTMLElement>(`[data-mega-nav-group="${groupId}"] [data-menu-link]`)?.focus();
    });
  }

  return (
    <div ref={navigationRef} className={styles.navigation}>
      <nav className={styles.desktopNav} aria-label={copy.ariaLabel}>
        {groups.map((group) => {
          const expanded = openMenu === group.id;
          const groupCurrent = isNavigationGroupCurrent(group.id, pathname);
          return (
            <div
              key={group.id}
              className={styles.navGroup}
              data-mega-nav-group={group.id}
              onPointerEnter={(event) => handleDesktopMenuEnter(event, group.id)}
              onPointerLeave={scheduleDesktopMenuClose}
              onFocus={cancelScheduledClose}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) closeDesktopMenu();
              }}
            >
              <button
                ref={(element) => {
                  groupButtonRefs.current[group.id] = element;
                }}
                type="button"
                className={styles.navGroupButton}
                aria-expanded={expanded}
                aria-current={groupCurrent ? "page" : undefined}
                aria-haspopup="true"
                aria-controls={`mega-menu-${group.id}`}
                onClick={() => {
                  if (expanded && openMenuSourceRef.current === "click") closeDesktopMenu();
                  else openDesktopMenu(group.id, "click");
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    openAndFocus(group.id);
                  }
                }}
              >
                {group.label}
                <ChevronDown aria-hidden="true" />
              </button>

              {expanded ? (
                <div id={`mega-menu-${group.id}`} className={styles.megaMenu}>
                  <div className={styles.megaMenuIntro}>
                    <span>{group.eyebrow}</span>
                    <p>{group.description}</p>
                    <MenuLink item={group.featured} currentPath={pathname} featured onNavigate={closeDesktopMenu} />
                  </div>
                  <div className={styles.megaMenuGrid}>
                    {group.items.map((item) => (
                      <MenuLink key={`${group.id}-${item.href}`} item={item} currentPath={pathname} onNavigate={closeDesktopMenu} />
                    ))}
                    {group.id === "solutions" && industries && (
                      <section className={styles.industryLinks} aria-label={industries.label}>
                        <a href={SUN_DEMO_GALLERY_HREF} data-demo-entry="gallery" onClick={handleDemoNavigation}>{copy.passport} <ArrowRight aria-hidden="true" /></a>
                        {industries.items.map((item) => <Link key={item.href} href={item.href} prefetch={false} onClick={closeDesktopMenu}>{item.label}</Link>)}
                      </section>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>

      <nav className={styles.compactNav} aria-label={copy.ariaLabel}>
        <a href={SUN_DEMO_GALLERY_HREF} className={styles.navDirectLink} onClick={handleDemoNavigation} data-demo-entry="gallery">
          {copy.passport}
        </a>
        <Link
          href="/about"
          prefetch={false}
          className={styles.navDirectLink}
          aria-current={pathname === "/about" ? "page" : undefined}
          onClick={closeDesktopMenu}
        >
          {copy.about}
        </Link>
      </nav>

      <div className={styles.headerUtilities}>
        <div className={styles.desktopUtility}><LocaleSwitcher appearanceClass={styles.locale} value={locale} options={[...locales]} /></div>
        <div className={styles.desktopUtility}><ThemeToggle appearanceClass={styles.theme} initialTheme={initialTheme} locale={locale} /></div>
        <Link href="/me" prefetch={false} className={styles.accountLink} data-consumer-entry="header" onClick={closeDesktopMenu}>
          {copy.account}
        </Link>
        <a href={loginHref} className={styles.loginLink}>{copy.login}</a>
        <Link href="/demo-lab" prefetch={false} className={styles.headerCta}>{copy.demo}</Link>
        <button
          ref={mobileTriggerRef}
          type="button"
          className={styles.mobileMenuButton}
          aria-label={copy.menu}
          aria-expanded={mobileOpen}
          onClick={() => {
            mobileCloseReasonRef.current = "dismiss";
            setMobileOpen(true);
          }}
        >
          <Menu aria-hidden="true" />
        </button>
      </div>

      {mobileOpen ? (
        <div className={styles.mobileOverlay}>
          <button type="button" tabIndex={-1} aria-hidden="true" className={styles.mobileScrim} onClick={() => closeMobileMenu()} />
          <div ref={mobileDialogRef} className={styles.mobileDialog} role="dialog" aria-modal="true" aria-label={copy.menu}>
            <div className={styles.mobileDialogHead}>
              <MarketingHeaderBrand locale={locale} onNavigate={() => closeMobileMenu("navigate")} />
              <button ref={mobileCloseRef} type="button" aria-label={copy.close} onClick={() => closeMobileMenu()}><X aria-hidden="true" /></button>
            </div>

            <div className={styles.mobileActions}>
              <a href={loginHref}>{copy.login}</a>
              <Link href="/demo-lab" prefetch={false} onClick={() => closeMobileMenu("navigate")}>{copy.demo}</Link>
            </div>

            <div className={styles.mobileGroups}>
              <Link href="/me" prefetch={false} className={`${styles.mobileAboutLink} ${styles.mobileAccountLink}`} data-consumer-entry="menu" onClick={() => closeMobileMenu("navigate")}>
                <span>{copy.account}</span>
                <ArrowRight aria-hidden="true" />
              </Link>
              <a href={SUN_DEMO_GALLERY_HREF} className={styles.mobileAboutLink} onClick={handleDemoNavigation} data-demo-entry="gallery">
                <span>{copy.passport}</span>
                <ArrowRight aria-hidden="true" />
              </a>
              <Link
                href="/about"
                prefetch={false}
                className={styles.mobileAboutLink}
                aria-current={pathname === "/about" ? "page" : undefined}
                onClick={() => closeMobileMenu("navigate")}
              >
                <span>{copy.about}</span>
                <ArrowRight aria-hidden="true" />
              </Link>
              {groups.map((group, index) => (
                <details key={group.id} open={index === 0} className={styles.mobileGroup}>
                  <summary>
                    <span><strong>{group.label}</strong><small>{group.eyebrow}</small></span>
                    <ChevronDown aria-hidden="true" />
                  </summary>
                  <div className={styles.mobileGroupItems}>
                    {group.items.filter((item) => item.href !== "/about").map((item) => (
                      <MenuLink key={`${group.id}-mobile-${item.href}`} item={item} currentPath={pathname} onNavigate={() => closeMobileMenu("navigate")} />
                    ))}
                    {group.id === "solutions" && industries && (
                      <section className={styles.industryLinks} aria-label={industries.label}>
                        <strong>{industries.label}</strong>
                        {industries.items.map((item) => <Link key={item.href} href={item.href} prefetch={false} onClick={() => closeMobileMenu("navigate")}>{item.label}</Link>)}
                      </section>
                    )}
                    <MenuLink item={group.featured} currentPath={pathname} featured onNavigate={() => closeMobileMenu("navigate")} />
                  </div>
                </details>
              ))}
            </div>

            <div className={styles.mobileUtilities}>
              <LocaleSwitcher appearanceClass={styles.locale} value={locale} options={[...locales]} />
              <ThemeToggle appearanceClass={styles.theme} initialTheme={initialTheme} locale={locale} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
