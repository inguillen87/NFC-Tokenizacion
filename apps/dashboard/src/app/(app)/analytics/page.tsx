import {canReadPilotReport} from '../../../lib/pilot-report-access';
import { tenantDisplayName } from "../../../lib/tenant-display-name";
import Link from "next/link";
import room from "../../../components/control-room.module.css";
import ws from "../../../components/operations-workspace.module.css";
import { requireDashboardDestination } from "../../../lib/dashboard-destination-guard";
import { dashboardSessionCanOpenDestination } from "../../../lib/dashboard-destination-guard";
import { mapRange } from "../../../lib/physical-map-workspace";
import { SectionHeading } from "@product/ui";
import { messages } from "@product/config";
import { AnalyticsPanels } from "../../../components/analytics-panels";
import { EnterpriseOpsState } from "../../../components/enterprise-ops-state";
import { dashboardContent } from "../../../lib/dashboard-content";
import { getDashboardI18n } from "../../../lib/locale";
import { readDemoDataMetaFromResponse, type DemoDataMeta } from "../../../lib/demo-data-mode";
import { DEMO_TENANT_SLUG } from "../../../lib/demo-access-policy";
import { requireDashboardSession } from "../../../lib/session";
import { createAdminPageContext, fetchAdminPage, type AdminPageContext } from "../../../lib/admin-page-access";
import { MobileCollapsible } from "../../../components/mobile-collapsible";
import { PeriodChangesPanel } from "../../../components/period-changes";
import { readPeriodChanges, type PeriodChange } from "../../../lib/period-changes";

type CoordinateProvenance = {
  coordinateSource?: string;
  coordinateAccuracyMeters?: number | null;
  coordinateSampleCount?: number;
  coordinateIsApproximate?: boolean;
  coordinateEvidence?: string;
  coordinateSourceCounts?: { browserGpsReported: number; ipApprox: number; unknown: number };
};

type AnalyticsPayload = {
  ok?: boolean;
  reason?: string;
  scope?: {
    tenant: string;
    source: "real" | "demo" | "imported" | "all";
    range: "24h" | "7d" | "30d";
    country?: string;
  };
  kpis: {
    scans: number;
    validRate: number;
    invalidRate: number;
    duplicates: number;
    tamper: number;
    activeBatches: number;
    activeTenants: number;
    geoRegions: number;
    resellerPerformance?: number | null;
  };
  billing?: { resellerMrrAmount?: number | null; currency?: string | null; source?: string | null; period?: string | null };
  geography?: {
    countries?: Array<{ country: string; scans: number; risk: number }>;
    cities?: Array<{ city: string; country: string; lat: number | null; lng: number | null; scans: number; risk: number; lastSeen: string | null } & CoordinateProvenance>;
  };
  devices?: {
    os?: Array<{ label: string; count: number }>;
    browser?: Array<{ label: string; count: number }>;
    deviceType?: Array<{ label: string; count: number }>;
    timezones?: Array<{ label: string; count: number }>;
    mobileShare?: number;
  };
  commercialSignals?: {
    schemaVersion: string;
    sampleSize: number;
    basis: string;
    confidence: "none" | "low" | "medium" | "high";
    coverage: {
      context: { count: number; share: number };
      extendedConsent: { count: number; share: number };
      reportedModelOrDeviceLabel: { count: number; share: number };
      deviceCapability: { count: number; share: number };
      connection: { count: number; share: number };
      locationSource: { count: number; share: number };
    };
    reportedModel: { basis: string; confidence: string; coverage: number; buckets: Array<{ label: string; count: number }> };
    deviceCapability: { basis: string; confidence: string; coverage: number; socioeconomicStatus: "not_inferred"; bands: Array<{ label: string; count: number }> };
    connection: { basis: string; confidence: string; coverage: number; effectiveTypes: Array<{ label: string; count: number }> };
    location: { basis: string; confidence: string; coverage: number; sources: Array<{ label: string; count: number }> };
    dataHandling: {
      aggregateOnly: boolean;
      rawCoordinatesIncluded: boolean;
      individualDeviceContextIncluded: boolean;
      socioeconomicStatusInferred: boolean;
      browserReportedValuesVerified: boolean;
    };
  };
  feed?: Array<{ id: number; uidHex: string; bid: string; result: string; city: string; country: string; device: string; createdAt: string }>;
  products?: Array<{
    uidHex: string;
    bid: string;
    productName: string;
    winery: string;
    region: string;
    vintage: string;
    scanCount: number;
    firstSeenAt: string | null;
    lastSeenAt: string | null;
    lastVerifiedCity: string;
    lastVerifiedCountry: string;
    tokenization: { status: string; network: string; txHash: string | null; tokenId: string | null };
  }>;
  trend: Array<{ day: string; scans: number; duplicates: number; tamper: number }>;
  batchStatus: Array<{ name: string; value: number }>;
  geoPoints: Array<{ city: string; country: string; scans: number; risk: number; lat: number; lng: number } & CoordinateProvenance>;
  deviceSignals: Array<{ device: string; scans: number; countries: number; validRate: number; risk: number }>;
  tagJourney: Array<{
    uid: string;
    taps: number;
    firstSeenAt: string | null;
    lastSeenAt: string | null;
    originSource?: string | null;
    origin: { city: string; country: string; lat: number | null; lng: number | null };
    current: { city: string; country: string; lat: number | null; lng: number | null };
    lastDevice: string;
  }>;
};

