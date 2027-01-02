"use client";

import { BrandDot, BrandLockup, ThemeToggle as SharedThemeToggle } from "@product/ui";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState, useRef, useEffect } from "react";
import { dashboardContent } from "../lib/dashboard-content";
import type { UserRole } from "../lib/dashboard-content";
import {
  DASHBOARD_DESTINATIONS,
  dashboardCanOpenDestination,
  type DashboardDestinationKey,
} from "../lib/dashboard-destination-policy";
import { AudienceModeProvider, useAudienceMode } from "./audience-mode";
import { canReadGlobalNotifications } from "../lib/admin-notification-access";
import { AdminNotificationBell } from "./admin-notification-bell";
import { PendingWorkDrawer, PendingWorkTrigger } from "./pending-work";
import type { PendingAccess, PendingKey } from "../lib/pending-work";
import { dashboardPermissionMatches } from "../lib/permission-policy";
import { DashboardRealtimeProvider } from "./dashboard-realtime-provider";
import { TenantAccountMenu } from "./tenant-account-menu";
import { SecureDashboardLogoutButton } from "./secure-dashboard-logout-button";
import headerStyles from "./dashboard-shell-header.module.css";
import { dashboardTaskCopy, groupTaskNavigation, pickFrequentDestinations, readNavUsage, recordNavUsage, taskDestinationLabel } from "../lib/dashboard-task-navigation";
import { CommandCenter, PageIndex, PointerGlow } from "./command-center";
import { useMobileNavigation } from "./use-mobile-navigation";
import { ReleaseNotesLink } from "./release-notes-link";
import { SupplierOperatorShell } from "./supplier-operator-shell";
import {
  Compass,
  LayoutDashboard,
  Layers,
  Cpu,
  Activity,
  Coins,
  BarChart3,
  LifeBuoy,
  KeyRound,
  Network,
  Users,
  CreditCard,
  Award,
  UserSquare2,
  Gift,
  PartyPopper,
  Bot,
  ShoppingBag,
  Flame,
  Package,
  FileCheck2,
  ShieldCheck,
  ShieldAlert,
  Zap,
  Presentation,
  BookOpen,
  Building2,
  Terminal,
  FlaskConical,
  Menu,
  X,
} from "lucide-react";

type DashboardText = typeof dashboardContent["es-AR"];

