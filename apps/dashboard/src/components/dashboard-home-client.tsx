"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { dashboardWorkspaceHref, dashboardWorkspaceTab, type DashboardWorkspaceTab } from "../lib/dashboard-workspace-navigation";
import { Badge, Card, StatusChip } from "@product/ui";
import { DataTable } from "./data-table";
import { ModuleGrid } from "./module-grid";
import { type OpsCommandStep, type OpsCommandTenantRow } from "./ops-command-center";
import { ExecutiveRealtimeCrm } from "./executive-realtime-crm";
import { EnterpriseOpsState } from "./enterprise-ops-state";
import type { PhysicalTapsResult } from "../lib/physical-taps-contract";
import type { OpsDestinationAccess } from "../lib/ops-destination-access";
import type { RealtimeAvailability, RealtimeDataSource, RealtimeStreamSource } from "../lib/realtime-feed";
import {
  DASHBOARD_DESTINATIONS,
  dashboardCanOpenDestination,
  type DashboardDestinationKey,
} from "../lib/dashboard-destination-policy";
import {
  LayoutDashboard,
  Cpu,
  Trophy,
  Terminal,
  Building2,
  Sparkles,
  ShieldCheck
} from "lucide-react";

// Only the CRM tab (the default) ships with the first load. The other workspace tabs
// load their code when opened: the loyalty panel alone pulled charts and an animation
// library into every admin's first visit.
const TOKENIZATION_STATUS_LABEL: Record<string, string> = {
  anchored: "Anclado", minted: "Emitido", pending: "Pendiente", requested: "Solicitado", queued: "En cola",
  submitted: "Enviado", reconciling: "Conciliando", anchoring: "Anclando", failed: "Falló", error: "Falló",
};

/** 0x84e7c1…a37929fc: the full hash stays in the tooltip and the explorer link. */
function shortHash(hash: string) {
  return hash.length > 18 ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : hash;
}

const tabLoading = () => <div className="min-h-48 animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]" aria-busy="true" />;
const OpsCommandCenter = dynamic(() => import("./ops-command-center").then((m) => m.OpsCommandCenter), { loading: tabLoading });
const AdminActionForms = dynamic(() => import("./admin-action-forms").then((m) => m.AdminActionForms), { loading: tabLoading });
const MultirubroOpsPanel = dynamic(() => import("./multirubro-ops-panel").then((m) => m.MultirubroOpsPanel), { loading: tabLoading });
const VerifiedExperiencesPanel = dynamic(() => import("./verified-experiences-panel").then((m) => m.VerifiedExperiencesPanel), { loading: tabLoading });
const CustomerGrowthCommandCenter = dynamic(() => import("./customer-growth-command-center").then((m) => m.CustomerGrowthCommandCenter), { loading: tabLoading });


type DashboardTab = DashboardWorkspaceTab;

interface DashboardHomeClientProps {
  session: any;
  tenantScope: string;
  isTenantAdmin: boolean;
  kpis: any;
  copy: any;
  labels: any;
  opsSteps: OpsCommandStep[];
  opsTenantRows: OpsCommandTenantRow[];
  opsDestinationAccess: OpsDestinationAccess;
  initialRealtimeEvents: any[];
  realtimeStreamSource: RealtimeStreamSource;
  realtimeDataSource: RealtimeDataSource;
  realtimeAvailability: RealtimeAvailability;
  realtimeAvailabilityDetail: string;
  overviewDataSource: RealtimeDataSource;
  overviewAvailability: RealtimeAvailability;
  overviewAvailabilityDetail: string;
  batchDataSource: RealtimeDataSource;
  batchAvailability: RealtimeAvailability;
  batchAvailabilityDetail: string;
  tokenizationDataSource: RealtimeDataSource;
  tokenizationAvailability: RealtimeAvailability;
  tokenizationAvailabilityDetail: string;
  activityTotal: number;
  authenticatedInteractions: number;
  riskInteractions: number;
  tokenizationByStatus: Record<string, number>;
  scopedTokenizationRows: any[];
  demoPacks: any[];
  publicMobileBase: string;
  overviewRows: any[];
  dashboardText: any;
  scopedBatchRows: any[];
  importedTags: number;
  activeTags: number;
  plannedTags: number;
  mintedTokens: number;
  physicalTapsResult: PhysicalTapsResult;
  initialCrmView: "overview" | "physical-taps";
  clerkEnabled?: boolean;
}