type AnalyticsAvailability = "ready" | "upstream_error" | "invalid_payload" | "unreachable";
type AnalyticsDataSource = "production" | "demo" | "imported" | "mixed";

type AnalyticsResult = {
  data: AnalyticsPayload | null;
  meta: DemoDataMeta;
  availability: AnalyticsAvailability;
  source: AnalyticsDataSource;
  detail: string;
};
const FALLBACK_KPIS = {
  scans: "Scans",
  validInvalid: "Valid / Invalid",
  duplicates: "Duplicados",
  tamper: "Tamper alerts",
  scansDelta: "",
  validInvalidDelta: "",
  duplicatesDelta: "",
  tamperDelta: "",
  trendTitle: "Security trend",
  statusTitle: "Batch status",
};

async function getAnalytics({
  context,
  source = "all",
  range = "30d",
  country = "",
  allowDemoData = false,
}: {
  context: AdminPageContext;
  source?: "real" | "demo" | "imported" | "all";
  range?: "24h" | "7d" | "30d";
  country?: string;
  allowDemoData?: boolean;
}): Promise<AnalyticsResult> {
  try {
    const queryParams = new URLSearchParams();
    if (source && source !== "all") queryParams.set("source", source);
    if (range) queryParams.set("range", range);
    if (country) queryParams.set("country", country.toUpperCase());
    const query = queryParams.toString() ? `?${queryParams.toString()}` : "";
    const response = await fetchAdminPage(context, `analytics${query}`);
    const meta = readDemoDataMetaFromResponse(response);
    if (!response.ok) return { data: null, meta, availability: "upstream_error", source: "production", detail: `Analytics upstream error (${response.status})` };
    const payload = await response.json().catch(() => null) as AnalyticsPayload | null;
    if (payload?.ok === false) {
      return { data: null, meta, availability: "upstream_error", source: "production", detail: payload.reason || "Analytics upstream reported unavailable data" };
    }
    const responseIsDemo = Boolean(meta.demoMode || payload?.scope?.source === "demo");
    if (!payload?.kpis || !Array.isArray(payload.trend) || !Array.isArray(payload.geoPoints) || (responseIsDemo && !allowDemoData)) {
      return { data: null, meta, availability: "invalid_payload", source: "production", detail: responseIsDemo && !allowDemoData ? "Demo analytics rejected outside an explicit demo policy" : "Analytics payload does not match the expected contract" };
    }
    const payloadSource = payload.scope?.source;
    const dataSource: AnalyticsDataSource = meta.demoMode || payloadSource === "demo"
      ? "demo"
      : payloadSource === "imported"
        ? "imported"
        : payloadSource === "all"
          ? "mixed"
          : "production";
    return { data: payload, meta, availability: "ready", source: dataSource, detail: `Datos ${dataSource === "demo" ? "de demostración" : dataSource === "production" ? "de producción" : dataSource === "imported" ? "importados" : dataSource === "mixed" ? "de fuente mixta" : dataSource} confirmados por la fuente de analítica` };
  } catch {
    return {
      data: null,
      meta: { demoMode: false, dataSource: "production", demoSource: "production" },
      availability: "unreachable",
      source: "production",
      detail: "Analytics upstream unreachable",
    };
  }
}