function readableTenantSlug(slug?: string | null) {
  const normalized = String(slug || "").trim().toLowerCase();
  if (normalized === "demobodega" || normalized === "bodegabalmec" || normalized === "bodega-balmec") return "Bodega Balmec";
  if (!normalized) return "";
  return normalized.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function sessionWorkspaceLabel({
  label,
  role,
  tenantSlug,
}: {
  label: string;
  role: UserRole;
  tenantSlug?: string | null;
}) {
  const fromSession = String(label || "")
    .replace(/^\s*demo\s*[·:—-]?\s*/i, "")
    .replace(/^\s*(?:admin(?:istrador)?\s+tenant|tenant\s+admin)\s*[·:—-]?\s*/i, "")
    .trim();
  const genericLabel = /^(?:admin|bodega admin|tenant|tenant session|session)$/i.test(fromSession);
  const tenantName = readableTenantSlug(tenantSlug);
  const baseLabel = role !== "super-admin" && tenantName && (!fromSession || genericLabel)
    ? tenantName
    : fromSession || tenantName || "Workspace global";
  return baseLabel;
}

export function ThemeToggle() {
  return <SharedThemeToggle />;
}

const ROUTE_TITLES_ES: ReadonlyArray<readonly [string, string]> = [
  ["/billing", "Planes"],
  ["/subscriptions", "Suscripciones"],
  ["/supplier-orders", "Pedidos de etiquetas"],
  ["/mfa", "Seguridad de la cuenta"],
  ["/users", "Equipo y permisos"],
  ["/api-keys", "Integraciones"],
  ["/settings", "Configuración"],
  ["/tags/", "Pasaporte del tag"],
  ["/batches/", "Detalle del lote"],
  ["/experiences", "Experiencias y eventos"],
  ["/leads-tickets", "Oportunidades y soporte"],
  ["/loyalty", "Fidelización"],
  ["/campaigns", "Campañas"],
  ["/consumer-network", "Red de consumidores"],
  ["/risk-analytics", "Riesgos e incidentes"],
  ["/analytics", "Analítica"],
  ["/tasks", "Tareas"],
  ["/service-levels", "Niveles de servicio"],
  ["/resellers", "Canales de venta"],
];

const LOCALE_LABELS: Readonly<Record<string, string>> = { "es-AR": "Español", "pt-BR": "Português", en: "English" };

export function LocaleSwitcher({ value, options }: { value: string; options: readonly string[] }) {
  return (
    <select suppressHydrationWarning
      value={value}
      onChange={(e) => { document.cookie = `locale=${e.target.value}; path=/; max-age=31536000`; window.location.reload(); }}
      aria-label="Idioma del dashboard"
      title="Cambiar idioma"
      className="locale-switcher min-h-11 rounded-lg border border-white/10 bg-transparent px-2 py-2 text-xs text-inherit outline-none"
    >
      {options.map((opt) => <option key={opt} value={opt}>{LOCALE_LABELS[opt] ?? opt}</option>)}
    </select>
  );
}

export function Badge({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "amber" | "green" | "cyan" }) {
  const tones = {
    default: "border-white/10 bg-white/5 text-slate-300",
    amber: "border-amber-300/30 bg-amber-500/10 text-amber-200",
    green: "border-emerald-300/30 bg-emerald-500/10 text-emerald-200",
    cyan: "border-cyan-300/30 bg-cyan-500/10 text-cyan-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${tones[tone]}`}>
      {tone !== "default" ? <span className={`h-1.5 w-1.5 rounded-full ${tone === "green" ? "bg-emerald-400" : tone === "amber" ? "bg-amber-400" : "bg-cyan-400"} animate-pulse`} /> : null}
      {children}
    </span>
  );
}

export function DashboardShellInner({
  children,
  title,
  subtitle,
  nav,
  roles,
  shell,
  locale,
  locales,
  currentRole,
  currentEmail,
  currentLabel,
  currentPermissions = [],
  currentDeniedPermissions = [],
  currentTenantSlug,
  currentMfaVerified,
  currentSetupCompleted,
  currentIsDemo = false,
  clerkEnabled,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  nav: DashboardText["nav"];
  roles: DashboardText["roles"];
  shell: DashboardText["shell"];
  locale: string;
  locales: readonly string[];
  currentRole: UserRole;
  currentEmail: string;
  currentLabel: string;
  currentPermissions?: string[];
  currentDeniedPermissions?: string[];
  currentTenantSlug?: string | null;
  currentMfaVerified?: boolean | null;
  currentSetupCompleted?: boolean | null;
  currentIsDemo?: boolean;
  clerkEnabled?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const { mode, setMode } = useAudienceMode();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const taskCopy = dashboardTaskCopy(locale);
  const navigationRef = useRef<HTMLElement>(null);
  const navigationTriggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const mainRegionRef = useRef<HTMLDivElement>(null);
  const getMainRegion = useCallback(() => mainRegionRef.current, []);
  // Un solo "contenido principal" por pantalla: muchas páginas ya traen su propio <main>;
  // sólo cuando falta, este contenedor asume ese rol para lectores de pantalla.
  useEffect(() => {
    const region = mainRegionRef.current;
    if (!region) return;
    const sync = () => {
      if (region.querySelector("main, [role='main']")) region.removeAttribute("role");
      else region.setAttribute("role", "main");
    };
    sync();
    // El contenido llega por partes (carga diferida); se vuelve a comprobar sin observar cada cambio del DOM.
    const timers = [400, 1500, 4000].map((delay) => window.setTimeout(sync, delay));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [pathname]);
  useMobileNavigation(isMobileSidebarOpen, setIsMobileSidebarOpen, navigationRef, navigationTriggerRef, contentRef);
  const sessionLabel = sessionWorkspaceLabel({
    label: currentLabel,
    role: currentRole,
    tenantSlug: currentTenantSlug,
  });
  const sidebarSessionLabel = currentIsDemo ? `Demo · ${sessionLabel}` : sessionLabel;
  const sessionScopeLabel = currentIsDemo
    ? "Entorno demo"
    : currentTenantSlug
      ? (locale === "en" ? "Company session active" : locale === "pt-BR" ? "Sessão da empresa ativa" : "Sesión de empresa activa")
      : "Sesión global activa";

  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/⌘ + K lo atiende CommandCenter, el buscador central.
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const destinationAccess = {
    role: currentRole,
    permissions: currentPermissions,
    deniedPermissions: currentDeniedPermissions,
    isDemo: currentIsDemo,
  };
  const canOpenDestination = (destination: DashboardDestinationKey) => (
    dashboardCanOpenDestination(destination, destinationAccess)
  );
  const isTenantAdministrator = currentRole === "tenant-owner" || currentRole === "tenant-admin";
  const isResellerRole = currentRole === "reseller-admin" || currentRole === "reseller";
  const canReadSensitiveEvents = canOpenDestination("events");
  const canAccessDemoLab = canOpenDestination("demoLab");
  type DestinationLink = { destination: DashboardDestinationKey; href: string; label: string };
  const itemCandidates: DestinationLink[] = [
    { destination: "map", href: DASHBOARD_DESTINATIONS.map.href, label: "Mapa profesional" },
    { destination: "overview", href: DASHBOARD_DESTINATIONS.overview.href, label: nav.overview },
    { destination: "batches", href: DASHBOARD_DESTINATIONS.batches.href, label: nav.batches },
    { destination: "editorialQueue", href: DASHBOARD_DESTINATIONS.editorialQueue.href, label: "Bandeja editorial" },
    { destination: "supplierBatches", href: DASHBOARD_DESTINATIONS.supplierBatches.href, label: nav.supplierBatches },
    { destination: "recallTasks", href: DASHBOARD_DESTINATIONS.recallTasks.href, label: "Mis tareas de retiro" },
    { destination: "logistics", href: DASHBOARD_DESTINATIONS.logistics.href, label: nav.logistics },
    { destination: "demoLab", href: DASHBOARD_DESTINATIONS.demoLab.href, label: "Demo Lab" },
    { destination: "proof", href: DASHBOARD_DESTINATIONS.proof.href, label: nav.proof },
    { destination: "tags", href: DASHBOARD_DESTINATIONS.tags.href, label: nav.tags },
    { destination: "events", href: DASHBOARD_DESTINATIONS.events.href, label: nav.events },
    { destination: "tokenization", href: DASHBOARD_DESTINATIONS.tokenization.href, label: "Tokenization" },
    { destination: "analytics", href: DASHBOARD_DESTINATIONS.analytics.href, label: nav.analytics },
    { destination: "serviceLevels", href: DASHBOARD_DESTINATIONS.serviceLevels.href, label: "SLO & Runbooks" },
    { destination: "riskAnalytics", href: DASHBOARD_DESTINATIONS.riskAnalytics.href, label: "Risk Analytics" },
    { destination: "leadsTickets", href: DASHBOARD_DESTINATIONS.leadsTickets.href, label: nav.leadsTickets },
  ];
  const items = itemCandidates.filter((item) => canOpenDestination(item.destination));

  if (canOpenDestination("tenants")) {
    items.unshift({ destination: "tenants", href: DASHBOARD_DESTINATIONS.tenants.href, label: nav.tenants });
    items.push({ destination: "resellers", href: DASHBOARD_DESTINATIONS.resellers.href, label: nav.resellers });
    items.push({ destination: "subscriptions", href: DASHBOARD_DESTINATIONS.subscriptions.href, label: nav.subscriptions });
  }
  if (canOpenDestination("apiKeys")) {
    items.push({ destination: "apiKeys", href: DASHBOARD_DESTINATIONS.apiKeys.href, label: nav.apiKeys });
  }

  const isActiveRoute = (href: string) => pathname === href || (href !== "/analytics" && pathname.startsWith(`${href}/`));
  const normalizedQuery = query.trim().toLowerCase();

  const role = currentRole;
  const forbidden = (pathname === "/tenants" && currentRole !== "super-admin") || (pathname.startsWith("/superadmin") && currentRole !== "super-admin");
  // Sólo lo que esta cuenta puede atender. En la demostración no hay nada que responder.
  const pendingOthers = ([["orders", "orderRequests"], ["tickets", "leadsTickets"], ["leads", "leadsTickets"], ["reviews", "experiences"], ["certificates", "tokenization"]] as const)
    .filter(([, destination]) => canOpenDestination(destination)).map(([key]): PendingKey => key);
  const pendingAccess: PendingAccess | null = currentIsDemo || forbidden || (!pendingOthers.length && !canOpenDestination("riskAnalytics")) ? null : {
    key: JSON.stringify([currentEmail, currentRole, currentTenantSlug, currentPermissions, currentDeniedPermissions]),
    cases: canOpenDestination("riskAnalytics"),
    incidents: dashboardPermissionMatches(currentPermissions, "incidents:read", currentDeniedPermissions),
    others: pendingOthers,
  };
  const canShowSandboxTools = currentIsDemo && !isTenantAdministrator && canOpenDestination("demoEncoder");

  const TENANT_ROLE_LABEL_ES: Record<string, string> = { "tenant-owner": "Dueño de la empresa", "tenant-admin": "Administrador de la empresa" };
  const workspaceRoleLabel = (locale.startsWith("es") && TENANT_ROLE_LABEL_ES[role]) || roles[role] || "Tenant Admin";
  const quick = { faq: "FAQ", stack: "Tech Stack", glossary: "Glossary", docs: "Docs" };
  const audienceCopy = isTenantAdministrator
    ? { tone: "cyan" as const, label: locale === "en" ? "Company workspace" : locale === "pt-BR" ? "Painel da empresa" : "Panel de empresa" }
    : isResellerRole
      ? { tone: "default" as const, label: "Reseller Workspace" }
    : mode === "buyer"
      ? { tone: "default" as const, label: "Enterprise Buyer Preview" }
      : mode === "ceo"
        ? { tone: "cyan" as const, label: "CEO Mode" }
        : { tone: "amber" as const, label: "Operator Console" };

  const mobileQuickLinks = [
    { destination: "overview" as const, href: DASHBOARD_DESTINATIONS.overview.href, label: "Control", icon: LayoutDashboard },
    { destination: "events" as const, href: DASHBOARD_DESTINATIONS.events.href, label: nav.events, icon: Activity },
    { destination: "loyaltyOverview" as const, href: DASHBOARD_DESTINATIONS.loyaltyOverview.href, label: "Clientes", icon: Award },
    { destination: "analytics" as const, href: DASHBOARD_DESTINATIONS.analytics.href, label: nav.analytics, icon: BarChart3 },
    { destination: "demoLab" as const, href: DASHBOARD_DESTINATIONS.demoLab.href, label: "Demo", icon: FlaskConical },
    { destination: "batches" as const, href: DASHBOARD_DESTINATIONS.batches.href, label: nav.batches, icon: Layers },
    { destination: "tokenization" as const, href: DASHBOARD_DESTINATIONS.tokenization.href, label: "Chain", icon: Coins },
  ].filter((item) => item.destination === "overview" || canOpenDestination(item.destination)).slice(0, 4);

  const searchableLinkCandidates: DestinationLink[] = [
    { destination: "onboarding", href: DASHBOARD_DESTINATIONS.onboarding.href, label: "Onboarding Setup" },
    { destination: "demoLab", href: DASHBOARD_DESTINATIONS.demoLab.href, label: "Demo Mission Control" },
    ...items,
    { destination: "editorialQueue", href: DASHBOARD_DESTINATIONS.editorialQueue.href, label: "Bandeja editorial" },
    { destination: "supplierBatches", href: DASHBOARD_DESTINATIONS.supplierBatches.href, label: nav.supplierBatches },
    { destination: "recallTasks", href: DASHBOARD_DESTINATIONS.recallTasks.href, label: "Mis tareas de retiro" },
    { destination: "logistics", href: DASHBOARD_DESTINATIONS.logistics.href, label: nav.logistics },
    { destination: "proof", href: DASHBOARD_DESTINATIONS.proof.href, label: nav.proof },
    { destination: "tokenization", href: DASHBOARD_DESTINATIONS.tokenization.href, label: "Tokenization Queue" },
    { destination: "serviceLevels", href: DASHBOARD_DESTINATIONS.serviceLevels.href, label: "SLO & Runbooks" },
    { destination: "superadminNetwork", href: DASHBOARD_DESTINATIONS.superadminNetwork.href, label: "Red de clientes" },
    { destination: "loyaltyOverview", href: DASHBOARD_DESTINATIONS.loyaltyOverview.href, label: "Actividad post-tap" },
    { destination: "consumerOverview", href: DASHBOARD_DESTINATIONS.consumerOverview.href, label: "Actores y consentimiento" },
    { destination: "rewards", href: DASHBOARD_DESTINATIONS.rewards.href, label: "Catálogo Beneficios" },
    { destination: "experiences", href: DASHBOARD_DESTINATIONS.experiences.href, label: "Experiencias & Eventos" },
    { destination: "campaigns", href: DASHBOARD_DESTINATIONS.campaigns.href, label: "Campañas por señal" },
    { destination: "investorSnapshot", href: DASHBOARD_DESTINATIONS.investorSnapshot.href, label: "Investor Presentation" },
    { destination: "salesPlaybook", href: DASHBOARD_DESTINATIONS.salesPlaybook.href, label: "Sales Playbook & FAQs" },
    { destination: "marketplace", href: DASHBOARD_DESTINATIONS.marketplace.href, label: "Marketplace" },
    { destination: "offers", href: DASHBOARD_DESTINATIONS.offers.href, label: "Ofertas & Drops" },
    { destination: "orderRequests", href: DASHBOARD_DESTINATIONS.orderRequests.href, label: "Order Requests" },
    { destination: "users", href: DASHBOARD_DESTINATIONS.users.href, label: "IAM Users" },
    { destination: "mfa", href: DASHBOARD_DESTINATIONS.mfa.href, label: "Account Security" },
    { destination: "sdkVision", href: DASHBOARD_DESTINATIONS.sdkVision.href, label: nav.sdkVision },
  ];
  const searchableLinks = Array.from(
    new Map(
      searchableLinkCandidates
        .filter((entry) => canOpenDestination(entry.destination))
        .map((entry) => [entry.href, entry] as const),
    ).values(),
  );

  const filteredLinks = normalizedQuery
    ? searchableLinks.filter((entry) => taskDestinationLabel(entry, locale).toLowerCase().includes(normalizedQuery) || entry.label.toLowerCase().includes(normalizedQuery) || entry.href.toLowerCase().includes(normalizedQuery))
    : [];

  const contextualHeader = pathname === "/passports/review" ? {title: "Bandeja editorial", subtitle: "Contenido guardado, revisión y publicación"} : pathname === "/prizes/redeem" ? { title: locale === "en" ? "Counter redemption" : locale === "pt-BR" ? "Resgate no balcão" : "Canje en mostrador", subtitle: locale === "en" ? "Prize coupons and reward vouchers" : locale === "pt-BR" ? "Cupons de prêmio e vouchers" : "Cupones de premio y vouchers de beneficios" } : pathname === "/analytics/monthly" ? { title: locale === "en" ? "Monthly report" : locale === "pt-BR" ? "Relatório mensal" : "Informe mensual", subtitle: locale === "en" ? "Customer activity by month" : locale === "pt-BR" ? "Atividade dos clientes por mês" : "Actividad de tus clientes, mes a mes" } : /^\/batches\/[^/]+\/passport$/.test(pathname)
    ? { title: "Passport Studio", subtitle: locale === "en" ? "Editorial versions and review" : locale === "pt-BR" ? "Versões e revisão editorial" : "Versiones y revisión editorial" }
    : /^\/batches\/[^/]+\/traceability$/.test(pathname)
    ? { title: locale === "en" ? "Batch journey" : locale === "pt-BR" ? "Percurso do lote" : "Recorrido del lote", subtitle: "Referencias y custodia registradas" }
    : /^\/batches\/[^/]+\/intake$/.test(pathname)
    ? { title: locale === "en" ? "Record movements" : locale === "pt-BR" ? "Registrar movimentos" : "Registrar movimientos", subtitle: "Preparación y registro de declaraciones EPCIS" }
    : pathname.startsWith("/tasks/recalls")
    ? { title: locale === "en" ? "My recall tasks" : locale === "pt-BR" ? "Minhas tarefas de retirada" : "Mis tareas de retiro", subtitle: locale === "en" ? "Assigned responses and evidence" : locale === "pt-BR" ? "Respostas atribuídas e evidência" : "Respuestas asignadas y evidencia" }
    : pathname.startsWith("/demo-lab")
    ? { title: "Demo Mission Control", subtitle: "Tenant demo operations" }
    : pathname.startsWith("/proof")
      ? { title: "Evidencia y titularidad", subtitle: "Operaciones de confianza" }
      : pathname.startsWith("/tokenization")
        ? { title: locale === "en" ? "Digital certificates" : locale === "pt-BR" ? "Certificados digitais" : "Certificados digitales", subtitle: locale === "en" ? "Polygon and digital twins" : locale === "pt-BR" ? "Polygon e gêmeos digitais" : "Polygon y gemelos digitales" }
        : pathname.startsWith("/logistics")
          ? { title: locale === "en" ? "Shipments and seals" : locale === "pt-BR" ? "Envios e lacres" : "Envíos y precintos", subtitle: locale === "en" ? "Shipments and declared evidence" : locale === "pt-BR" ? "Envios e evidência declarada" : "Envíos y evidencia declarada" }
          : currentRole !== "super-admin"
            ? {
                title: pathname === "/" ? (locale === "en" ? "Control center" : locale === "pt-BR" ? "Centro de controle" : "Centro de control") : (searchableLinks.find((entry) => isActiveRoute(entry.href)) ? taskDestinationLabel(searchableLinks.find((entry) => isActiveRoute(entry.href))!, locale) : (locale === "en" ? title : ROUTE_TITLES_ES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? title)),
                subtitle: sessionLabel.replace(/^\s*demo\s*[·:—-]?\s*/i, "") || subtitle,
              }
            : { title, subtitle };

  type SidebarDestinationItem = {
    destination: DashboardDestinationKey;
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  };
  const coreOpsItemCandidates: SidebarDestinationItem[] = [
    { destination: "recallTasks", href: DASHBOARD_DESTINATIONS.recallTasks.href, label: "Mis tareas de retiro", icon: FileCheck2 },
    { destination: "map", href: DASHBOARD_DESTINATIONS.map.href, label: "Mapa profesional", icon: Compass },
    { destination: "onboarding", href: DASHBOARD_DESTINATIONS.onboarding.href, label: "Onboarding Setup", icon: Compass },
    { destination: "logistics", href: DASHBOARD_DESTINATIONS.logistics.href, label: nav.logistics, icon: Package, badge: "NUEVO" },
    { destination: "demoLab", href: DASHBOARD_DESTINATIONS.demoLab.href, label: "Demo Mission Control", icon: FlaskConical },
    { destination: "proof", href: DASHBOARD_DESTINATIONS.proof.href, label: nav.proof, icon: ShieldCheck },
    { destination: "batches", href: DASHBOARD_DESTINATIONS.batches.href, label: nav.batches, icon: Layers },
    { destination: "editorialQueue", href: DASHBOARD_DESTINATIONS.editorialQueue.href, label: "Bandeja editorial", icon: FileCheck2 },
    { destination: "supplierBatches", href: DASHBOARD_DESTINATIONS.supplierBatches.href, label: nav.supplierBatches, icon: FileCheck2 },
    { destination: "tags", href: DASHBOARD_DESTINATIONS.tags.href, label: nav.tags, icon: Cpu },
    { destination: "events", href: DASHBOARD_DESTINATIONS.events.href, label: nav.events, icon: Activity },
    { destination: "tokenization", href: DASHBOARD_DESTINATIONS.tokenization.href, label: "Tokenization", icon: Coins },
    { destination: "analytics", href: DASHBOARD_DESTINATIONS.analytics.href, label: nav.analytics, icon: BarChart3 },
    { destination: "serviceLevels", href: DASHBOARD_DESTINATIONS.serviceLevels.href, label: "SLO & Runbooks", icon: Activity },
    { destination: "riskAnalytics", href: DASHBOARD_DESTINATIONS.riskAnalytics.href, label: "Risk Analytics", icon: ShieldAlert },
    { destination: "leadsTickets", href: DASHBOARD_DESTINATIONS.leadsTickets.href, label: nav.leadsTickets, icon: LifeBuoy },
    { destination: "sdkVision", href: DASHBOARD_DESTINATIONS.sdkVision.href, label: nav.sdkVision, icon: Terminal },
  ];
  const coreOpsItems = coreOpsItemCandidates.filter((item) => canOpenDestination(item.destination));

  if (canOpenDestination("tenants")) {
    coreOpsItems.unshift({ destination: "tenants", href: DASHBOARD_DESTINATIONS.tenants.href, label: nav.tenants, icon: Compass });
  }
  if (canOpenDestination("apiKeys")) {
    coreOpsItems.push({ destination: "apiKeys", href: DASHBOARD_DESTINATIONS.apiKeys.href, label: nav.apiKeys, icon: KeyRound });
  }

  const globalNetworkItemCandidates: SidebarDestinationItem[] = [
    { destination: "superadminNetwork", href: DASHBOARD_DESTINATIONS.superadminNetwork.href, label: "Red de clientes", icon: Network },
    { destination: "resellers", href: DASHBOARD_DESTINATIONS.resellers.href, label: nav.resellers, icon: Users },
    { destination: "subscriptions", href: DASHBOARD_DESTINATIONS.subscriptions.href, label: nav.subscriptions, icon: CreditCard },
  ];
  const globalNetworkItems = globalNetworkItemCandidates.filter((item) => canOpenDestination(item.destination));

  const loyaltyNetworkItemCandidates: SidebarDestinationItem[] = [
    { destination: "loyaltyOverview", href: DASHBOARD_DESTINATIONS.loyaltyOverview.href, label: "Actividad post-tap", icon: Award },
    { destination: "consumerOverview", href: DASHBOARD_DESTINATIONS.consumerOverview.href, label: "Actores y consentimiento", icon: UserSquare2 },
    { destination: "rewards", href: DASHBOARD_DESTINATIONS.rewards.href, label: "Catálogo Beneficios", icon: Gift },
    { destination: "experiences", href: DASHBOARD_DESTINATIONS.experiences.href, label: "Experiencias & Eventos", icon: PartyPopper },
    { destination: "campaigns", href: DASHBOARD_DESTINATIONS.campaigns.href, label: "Campañas por señal", icon: Bot },
    { destination: "investorSnapshot", href: DASHBOARD_DESTINATIONS.investorSnapshot.href, label: "Investor Presentation", icon: Presentation, badge: "PDF" },
    { destination: "salesPlaybook", href: DASHBOARD_DESTINATIONS.salesPlaybook.href, label: "Sales Playbook & FAQs", icon: BookOpen, badge: "PDF" },
    { destination: "marketplace", href: DASHBOARD_DESTINATIONS.marketplace.href, label: "Marketplace", icon: ShoppingBag, badge: "Web3" },
    { destination: "offers", href: DASHBOARD_DESTINATIONS.offers.href, label: "Ofertas & Drops", icon: Flame },
    { destination: "orderRequests", href: DASHBOARD_DESTINATIONS.orderRequests.href, label: "Order Requests", icon: FileCheck2 },
  ];
  const loyaltyNetworkItems = loyaltyNetworkItemCandidates.filter((item) => canOpenDestination(item.destination));

  const settingsItems: SidebarDestinationItem[] = [
    { destination: "mfa", href: DASHBOARD_DESTINATIONS.mfa.href, label: "Account Security", icon: ShieldCheck },
  ];
  if (canOpenDestination("users")) {
    settingsItems.unshift({ destination: "users", href: DASHBOARD_DESTINATIONS.users.href, label: "IAM Users", icon: Users });
  }

  const taskGroups = groupTaskNavigation([
    ...coreOpsItems, ...globalNetworkItems, ...loyaltyNetworkItems,
    ...settingsItems.filter((item) => canOpenDestination(item.destination)),
  ], locale);

  const authorizedTaskItems = taskGroups.flatMap((group) => group.items);
  const [frequentItems, setFrequentItems] = useState<typeof authorizedTaskItems>([]);
  const authorizedTaskSignature = authorizedTaskItems.map((item) => item.href).join("|");
  useEffect(() => {
    let storage: Storage | null = null;
    try { storage = window.localStorage; } catch { storage = null; }
    const current = authorizedTaskItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
    if (current) recordNavUsage(storage, current.href);
    setFrequentItems(pickFrequentDestinations(authorizedTaskItems, readNavUsage(storage)));
    // authorizedTaskSignature captures the authorized set; items are rebuilt each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, authorizedTaskSignature]);

  const renderNavLink = (item: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }) => {
    const isActive = isActiveRoute(item.href);
    const IconComponent = item.icon;
    return (
      <Link
        prefetch={false}
        key={item.href}
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className="relative block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        {/* Plain CSS hover and indicator: a framer layoutId here made every render of the
            shell re-measure the whole page (projection), on every admin screen. */}
        <div
          className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 text-[13px] font-extrabold tracking-[-0.01em] transition duration-200 ease-out motion-safe:hover:translate-x-1 ${
            isActive
              ? "border-cyan-500/35 bg-cyan-500/10 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]"
              : "border-transparent text-slate-400 hover:bg-white/[0.02] hover:text-white"
          }`}
        >
          {isActive && (
            <div className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-cyan-400 motion-safe:animate-[nexid-nav-indicator_260ms_ease-out]" />
          )}
          <div className={`shrink-0 rounded-lg p-1.5 ${isActive ? "bg-cyan-500/20 text-cyan-300" : "bg-slate-900 text-slate-500 border border-white/5"}`}>
            <IconComponent className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
            <span className={isActive ? "text-white" : "text-slate-300"}>{item.label}</span>
            {item.badge && (
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.1em] ${
                isActive
                  ? "border border-cyan-300/20 bg-cyan-500/10 text-cyan-200"
                  : "border border-white/5 bg-white/5 text-slate-400"
              }`}>
                {item.badge}
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="dashboard-shell-root flex min-h-screen flex-col bg-[#020617] text-slate-200 lg:flex-row">
      <a href="#panel-contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-slate-950 focus:shadow-2xl">Saltar al contenido</a>
      {/* Backdrop for mobile sidebar drawer */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <aside ref={navigationRef} role={isMobileSidebarOpen ? "dialog" : undefined} aria-modal={isMobileSidebarOpen ? true : undefined} aria-label={taskCopy.navigation} id="dashboard-primary-navigation" className={`dashboard-sidebar border-r border-white/5 bg-slate-950/80 p-4 backdrop-blur-xl lg:w-80 lg:p-6 z-50 shadow-[4px_0_24px_rgba(0,0,0,0.4)] flex flex-col h-screen overflow-y-auto transition-transform duration-300 fixed inset-y-0 left-0 w-72 lg:sticky lg:top-0 lg:translate-x-0 ${isMobileSidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full lg:visible lg:translate-x-0"}`}>
        <div className="flex items-center justify-between mb-8 shrink-0">
          <Link prefetch={false} href="/" className="inline-flex items-center hover:opacity-80 transition-opacity">
            <BrandLockup size={40} variant="pulse" theme="dark" className="brand-surface-sidebar" />
          </Link>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-slate-900/50 text-slate-400 transition hover:border-cyan-300/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 lg:hidden"
            aria-label={taskCopy.close}
            title="Cerrar menú de navegación"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <Link
        prefetch={false}
          href={DASHBOARD_DESTINATIONS.overview.href}
          aria-current={pathname === DASHBOARD_DESTINATIONS.overview.href ? "page" : undefined}
          className={`dashboard-control-return sticky top-0 z-20 mb-4 flex min-h-14 shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-lg backdrop-blur-xl transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
            pathname === DASHBOARD_DESTINATIONS.overview.href
              ? "border-cyan-300/35 bg-cyan-400/15 text-cyan-100"
              : "border-white/10 bg-slate-950/90 text-slate-200 hover:border-cyan-300/30 hover:bg-cyan-400/10 hover:text-white"
          }`}
          title="Volver al Centro de control y CRM en vivo"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-300">
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <b className="block truncate text-[13px] font-black">Centro de control</b>
            <span className="mt-0.5 block truncate text-[11px] font-semibold text-slate-400">CRM en vivo</span>
          </span>
          <span className="ml-auto text-lg text-cyan-300" aria-hidden="true">←</span>
        </Link>

        <div className="space-y-4">
          {/* Session-derived account identity. Never infer demo or vertical branding. */}
          <div className="dashboard-role-card relative overflow-hidden rounded-2xl border border-white/5 p-4 shadow-xl backdrop-blur-md">
            <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-violet-500/5 blur-2xl" />
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/15 to-blue-500/10 text-cyan-200">
                {currentTenantSlug ? <Building2 className="h-5 w-5" aria-hidden="true" /> : <Network className="h-5 w-5" aria-hidden="true" />}
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                  {currentIsDemo ? `Demo · ${workspaceRoleLabel}` : workspaceRoleLabel}
                </span>
                <h3 className="mt-1 truncate text-sm font-black tracking-[-0.015em] text-white" title={sidebarSessionLabel}>
                  {sidebarSessionLabel}
                </h3>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-emerald-200">
                    {sessionScopeLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* En el teléfono el encabezado queda en una sola fila: idioma y tema se cambian desde acá. */}
          <div className="grid grid-cols-2 items-center gap-2 sm:hidden" role="group" aria-label="Idioma y tema" data-testid="dashboard-drawer-preferences">
            <LocaleSwitcher value={locale} options={[...locales]} />
            <SharedThemeToggle locale={locale} />
          </div>

          <div className="relative">
            <input suppressHydrationWarning
              ref={searchRef}
              aria-label={taskCopy.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && filteredLinks[0]) {
                  router.push(filteredLinks[0].href);
                  setQuery("");
                }
              }}
              placeholder={shell.search}
              className="min-h-12 w-full rounded-xl border border-white/10 bg-slate-900/50 px-4 py-2 text-sm font-medium text-white outline-none transition-all focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20"
            />
            <div className="absolute right-3 top-2.5 text-[11px] text-slate-500 font-mono border border-white/10 rounded px-1">/</div>
          </div>
          {normalizedQuery ? (
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-950/25 p-2 text-xs">
              {filteredLinks.length ? (
                <div className="space-y-1">
                  {filteredLinks.slice(0, 4).map((entry) => (
                    <button suppressHydrationWarning key={entry.href} type="button" title={`Ir a ${entry.label}`} aria-label={`Ir a ${entry.label}`} onClick={() => { router.push(entry.href); setQuery(""); }} className="block w-full rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-left text-cyan-100 hover:bg-cyan-500/15">
                      {taskDestinationLabel(entry, locale)}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="px-1 py-1 text-slate-400">Sin resultados para &quot;{query}&quot;.</p>
              )}
            </div>
          ) : null}
        </div>

        <nav className="mt-6 space-y-3" aria-label={taskCopy.navigation} data-testid="dashboard-task-navigation">
          {frequentItems.length ? (
            <section data-task-group="frequent" aria-labelledby="dashboard-frequent-heading" className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.06] shadow-[0_0_30px_rgba(47,225,195,0.08)]">
              <div className="flex min-h-11 items-center justify-between gap-3 px-3 pt-3">
                <h2 id="dashboard-frequent-heading" className="text-[11px] font-black uppercase tracking-[0.1em] text-cyan-200">{taskCopy.frequent}</h2>
                <span className="text-[11px] font-semibold text-slate-400">{taskCopy.frequentHint}</span>
              </div>
              <div className="space-y-0.5 px-1 pb-2">{frequentItems.map((item) => renderNavLink({ ...item, href: item.href }))}</div>
            </section>
          ) : null}
          {taskGroups.map((group) => (
            <details key={group.id} open={group.id === "operations" || group.items.some((item) => isActiveRoute(item.href))} data-task-group={group.id} className="rounded-xl border border-white/5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-3 py-3 text-[11px] font-black uppercase tracking-[0.1em] text-slate-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
                <span>{group.label}</span><span className="rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[11px] tabular-nums" aria-hidden="true">{group.items.length}</span>
              </summary>
              <div className="space-y-0.5 px-1 pb-2">{group.items.map(renderNavLink)}</div>
            </details>
          ))}
        </nav>
        <ReleaseNotesLink locale={locale} />

        {/* Neutral pointers until billing and realtime metrics are supplied by trusted props. */}
        {canOpenDestination("billing") ? (
          <Link
        prefetch={false}
            href={DASHBOARD_DESTINATIONS.billing.href}
            className="mt-8 block rounded-2xl border border-white/5 bg-slate-950/60 p-4 text-slate-400 transition hover:border-cyan-500/20 hover:text-cyan-200 shrink-0"
          >
            <span className="block text-[11px] font-black uppercase tracking-[0.15em]">Uso</span>
            <span className="mt-2 block text-[11px] font-medium leading-4">Uso: consultar facturación</span>
          </Link>
        ) : null}

        {canOpenDestination("analytics") ? (
          <Link
        prefetch={false}
            href={DASHBOARD_DESTINATIONS.analytics.href}
            className="mt-4 flex items-center justify-between rounded-xl border border-white/5 bg-slate-950/60 px-3 py-2 text-[11px] font-black uppercase tracking-wider text-slate-400 transition hover:border-cyan-500/20 hover:text-cyan-200 shrink-0"
          >
            <span className="flex items-center gap-2">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Tiempo real: estado en Analítica</span>
            </span>
            <span aria-hidden="true" className="text-[11px]">&rarr;</span>
          </Link>
        ) : null}

        {canShowSandboxTools ? (
          <div className="dashboard-ops-tools-card mt-4 rounded-xl border border-cyan-500/20 p-4 shadow-lg relative overflow-hidden shrink-0">
            <div className="absolute top-0 right-0 w-16 h-16 bg-cyan-500/20 blur-xl rounded-full pointer-events-none" />
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-400 mb-3 flex items-center gap-2">
               <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
               Ops Tools
            </p>
            <div className="grid gap-2">
              <Link prefetch={false} href={DASHBOARD_DESTINATIONS.demoEncoder.href} className="dashboard-ops-tool-link rounded-lg border border-cyan-500/30 px-3 py-2 text-[11px] font-semibold text-cyan-100 transition-colors text-center">URL Encoder</Link>
              <div
                aria-disabled="true"
                className="rounded-lg border border-white/10 bg-slate-950/45 px-3 py-2 text-center text-[11px] font-semibold leading-4 text-slate-400"
                data-testid="mobile-scan-signed-link-required"
                title="La vista móvil se abre únicamente desde la URL firmada de un tag o desde un escenario configurado."
              >
                Tap móvil · requiere URL firmada
              </div>
            </div>
          </div>
        ) : null}
      </aside>

      <div ref={contentRef} className="dashboard-main min-w-0 flex-1 bg-slate-950/50">
        <header data-testid="dashboard-compact-header" className={`dashboard-header ${headerStyles.header} sticky top-0 z-30 border-b border-white/5 bg-slate-950/80 backdrop-blur-xl`}>
          <div className={headerStyles.layout}>
            <div className={headerStyles.identity}>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-slate-900/50 text-slate-300 transition hover:border-cyan-300/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 lg:hidden"
                ref={navigationTriggerRef}
                aria-label={taskCopy.open}
                aria-expanded={isMobileSidebarOpen}
                aria-controls="dashboard-primary-navigation"
                title="Abrir menú de navegación"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className={headerStyles.heading}>
                <div id="dashboard-header-context" className={`${headerStyles.context} text-[11px] font-bold uppercase tracking-[0.12em] text-cyan-400`}>
                   {contextualHeader.subtitle}
                </div>
                <h1 className={`${headerStyles.title} font-extrabold tracking-[-0.025em] text-white`} title={contextualHeader.title} aria-describedby="dashboard-header-context dashboard-header-audience dashboard-header-data-status">{contextualHeader.title}</h1>
              </div>
              {forbidden ? null : <CommandCenter destinations={authorizedTaskItems} locale={locale} getRoot={getMainRegion} frequent={frequentItems.map((item) => item.href)} pending={Boolean(pendingAccess)} />}
            </div>
            <div className={headerStyles.controls} role="group" aria-label="Controles del workspace">
              {pendingAccess ? <><PendingWorkTrigger /><PendingWorkDrawer access={pendingAccess} /></> : null}
              {canOpenDestination("leadsTickets") ? (
                <AdminNotificationBell canReadSensitiveEvents={canReadSensitiveEvents}
                  canReadNotifications={canReadGlobalNotifications({role:currentRole,tenantSlug:currentTenantSlug,isDemo:currentIsDemo})}
                  scopeKey={JSON.stringify([currentEmail,currentRole,currentTenantSlug,currentIsDemo,currentPermissions,currentDeniedPermissions])} />
              ) : null}
              <span id="dashboard-header-audience" className={headerStyles.secondaryContext}>
                <Badge tone={audienceCopy.tone}>{audienceCopy.label}</Badge>
              </span>
              {!isTenantAdministrator ? (
              <span
                id="dashboard-header-data-status"
                className={headerStyles.secondaryContext}
                data-testid="dashboard-data-status-neutral"
                title="El estado de cada fuente se confirma dentro del módulo que la consulta."
              >
                <Badge>{shell.apiConnected}</Badge>
                <span className="sr-only">El estado de cada fuente se confirma dentro del módulo que la consulta.</span>
              </span>
              ) : null}
              <LocaleSwitcher value={locale} options={[...locales]} />
              <SharedThemeToggle locale={locale} />
              <TenantAccountMenu
                className="dashboard-shell-account-menu shrink-0 sm:w-auto"
                email={currentEmail}
                label={sessionLabel}
                mfaVerified={currentMfaVerified}
                mode={currentRole === "super-admin" ? "global" : "tenant"}
                permissions={currentPermissions}
                deniedPermissions={currentDeniedPermissions}
                role={currentRole}
                setupCompleted={currentSetupCompleted}
                surface="dashboard"
                tenantSlug={currentTenantSlug}
                isDemo={currentIsDemo}
                clerkEnabled={clerkEnabled}
              />
            </div>
          </div>
        </header>
        {canShowSandboxTools ? (
            <div className="mx-4 mt-4 rounded-xl border border-cyan-500/30 bg-cyan-950/30 px-4 py-3 flex flex-wrap gap-3 items-center justify-between shadow-inner backdrop-blur-sm lg:mx-8">
               <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded bg-cyan-500/20 flex items-center justify-center text-cyan-400 border border-cyan-500/30">🧪</div>
                  <div>
                     <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">Sandbox tools enabled</p>
                     <p className="text-[11px] text-cyan-200/70">Production-safe scope for simulated interactions.</p>
                  </div>
               </div>
               <div className="flex gap-2">
                  <Link prefetch={false} href={DASHBOARD_DESTINATIONS.demoLab.href} className="rounded-lg bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-colors">Mission Control</Link>
               </div>
            </div>
          ) : null}

        {currentIsDemo ? (
          <div
            data-testid="dashboard-demo-session-warning"
            className="mx-4 mt-4 flex flex-col gap-3 rounded-2xl border border-amber-300/35 bg-[linear-gradient(110deg,rgba(120,53,15,.72),rgba(69,26,3,.5),rgba(8,47,73,.5))] px-4 py-3 text-amber-50 shadow-[0_18px_50px_rgba(245,158,11,.1)] sm:flex-row sm:items-center sm:justify-between lg:mx-8"
          >
            <div className="min-w-0">
              <p className="text-sm font-black">Sandbox ilustrativo: no muestra taps físicos.</p>
              <p className="mt-1 text-xs leading-5 text-amber-100/80">
                Esta sesión usa datos simulados y aislados. Para ver los taps, métricas y mapa reales de Bodega Balmec, ingresá con la cuenta piloto autorizada.
              </p>
            </div>
            <SecureDashboardLogoutButton
              clerkEnabled={clerkEnabled}
              label="Cambiar a cuenta piloto"
              pendingLabel="Cerrando sandbox…"
              testId="dashboard-demo-exit"
              className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-200/35 bg-amber-200 px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-amber-100 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
            />
          </div>
        ) : null}

        <div id="panel-contenido" ref={mainRegionRef} tabIndex={-1} className="p-4 outline-none lg:p-8">
          {forbidden ? (
            <div className="rounded-[2rem] border border-rose-500/20 bg-rose-950/20 p-8 text-center max-w-lg mx-auto mt-10 shadow-2xl backdrop-blur-xl">
              <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 text-2xl mx-auto mb-4">🔒</div>
              <h2 className="text-lg font-bold text-white mb-2">{locale === "en" ? "Access Denied" : locale === "pt-BR" ? "Sem acesso a esta seção" : "Sin acceso a esta sección"}</h2>
              <p className="text-sm text-rose-200/70 mb-6">{locale === "en" ? "Your current role does not have access to this module." : locale === "pt-BR" ? "Seu perfil atual não tem permissão para abrir este módulo. Se precisar, peça a quem administra a empresa." : "Tu rol actual no tiene permiso para abrir este módulo. Si lo necesitás, pedíselo a quien administra la empresa."}</p>
              <div className="flex justify-center gap-3">
                <Link prefetch={false} href="/" className="rounded-xl border border-white/10 bg-slate-900 px-6 py-3 text-xs font-bold text-white transition hover:bg-slate-800 shadow-lg">{locale === "en" ? "Back to Overview" : locale === "pt-BR" ? "Voltar ao início" : "Volver al inicio"}</Link>
                {canAccessDemoLab ? <Link prefetch={false} href={DASHBOARD_DESTINATIONS.demoLab.href} className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-6 py-3 text-xs font-bold text-cyan-300 transition hover:bg-cyan-500/20">{locale === "en" ? "Open Demo Lab" : locale === "pt-BR" ? "Abrir Demo Lab" : "Abrir Demo Lab"}</Link> : null}
              </div>
            </div>
          ) : children}
        </div>

        <PointerGlow />
        <PageIndex locale={locale} getRoot={getMainRegion} pathname={pathname} />

        <nav aria-label="Navegación rápida" className="dashboard-mobile-dock fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-slate-950/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl lg:hidden">
          <div className="grid grid-cols-4 gap-2">
            {mobileQuickLinks.map((item) => {
              const isActive = isActiveRoute(item.href);
              const IconComponent = item.icon;
              return (
                <Link
        prefetch={false}
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  title={item.destination === "overview" ? "Volver al Centro de control y CRM en vivo" : `Abrir ${item.label}`}
                  className={`dashboard-mobile-dock__link flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-[11px] font-extrabold leading-none transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${isActive ? "border-cyan-300/25 bg-cyan-400/12 text-cyan-200 shadow-[0_8px_22px_rgba(34,211,238,.12)]" : "border-transparent text-slate-400 hover:border-white/10 hover:bg-white/5 hover:text-slate-200"}`}
                >
                  <IconComponent className="h-5 w-5" aria-hidden="true" />
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}


export function DashboardShell(props: Parameters<typeof DashboardShellInner>[0]) {
  if (props.currentRole === "supplier-operator") return <SupplierOperatorShell label={props.currentLabel} clerkEnabled={props.clerkEnabled}>{props.children}</SupplierOperatorShell>;
  const realtimeEnabled = dashboardCanOpenDestination("events", {
    role: props.currentRole,
    permissions: props.currentPermissions || [],
    deniedPermissions: props.currentDeniedPermissions || [],
    isDemo: Boolean(props.currentIsDemo),
  });
  return (
    <AudienceModeProvider>
      <DashboardRealtimeProvider
        enabled={realtimeEnabled}
        tenantSlug={props.currentTenantSlug}
        source={props.currentIsDemo ? "demo" : "production"}
      >
        <DashboardShellInner {...props} />
      </DashboardRealtimeProvider>
    </AudienceModeProvider>
  );
}