function displayBatchId(value: unknown) {
  const bid = String(value || "");
  return bid || "BID pendiente";
}

export default function DashboardHomeClient({
  session,
  tenantScope,
  isTenantAdmin,
  kpis,
  copy,
  labels,
  opsSteps,
  opsTenantRows,
  opsDestinationAccess,
  initialRealtimeEvents,
  realtimeStreamSource,
  realtimeDataSource,
  realtimeAvailability,
  realtimeAvailabilityDetail,
  overviewDataSource,
  overviewAvailability,
  overviewAvailabilityDetail,
  batchDataSource,
  batchAvailability,
  batchAvailabilityDetail,
  tokenizationDataSource,
  tokenizationAvailability,
  tokenizationAvailabilityDetail,
  activityTotal,
  authenticatedInteractions,
  riskInteractions,
  tokenizationByStatus,
  scopedTokenizationRows,
  demoPacks,
  publicMobileBase,
  overviewRows,
  dashboardText,
  scopedBatchRows,
  importedTags,
  activeTags,
  plannedTags,
  physicalTapsResult,
  mintedTokens,
  clerkEnabled
}: DashboardHomeClientProps) {
  const searchParams = useSearchParams();
  const activeTab = dashboardWorkspaceTab(searchParams.get("section"), isTenantAdmin);
  const currentCrmView = searchParams.get("view") === "physical-taps" ? "physical-taps" : "overview";
  const setActiveTab = (tab: DashboardTab) => {
    const href = dashboardWorkspaceHref(window.location.search, tab);
    if (href !== `${window.location.pathname}${window.location.search}`) {
      window.history.pushState(null, "", href);
    }
  };
  const overviewAvailable = overviewAvailability === "ready" || overviewAvailability === "fallback";
  const batchesAvailable = batchAvailability === "ready" || batchAvailability === "fallback";
  const tokenizationAvailable = tokenizationAvailability === "ready" || tokenizationAvailability === "fallback";
  const realtimeAvailable = realtimeAvailability === "ready" || realtimeAvailability === "fallback";
  const operationsAvailable = overviewAvailable && batchesAvailable && realtimeAvailable;
  // This optional step is derived from tokenization on the server, not from TAP evidence.
  const availableOpsSteps = tokenizationAvailable
    ? opsSteps
    : opsSteps.filter((step) => step.label !== "Ownership, NFT y experiencia");
  const hasExplicitDemoData = [overviewDataSource, batchDataSource, tokenizationDataSource, realtimeDataSource]
    .some((source) => source === "demo" || source === "seed");
  const destinationAccess = {
    role: session.role,
    permissions: session.permissions,
    deniedPermissions: session.deniedPermissions,
    isDemo: Boolean(session.isDemo),
  };
  const loyaltyModuleCandidates: Array<{
    destination: DashboardDestinationKey;
    title: string;
    description: string;
    href: string;
    status: string;
    tone: "green";
  }> = isTenantAdmin
    ? [
        { destination: "campaigns", title: "Campañas por señal", description: "Consultar campañas WhatsApp/email basadas en señales de tap, ciudad y producto; las acciones dependen de los permisos de la sesión.", href: DASHBOARD_DESTINATIONS.campaigns.href, status: "habilitado", tone: "green" },
        { destination: "rewards", title: "Beneficios y vouchers", description: "Consultar premios, canjes, códigos QR y reglas de expiración habilitados para la empresa.", href: DASHBOARD_DESTINATIONS.rewards.href, status: "habilitado", tone: "green" },
        { destination: "consumerOverview", title: "Actores y consentimiento", description: "Separar taps anónimos, productos reconocidos, actores identificados y permisos de contacto antes de activar métricas o campañas.", href: DASHBOARD_DESTINATIONS.consumerOverview.href, status: "habilitado", tone: "green" },
        { destination: "experiences", title: "Experiencias con evidencia", description: "Consultar experiencias sujetas a policy, moderación de marca y evidencia digital del evento NFC.", href: DASHBOARD_DESTINATIONS.experiences.href, status: "habilitado", tone: "green" },
      ]
    : [
        { destination: "campaigns", title: "Portfolio de campañas", description: "Comparar tenants por señales, campaña, canje, recurrencia y riesgo dentro del alcance autorizado.", href: DASHBOARD_DESTINATIONS.campaigns.href, status: "habilitado", tone: "green" },
        { destination: "rewards", title: "Beneficios y vouchers", description: "Gobernar catálogos de premios por marca, ciudad, campaña y segmento según los permisos vigentes.", href: DASHBOARD_DESTINATIONS.rewards.href, status: "habilitado", tone: "green" },
        { destination: "marketplace", title: "Marketplace opt-in", description: "Administrar experiencias habilitadas únicamente para actores identificados y con consentimiento aplicable.", href: DASHBOARD_DESTINATIONS.marketplace.href, status: "habilitado", tone: "green" },
      ];
  const loyaltyModules = loyaltyModuleCandidates
    .filter(({ destination }) => dashboardCanOpenDestination(destination, destinationAccess))
    .map(({ destination: _destination, ...module }) => module);

  const tabClass = (tab: DashboardTab) =>
    `flex min-w-[11.5rem] items-center gap-3 px-4 py-2.5 rounded-xl text-left text-sm font-semibold transition-all select-none border ${
      activeTab === tab
        ? "bg-gradient-to-r from-cyan-600/20 to-cyan-500/10 border-cyan-500 text-cyan-300 shadow-[0_4px_20px_rgba(6,182,212,0.1)]"
        : "bg-slate-900/40 border-white/5 text-slate-400 hover:bg-slate-900/60 hover:text-white hover:border-white/10"
    }`;

  const tabText = (title: string, subtitle: string) => (
    <span className="leading-tight">
      <span className="block">{title}</span>
      <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500">{subtitle}</span>
    </span>
  );

  return (
    <div className="space-y-6">
      {/* Dynamic Tab Navigation */}
      {activeTab !== "summary" && <nav aria-label="Secciones del centro de control" className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-slate-950/80 border border-white/5">
        <button type="button" title="CRM en vivo: lecturas, riesgo, mapa por zona y próxima acción comercial" aria-label="Abrir CRM en vivo" onClick={() => setActiveTab("summary")} className={tabClass("summary")}>
          <LayoutDashboard className="h-4 w-4" />
          {tabText("CRM en vivo", "lecturas, riesgo, zona")}
        </button>
        <button type="button" title="Consultar inventario, lotes y lecturas según tus permisos" aria-label="Abrir operación NFC" aria-pressed={activeTab === "infra"} onClick={() => setActiveTab("infra")} className={tabClass("infra")}>
          <Cpu className="h-4 w-4" />
          {tabText("Operación NFC", "inventario y lecturas")}
        </button>
        <button type="button" title="Consultar clientes, consentimiento y campañas disponibles" aria-label="Abrir actividad y campañas" aria-pressed={activeTab === "loyalty"} onClick={() => setActiveTab("loyalty")} className={tabClass("loyalty")}>
          <Trophy className="h-4 w-4" />
          {tabText("Actividad & campañas", isTenantAdmin ? "señales, consentimiento" : "portfolio, campañas")}
        </button>
        {!isTenantAdmin && (
          <button type="button" title="Abrir showroom: escenarios guiados de validación, replay y tamper" aria-label="Abrir showroom" onClick={() => setActiveTab("demo")} className={tabClass("demo")}>
            <Terminal className="h-4 w-4" />
            {tabText("Showroom", "flujo guiado")}
          </button>
        )}
        {!isTenantAdmin && (
          <button type="button" title="Abrir tenants: marcas, permisos y alcance multi-tenant" aria-label="Abrir tenants" onClick={() => setActiveTab("tenants")} className={tabClass("tenants")}>
            <Building2 className="h-4 w-4" />
            {tabText("Tenants", "marcas y permisos")}
          </button>
        )}
      </nav>}

      {/* Tab Contents */}
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        {/* SUMMARY TAB */}
        {activeTab === "summary" && (
          <div className="space-y-4">
            <ExecutiveRealtimeCrm
              account={{
                email: session.email,
                label: session.label,
                mfaVerified: session.mfaVerified,
                permissions: session.permissions,
                deniedPermissions: session.deniedPermissions,
                role: session.role,
                setupCompleted: session.setupCompleted,
                tenantSlug: session.tenantSlug,
                isDemo: Boolean(session.isDemo),
                clerkEnabled,
              }}
              initialEvents={initialRealtimeEvents}
              tenantScope={tenantScope}
              tenantDirectory={opsTenantRows}
              mode={isTenantAdmin ? "tenant" : "global"}
              streamSource={realtimeStreamSource}
              initialDataSource={realtimeDataSource}
              initialAvailability={realtimeAvailability}
              initialAvailabilityDetail={realtimeAvailabilityDetail}
              initialView={currentCrmView}
              physicalTapsResult={physicalTapsResult}
              physicalTapsTenantDisplayName={tenantScope === "demobodega" ? "Bodega Balmec" : tenantScope || "tenant actual"}
              onSectionChange={(section) => setActiveTab(section)}
            />
          </div>
        )}

        {/* INFRASTRUCTURE TAB */}
        {activeTab === "infra" && (
          <div className="space-y-8">
            {hasExplicitDemoData ? (
              <EnterpriseOpsState
                variant="warning"
                title="Datos demo identificados"
                description="Esta sesión demo puede usar muestras locales cuando una fuente no responde. No deben interpretarse como producción ni como cobertura confirmada."
                checklist={[`Overview: ${overviewDataSource}`, `Batches: ${batchDataSource}`, `Tokenización: ${tokenizationDataSource}`, `Eventos: ${realtimeDataSource}`]}
                compact
                testId="home-explicit-demo-source"
              />
            ) : null}
            {/* Operations center and batch status */}
            {operationsAvailable ? <OpsCommandCenter
              mode={isTenantAdmin ? "tenant" : "global"}
              allowedDestinations={opsDestinationAccess}
              metrics={[
                { label: "Empresas", value: String(opsTenantRows.length), detail: tenantScope ? "Empresa en tu alcance" : "Marcas registradas", tone: opsTenantRows.length ? "good" : "warn" },
                { label: "Lotes", value: String(scopedBatchRows.length), detail: `${importedTags.toLocaleString("es-AR")} tags importados`, tone: scopedBatchRows.length ? "good" : "warn" },
                { label: "Tags activos", value: activeTags.toLocaleString("es-AR"), detail: `${plannedTags.toLocaleString("es-AR")} planeados`, tone: activeTags > 0 ? "good" : "warn" },
                { label: "Riesgo explícito", value: riskInteractions.toLocaleString("es-AR"), detail: "Replay / tamper / invalid", tone: riskInteractions > 5 ? "risk" : riskInteractions > 0 ? "warn" : "good" },
              ]}
              steps={availableOpsSteps}
              tenants={opsTenantRows}
              funnel={[
                { stage: "Tenants", value: opsTenantRows.length },
                { stage: "Batches", value: scopedBatchRows.length },
                { stage: "Tags", value: activeTags },
                { stage: "Actividad", value: activityTotal },
                ...(tokenizationAvailable ? [{ stage: "NFT", value: mintedTokens }] : []),
              ]}
              readiness={[
                { label: "Manifest", ready: importedTags, pending: Math.max(plannedTags - importedTags, 0) },
                { label: "Activación", ready: activeTags, pending: Math.max(importedTags - activeTags, 0) },
                { label: "Autenticación", ready: authenticatedInteractions, pending: Math.max(activityTotal - authenticatedInteractions, 0) },
                ...(tokenizationAvailable ? [{ label: "Token", ready: mintedTokens, pending: Math.max(scopedTokenizationRows.length - mintedTokens, 0) }] : []),
              ]}
            /> : (
              <EnterpriseOpsState
                variant="warning"
                title="Operación no confirmada"
                description="Una o más fuentes operativas no respondieron. El dashboard conserva el scope, pero no convierte la indisponibilidad en métricas cero."
                checklist={[overviewAvailabilityDetail, batchAvailabilityDetail, realtimeAvailabilityDetail]}
                testId="home-operations-unavailable"
              />
            )}

            {/* Polygon / tokenization details card */}
            {opsDestinationAccess?.tokenization === true && <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Anclaje blockchain y estado de seguridad
                </h2>
                <Badge tone="cyan">Polygon / cola de anclaje</Badge>
              </div>
              <p className="mt-2 text-xs text-slate-400">Estado de validaciones NFC, cola interna y anclaje blockchain cuando la empresa lo tiene habilitado; no representa autenticidad física.</p>
              
              <div className="mt-4 grid gap-3 grid-cols-2 md:grid-cols-4">
                <div className="rounded-xl border border-white/5 bg-slate-900/50 p-3 text-xs text-slate-300">
                  Autenticación verificada<br /><b className="mt-1 block text-2xl font-black tabular-nums tracking-tight text-emerald-300">{realtimeAvailable ? authenticatedInteractions : "no disponible"}</b>
                </div>
                <div className="rounded-xl border border-white/5 bg-slate-900/50 p-3 text-xs text-slate-300">
                  Riesgo explícito<br /><b className="mt-1 block text-2xl font-black tabular-nums tracking-tight text-rose-300">{realtimeAvailable ? riskInteractions : "no disponible"}</b>
                </div>
                <div className="rounded-xl border border-white/5 bg-slate-900/50 p-3 text-xs text-slate-300">
                  Anclados / emitidos<br /><b className="mt-1 block text-2xl font-black tabular-nums tracking-tight text-cyan-200">{tokenizationAvailable ? Number(tokenizationByStatus.anchored || 0) + Number(tokenizationByStatus.minted || 0) : "no disponible"}</b>
                </div>
                <div className="rounded-xl border border-white/5 bg-slate-900/50 p-3 text-xs text-slate-300">
                  Pendientes / Cola<br /><b className="mt-1 block text-2xl font-black tabular-nums tracking-tight text-amber-200">{tokenizationAvailable ? Number(tokenizationByStatus.pending || 0) : "no disponible"}</b>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {tokenizationAvailable && scopedTokenizationRows.slice(0, 5).map((row: any) => {
                  const status = String(row.status || "unknown").toLowerCase();
                  const tone = status === "anchored" || status === "minted" ? "good" : status === "failed" ? "risk" : "warn";
                  const statusLabel = TOKENIZATION_STATUS_LABEL[status] || "Estado sin clasificar";
                  const txHash = typeof row.tx_hash === "string" ? row.tx_hash : "";
                  const explorer = /^0x[0-9a-fA-F]{64}$/.test(txHash)
                    ? String(row.network || "").toLowerCase().includes("amoy") ? `https://amoy.polygonscan.com/tx/${txHash}` : String(row.network || "").toLowerCase().includes("polygon") ? `https://polygonscan.com/tx/${txHash}` : null
                    : null;
                  return (
                    <div key={String(row.id)} className="rounded-xl border border-white/5 bg-slate-900/30 px-3 py-2 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusChip label={statusLabel} tone={tone} />
                        <span className="font-mono">{displayBatchId(row.bid)} · {row.uid_hex}</span>
                      </div>
                      {txHash ? (
                        explorer ? (
                          <a href={explorer} target="_blank" rel="noreferrer" title={`Ver transacción ${txHash} en el explorador de Polygon`} className="font-mono text-[11px] font-bold text-cyan-200 underline decoration-cyan-300/30 underline-offset-4 hover:decoration-cyan-300">{shortHash(txHash)} ↗</a>
                        ) : (
                          <span className="font-mono text-[11px] text-slate-400" title={txHash}>{shortHash(txHash)}</span>
                        )
                      ) : <span className="text-[11px] text-slate-500">Sin hash de transacción registrado</span>}
                    </div>
                  );
                })}
                {tokenizationAvailable && !scopedTokenizationRows.length && (
                  <p className="rounded-xl border border-dashed border-white/10 bg-slate-900/20 p-3 text-center text-xs text-slate-400">
                    No hay solicitudes de tokenización registradas en este lote.
                  </p>
                )}
                {!tokenizationAvailable ? (
                  <EnterpriseOpsState variant="warning" title="Tokenización no disponible" description="No se recibió una respuesta válida. No se muestra cero porque la ausencia de datos no confirma ausencia de solicitudes." checklist={[tokenizationAvailabilityDetail]} compact testId="home-tokenization-unavailable" />
                ) : null}
              </div>
            </Card>}
          </div>
        )}

        {/* MARKETING & LOYALTY TAB */}
        {activeTab === "loyalty" && (
          <div className="space-y-8">
            {!isTenantAdmin ? (
              <MultirubroOpsPanel
                currentRole={session.role}
                currentPermissions={session.permissions}
                currentDeniedPermissions={session.deniedPermissions}
              />
            ) : null}
            {realtimeAvailable ? (
              <CustomerGrowthCommandCenter
                events={initialRealtimeEvents}
                tenantScope={tenantScope}
                activityTotal={activityTotal}
                authenticatedInteractions={authenticatedInteractions}
                riskInteractions={riskInteractions}
              />
            ) : (
              <EnterpriseOpsState variant="warning" title="Señales CRM no disponibles" description="La fuente de eventos no respondió; no se calculan actividad, producto reconocido, autenticación ni riesgo como si fueran cero." checklist={[realtimeAvailabilityDetail]} testId="home-growth-unavailable" />
            )}
            <VerifiedExperiencesPanel mode="loyalty" />
            
            {/* Quick access grid for marketing features */}
            {loyaltyModules.length > 0 ? (
              <ModuleGrid actionLabel={copy.shell.openModule} modules={loyaltyModules} />
            ) : (
              <EnterpriseOpsState
                variant="empty"
                title="Módulos de actividad no habilitados"
                description="La sesión actual no tiene permisos para abrir campañas, beneficios ni superficies con datos de actores. Solicitá acceso al administrador de la empresa."
                compact
                testId="home-loyalty-destinations-unavailable"
              />
            )}
          </div>
        )}

        {/* DEMO / SIMULATION TAB (SUPER/RESELLER ADMIN ONLY) */}
        {activeTab === "demo" && !isTenantAdmin && (
          <div className="space-y-8">
            {/* Demo Orchestrator */}
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  {demoPacks.length === 0
                    ? "Sin escenarios Demo Pack configurados"
                    : `${demoPacks.length} ${demoPacks.length === 1 ? "escenario Demo Pack configurado" : "escenarios Demo Pack configurados"}`}
                </h2>
                {dashboardCanOpenDestination("demoLab", destinationAccess) ? (
                  <Link href={DASHBOARD_DESTINATIONS.demoLab.href} className="rounded-lg border border-cyan-300/30 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-200 hover:bg-cyan-500/20">
                    Consola Demo Lab
                  </Link>
                ) : null}
              </div>
              <p className="mt-2 text-xs text-slate-400">Packs de prueba configurados para auditoría B2B, pitch comercial y simulaciones rápidas.</p>
              
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {demoPacks.map((pack) => (
                  <div key={pack.key} className="rounded-2xl border border-white/5 bg-slate-900/40 p-4 flex flex-col justify-between group hover:border-cyan-500/30 transition-all">
                    <div>
                      <p className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">{pack.label}</p>
                      <p className="text-[10px] text-slate-500 mt-1 uppercase font-mono">Tenant: {pack.tenant}</p>
                    </div>
                    <div className="mt-4 space-y-2">
                      <a
                        href={`${publicMobileBase}/${pack.tenant}/${pack.itemId}?pack=${encodeURIComponent(pack.key)}&demoMode=consumer_tap`}
                        target="_blank"
                        rel="noreferrer"
                        className="block w-full text-center rounded-xl border border-white/10 bg-white/5 py-2 text-xs text-slate-200 hover:bg-white/10 transition-colors"
                      >
                        Vista Celular (Público)
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-200">Guía operativa del ciclo de vida</h2>
                <span className="text-xs text-slate-400">Flujo completo para venta enterprise</span>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl border border-white/5 bg-slate-900/50 p-4 text-xs text-slate-300">
                  <p className="font-bold text-white mb-1">1) Elegí el vertical</p>
                  <p className="leading-relaxed">Seleccioná bodega, agro, eventos o farma y definí qué experiencia comercial activa cada tap.</p>
                </div>
                <div className="rounded-2xl border border-white/5 bg-slate-900/50 p-4 text-xs text-slate-300">
                  <p className="font-bold text-white mb-1">2) Importá y activá</p>
                  <p className="leading-relaxed">Abrí Operación NFC para cargar lote, activar tags, auditar campo, anclar y publicar salida comercial.</p>
                </div>
                <div className="rounded-2xl border border-white/5 bg-slate-900/50 p-4 text-xs text-slate-300">
                  <p className="font-bold text-white mb-1">3) Hacé el Tap</p>
                  <p className="leading-relaxed">Hacé un tap real, confirmá que el evento reportado aparezca en el mapa y convertí esa señal en voucher, lead, venta o soporte.</p>
                </div>
              </div>
            </Card>

            {/* Admin Action Forms */}
            <AdminActionForms
              copy={dashboardText.forms}
              roles={copy.roles}
              readyLabel={copy.shell.ready}
              currentRole={session.role}
              currentPermissions={session.permissions}
              currentDeniedPermissions={session.deniedPermissions}
            />
          </div>
        )}

        {/* BRANDS & TENANTS TAB */}
        {activeTab === "tenants" && !isTenantAdmin && (
          <div className="space-y-8">
            {overviewAvailable ? <DataTable {...copy.tableFeedback}
              title={copy.tables.tenants.title}
              columns={[
                { key: "tenant", label: copy.tables.tenants.tenant },
                { key: "status", label: copy.tables.tenants.status },
                { key: "riskScore", label: "Score de Riesgo" },
                { key: "scans", label: kpis.scans },
                { key: "duplicates", label: kpis.duplicates },
                { key: "tamper", label: kpis.tamper },
              ]}
              rows={overviewRows}
              filterKey="status"
              loadingLabel={copy.shell.loading}
              emptyLabel={copy.shell.empty}
              searchPlaceholder={copy.shell.search}
              allFilterLabel={copy.shell.all}
              refreshLabel={copy.shell.refresh}
              statusMap={copy.statuses}
            /> : (
              <EnterpriseOpsState variant="warning" title="Tenants no disponibles" description="El overview de tenants no respondió con datos válidos; no se muestra una tabla vacía como si confirmara cero tenants." checklist={[overviewAvailabilityDetail]} testId="home-overview-unavailable" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