const SOURCE_LABEL_ES: Readonly<Record<string, string>> = { production: "producción", real: "producción", demo: "demostración", imported: "importados", mixed: "mixta", all: "todas" };
const RANGE_LABEL_ES: Readonly<Record<string, string>> = { "24h": "últimas 24 horas", "7d": "últimos 7 días", "30d": "últimos 30 días" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await getDashboardI18n();
  const session = await requireDashboardDestination("analytics");
  const query = await searchParams;
  const adminContext = await createAdminPageContext(session, query.tenant);
  const tenantScope = adminContext.tenantSlug;
  const isTenantAdmin = !adminContext.canSelectTenant;
  // La empresa de demostración reservada puede alternar entre sus lecturas reales y el set simulado, siempre rotulado.
  const isShowcaseTenant = isTenantAdmin && String(tenantScope || "").toLowerCase() === DEMO_TENANT_SLUG;
  const source = isTenantAdmin ? (isShowcaseTenant && query.source === "demo" ? "demo" : "real") : ((query.source || "all") as "real" | "demo" | "imported" | "all");
  const range = mapRange(query.range || "30d");
  const country = (query.country || "").trim();

  const fallbackLocale = "es-AR" as const;
  const copy = dashboardContent[locale] || dashboardContent[fallbackLocale];
  const translation = messages[locale] ?? messages[fallbackLocale];
  const kpis = translation?.dashboard?.kpis || FALLBACK_KPIS;
  const allowDemoData = Boolean(session.isDemo || ((adminContext.canSelectTenant || isShowcaseTenant) && source === "demo"));
  // Se compara sólo con toques reales y sin filtro de país: así «primera vez» y «creció» dicen lo que parece que dicen.
  const comparable = source === "real" && !country && !session.isDemo;
  const [analyticsData, changes] = await Promise.all([
    getAnalytics({ context: adminContext, source, range, country, allowDemoData }),
    comparable ? fetchAdminPage(adminContext, `analytics/changes?days=${{ "24h": 1, "7d": 7, "30d": 30 }[range]}`).then(async (response) => response.ok ? readPeriodChanges(await response.json()) : null).catch(() => null) : null,
  ]);
  const changeLink = ({ key, bid }: PeriodChange["action"]) => {
    const scope = adminContext.canSelectTenant && tenantScope ? `?tenant=${encodeURIComponent(tenantScope)}` : "";
    if (key === "map") return dashboardSessionCanOpenDestination(session, "map") ? `/analytics/map${scope}` : null;
    if (key === "offers") return dashboardSessionCanOpenDestination(session, "offers") ? `/consumer-network/offers${scope}` : null;
    if (key === "people") return dashboardSessionCanOpenDestination(session, "consumerOverview") ? `/consumer-network/overview${scope}` : null;
    return bid && dashboardSessionCanOpenDestination(session, "batches") ? `/batches/${encodeURIComponent(bid)}${scope}` : null;
  };
  const mapMode = analyticsData.source === "demo" ? "demo" : isTenantAdmin ? "tenant" : "global";
  const confirmedSourceLabel = analyticsData.source === "production"
    ? "production"
    : analyticsData.source;
  const analyticsDescription = analyticsData.source === "demo"
    ? "Dataset demo identificado: métricas antifraude, dispositivos y mapas con procedencia visible; no representa actividad productiva en tiempo real."
    : copy.pages.analytics.description;

  return (
    <main className={`${ws.workspace} ${room.historical}`} data-testid="historical-analytics">
      <header className={room.header}><div><h1>Analítica histórica</h1><p>Tendencias y resultados del período · sin seguimiento continuo</p></div><nav aria-label="Espacios de trabajo">{!session.isDemo&&tenantScope&&<Link prefetch={false} href={`/analytics/monthly?tenant=${encodeURIComponent(tenantScope)}`}>Informe mensual</Link>}{canReadPilotReport(session)&&<Link prefetch={false} href={`/analytics/pilot${tenantScope?`?tenant=${encodeURIComponent(tenantScope)}`:""}`}>Informe del piloto</Link>}{dashboardSessionCanOpenDestination(session,"map") && <Link prefetch={false} href={`/analytics/map${tenantScope ? `?tenant=${encodeURIComponent(tenantScope)}` : ""}`}>Abrir mapa</Link>}<Link prefetch={false} href="/">Centro en vivo</Link></nav></header>
      {changes ? <PeriodChangesPanel data={changes} links={changeLink} /> : null}
      <div id="analytics-active-scope" className="rounded-xl border border-white/10 bg-slate-900/40 px-3 py-2 text-xs text-slate-300">
        Empresa: <b className="text-white">{tenantDisplayName(tenantScope, "todas")}</b>
        <span className="ml-2">· Fuente confirmada: <b className="text-white">{SOURCE_LABEL_ES[confirmedSourceLabel] ?? confirmedSourceLabel}</b>{adminContext.canSelectTenant ? <> · Filtro solicitado: <b className="text-white">{SOURCE_LABEL_ES[source] ?? source}</b></> : null} · Período: <b className="text-white">{RANGE_LABEL_ES[range] ?? range}</b> · País: <b className="text-white">{country || "todos"}</b></span>
        {analyticsData.meta.demoMode ? (
          <span className="ml-2 inline-flex rounded-full border border-amber-300/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-100">
            {adminContext.canSelectTenant ? <>DEMO DATA · source={analyticsData.meta.demoSource}</> : "Datos de demostración"}
          </span>
        ) : null}
      </div>
      <div className="my-3 rounded-xl border border-white/10 bg-slate-900/40 p-3">
        <MobileCollapsible id="analytics-filters" label="Filtros" summary={({ "24h": "últimas 24 horas", "7d": "últimos 7 días", "30d": "últimos 30 días" } as Record<string, string>)[range] || range}>
        <form aria-describedby="analytics-active-scope" aria-label="Filtros de analytics" className="grid items-end gap-3 md:grid-cols-2 xl:grid-cols-5">
          <label className="grid gap-1.5 text-xs font-bold text-slate-300">
            Ventana temporal
            <select suppressHydrationWarning name="range" defaultValue={range} className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-slate-200">
              <option value="24h">Últimas 24 horas</option>
              <option value="7d">Últimos 7 días</option>
              <option value="30d">Últimos 30 días</option>
            </select>
          </label>
          {adminContext.canSelectTenant ? (
            <label className="grid gap-1.5 text-xs font-bold text-slate-300">
              Fuente de datos
              <select suppressHydrationWarning name="source" defaultValue={source} className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-slate-200">
                <option value="all">Todas las fuentes</option>
                <option value="real">Producción</option>
                <option value="demo">Demo identificada</option>
                <option value="imported">Importados</option>
              </select>
            </label>
          ) : isShowcaseTenant ? (
            <label className="grid gap-1.5 text-xs font-bold text-slate-300">
              Fuente de datos
              <select suppressHydrationWarning name="source" defaultValue={source} data-testid="analytics-showcase-source" className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-slate-200">
                <option value="real">Producción (taps reales)</option>
                <option value="demo">Demostración (simulada)</option>
              </select>
            </label>
          ) : (
            <input suppressHydrationWarning type="hidden" name="source" value="real" />
          )}
          {adminContext.canSelectTenant ? (
            <label className="grid gap-1.5 text-xs font-bold text-slate-300">
              Tenant
              <input suppressHydrationWarning name="tenant" defaultValue={tenantScope} placeholder="slug de la empresa" autoComplete="off" className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-slate-200" />
            </label>
          ) : (
            <input suppressHydrationWarning type="hidden" name="tenant" value={tenantScope} />
          )}
          <label className="grid gap-1.5 text-xs font-bold text-slate-300">
            País (ISO-2)
            <input suppressHydrationWarning name="country" defaultValue={country} placeholder="AR, BR, US…" inputMode="text" maxLength={2} autoCapitalize="characters" autoComplete="country" className="w-full min-w-0 min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm uppercase text-slate-200" />
          </label>
          <button suppressHydrationWarning type="submit" className="min-h-11 rounded-xl border border-cyan-300/30 bg-cyan-500/10 px-3 py-2 text-sm font-black text-cyan-100 hover:bg-cyan-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">Aplicar filtros</button>
        </form>
        </MobileCollapsible>
      </div>
      {analyticsData.availability === "ready" && analyticsData.data ? (
        <AnalyticsPanels tenantView={!adminContext.canSelectTenant} kpis={kpis} extra={copy.analytics} data={analyticsData.data} mapMode={mapMode} dataSource={analyticsData.source} sourceDetail={analyticsData.detail} />
      ) : (
        <EnterpriseOpsState
          variant="warning"
          title="Analytics no confirmó datos"
          description="La fuente operativa no respondió con un dataset válido. Para evitar decisiones incorrectas, esta vista no convierte el fallo en métricas cero."
          checklist={[
            analyticsData.availability === "unreachable" ? "El servicio de analytics no fue alcanzable" : analyticsData.availability === "invalid_payload" ? "La respuesta no cumple el contrato esperado" : "La fuente devolvió un error operativo",
            `Scope conservado: ${tenantScope ? `tenant ${tenantScope}` : "global"}, ${range}, ${country || "todos los países"}`,
          ]}
          testId="analytics-upstream-unavailable"
        />
      )}
    </main>
  );
}
