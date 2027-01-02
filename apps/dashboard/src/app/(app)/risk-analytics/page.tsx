import { RiskEventBoard } from "../../../components/risk-event-board";
import { SectionTabs } from "../../../components/section-tabs";
import { TagCasesBoard } from "../../../components/tag-cases-board";
import { buildMarketCases, parseMarketCoverage } from "../../../lib/market-coverage";
import { buildTagCases, sortTagCases, type CaseEventRow } from "../../../lib/tag-cases";
import type { DashboardIncident } from "../../../lib/incident-workflow";
import { RISK_PERIODS, riskPeriodDays, riskPeriodHref } from "../../../lib/risk-period";
import { SectionHeading } from "@product/ui";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EnterpriseOpsState } from "../../../components/enterprise-ops-state";
import { createAdminPageContext, fetchAdminPage } from "../../../lib/admin-page-access";
import {
  parseRiskAnalyticsPayload,
  type RiskKpis,
} from "../../../lib/risk-analytics-contract";
import {
  IOT_TRACKER_CARRIER_LABEL,
  IOT_TRACKER_EMPTY_DESCRIPTION,
  IOT_TRACKER_EMPTY_TITLE,
  IOT_TRACKER_EVIDENCE_DESCRIPTION,
  isIotTrackerEvidenceCarrier,
} from "../../../lib/iot-tracker-evidence-copy";
import { dashboardCanReadSensitiveRiskAnalytics, dashboardHighImpactPermissionMatches, dashboardPermissionMatches } from "../../../lib/permission-policy";
import { requireDashboardSession } from "../../../lib/session";

const KPI_CARDS: Array<{
  key: keyof RiskKpis;
  label: string;
  detail: string;
  tone?: "default" | "risk" | "good";
}> = [
  { key: "valid_taps", label: "Lecturas válidas", detail: "Toques NFC con firma válida en el período.", tone: "good" },
  { key: "unique_units", label: "Unidades leídas", detail: "Etiquetas distintas que se leyeron; nunca muestra el UID completo." },
  { key: "replay_events", label: "Posibles copias", detail: "Lecturas repetidas o duplicadas detectadas por resultado o regla.", tone: "risk" },
  { key: "invalid_auth_events", label: "Firmas inválidas", detail: "Fallas de firma NFC, etiqueta no registrada, inactiva o revocada.", tone: "risk" },
  { key: "never_scanned_units_lifetime", label: "Nunca escaneadas", detail: "Todo el inventario que coincide con los filtros; no depende del período." },
  { key: "tamper_events", label: "Manipulación o rotura", detail: "Sellos rotos o abiertos antes de la etapa esperada. La apertura normal después de la compra no cuenta acá.", tone: "risk" },
  { key: "geo_anomalies", label: "Ubicaciones anómalas", detail: "Viajes imposibles o lecturas fuera de la geografía esperada.", tone: "risk" },
  { key: "content_adoption_events", label: "Contenido consultado", detail: "Fichas técnicas, seguridad, EPP, buenas prácticas y capacitación." },
  { key: "cropwise_cta_clicks", label: "CTA Cropwise", detail: "Clicks registrados; no implica integración nativa ni conversión." },
  { key: "registrations_and_leads", label: "Registros y contactos", detail: "Sólo resultados guardados por flujos autorizados." },
  { key: "training_completions", label: "Capacitaciones completas", detail: "Finalizaciones registradas, no clicks de intención." },
  { key: "webhook_delivery_rate_pct", label: "Entregas de webhooks", detail: "Entregas exitosas sobre intentos de la empresa en el período." },
  { key: "risk_coverage_pct", label: "Cobertura de riesgo", detail: "Porcentaje de eventos clasificados con el perfil nexID Risk v1." },
];

/** Lo que se mira primero; el resto queda en su propia pestaña. */
const MAIN_KPIS = new Set(["valid_taps", "replay_events", "invalid_auth_events", "tamper_events"]);

const OPTIONAL_VERTICAL_KPIS = new Set(["content_adoption_events", "cropwise_cta_clicks", "training_completions"]);

const FILTER_KEYS = ["sku", "product", "batch", "lot", "region", "distributor", "riskLevel", "from", "to", "carrier", "limit"] as const;

function safeFilter(value: unknown, max = 160) {
  const normalized = String(value || "").trim();
  return normalized.slice(0, max);
}

function displayKpi(key: keyof RiskKpis, value: number | null) {
  if (key === "risk_coverage_pct" && value === null) return "Sin eventos";
  if (["webhook_delivery_rate_pct", "risk_event_rate_pct", "risk_coverage_pct"].includes(key)) {
    return value === null ? "Sin cobertura" : `${value.toLocaleString("es-AR", { maximumFractionDigits: 2 })}%`;
  }
  return value === null ? "Sin cobertura" : value.toLocaleString("es-AR", { maximumFractionDigits: 2 });
}

function apiFilterValue(key: (typeof FILTER_KEYS)[number], value: string) {
  if ((key === "from" || key === "to") && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value)) {
    return `${value}${value.length === 16 ? ":00" : ""}Z`;
  }
  return value;
}

async function loadRiskAnalytics(context: Awaited<ReturnType<typeof createAdminPageContext>>, query: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = safeFilter(query[key]);
    if (value) params.set(key, apiFilterValue(key, value));
  }
  const response = await fetchAdminPage(context, `risk-analytics?${params.toString()}`).catch(() => null);
  if (!response) return { payload: null, status: 0, reason: "sin_conexión" };
  const raw = await response.json().catch(() => null) as Record<string, unknown> | null;
  const payload = parseRiskAnalyticsPayload(raw);
  return {
    payload,
    status: response.status,
    reason: payload ? "" : String(raw?.reason || (response.ok ? "risk_analytics_contract_invalid" : `HTTP_${response.status}`)),
  };
}

const CASE_READINGS = 250;

/** Lecturas de los últimos 30 días, agrupadas por etiqueta, y lotes que aparecieron donde no se venden. Si no responden, el tablero lo dice: no muestra cero. */
async function loadTagCases(context: Awaited<ReturnType<typeof createAdminPageContext>>, options: { demo: boolean; incidents: boolean }) {
  const params = new URLSearchParams({ range: "30d", limit: String(CASE_READINGS), ...(options.demo ? {} : { source: "real" }) });
  if (context.tenantSlug) params.set("tenant", context.tenantSlug);
  const scope = context.tenantSlug ? `&tenant=${encodeURIComponent(context.tenantSlug)}` : "";
  const read = async (path: string) => {
    const response = await fetchAdminPage(context, path, { signal: AbortSignal.timeout(12_000) }).catch(() => null);
    return response?.ok ? await response.json().catch(() => null) as Record<string, unknown> | null : null;
  };
  const [events, incidents, coverage] = await Promise.all([
    read(`events?${params}`),
    options.incidents ? read(`incidents?limit=100${scope}`) : null,
    options.demo ? null : read(`market-coverage?days=90${scope}`),
  ]);
  if (!Array.isArray(events?.rows)) return { available: false, cases: [], limitReached: false, askForMarkets: false };
  const markets = parseMarketCoverage(coverage);
  const linked = Array.isArray(incidents?.incidents) ? incidents.incidents as DashboardIncident[] : [];
  return {
    available: true,
    cases: sortTagCases([...buildTagCases(events.rows as CaseEventRow[], linked), ...buildMarketCases(markets.batches, linked)]),
    askForMarkets: markets.batches.length > 0 && markets.batches.every((batch) => !batch.targets.length),
    limitReached: events.rows.length >= CASE_READINGS,
  };
}

const RULE_LABEL: Readonly<Record<string, string>> = {
  REPLAY_SUSPECT: "Posible copia (lectura repetida)",
  INVALID_SUN_OR_CMAC: "Firma NFC inválida",
  TAMPER_BEFORE_EXPECTED_SALE_STAGE: "Sello abierto antes de la venta",
  IMPOSSIBLE_TRAVEL_OR_GEO_ANOMALY: "Ubicación imposible o anómala",
  EXCESSIVE_SCAN_FREQUENCY: "Demasiadas lecturas seguidas",
  UNEXPECTED_DEVICE_OR_NETWORK: "Dispositivo o red inesperados",
  DISTRIBUTOR_OR_REGION_MISMATCH: "Fuera del distribuidor o región esperados",
  REPEATED_OWNERSHIP_ATTEMPTS: "Intentos repetidos de titularidad",
  UID_NOT_REGISTERED: "Etiqueta no registrada",
  TAG_INACTIVE_OR_REVOKED: "Etiqueta inactiva o revocada",
  BATCH_QUARANTINED: "Lote en cuarentena",
};
const ACTION_LABEL: Readonly<Record<string, string>> = {
  ALLOW_WITH_STANDARD_MONITORING: "Permitir con monitoreo normal",
  MONITOR_AND_REQUEST_OPERATOR_CONTEXT: "Monitorear y pedir contexto al operador",
  REQUIRE_PHYSICAL_RESCAN_AND_SECURITY_REVIEW: "Volver a escanear y revisar seguridad",
  BLOCK_SENSITIVE_ACTIONS_AND_OPEN_INCIDENT: "Bloquear acciones sensibles y abrir incidente",
  BLOCK_AND_ESCALATE_TO_TENANT_SECURITY: "Bloquear y escalar a seguridad de la empresa",
};
const RISK_LABEL: Readonly<Record<string, string>> = { none: "Sin riesgo", low: "Bajo", medium: "Medio", high: "Alto", critical: "Crítico" };
const RESULT_LABEL: Readonly<Record<string, string>> = {
  VALID: "Válida", VALID_AUTHENTIC: "Válida", VALID_CLOSED: "Válida · sello cerrado", VALID_OPENED: "Válida · sello abierto",
  VALID_OPENED_PREVIOUSLY: "Válida · abierto antes", VALID_MANUAL_OPENED: "Válida · apertura declarada", VALID_UNKNOWN_TAMPER: "Válida · sello sin dato",
  REPLAY_SUSPECT: "Posible copia (repetida)", REPLAY: "Lectura repetida", DUPLICATE: "Duplicada", BLOCKED_REPLAY: "Repetición bloqueada",
  INVALID: "No válida", NOT_REGISTERED: "No registrada", NOT_ACTIVE: "No activa", REVOKED: "Revocada", BROKEN: "Etiqueta dañada",
  TAMPER: "Sello abierto o manipulado", TAMPERED: "Sello abierto o manipulado", TAMPER_RISK: "Riesgo de manipulación", OPENED: "Sello abierto",
};
const EVENT_TYPE_LABEL: Readonly<Record<string, string>> = { TAP: "Toque NFC", TAP_VALID: "Toque NFC válido", TAP_INVALID: "Toque NFC inválido", SCAN: "Lectura", UNKNOWN_EVENT: "Evento sin tipo" };
const CARRIER_LABEL: Readonly<Record<string, string>> = { ntag424_dna_tt: "NTAG 424 DNA TT (con precinto)", ntag424_dna: "NTAG 424 DNA", ntag215: "NTAG 215", qr: "Código QR" };

export default async function RiskAnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const session = await requireDashboardSession();
  if (!dashboardCanReadSensitiveRiskAnalytics(
    session.role,
    session.permissions,
    session.deniedPermissions,
  )) notFound();
  const query = await searchParams;
  const context = await createAdminPageContext(session, query.tenant);
  const canWriteIncidents = !session.isDemo && dashboardPermissionMatches(session.permissions, "incidents:write", session.deniedPermissions);
  const canConfigure = !session.isDemo && dashboardHighImpactPermissionMatches(session.role, session.permissions, "batch.product.configure", session.deniedPermissions);
  const [{ payload, status, reason }, tagCases] = await Promise.all([
    loadRiskAnalytics(context, query),
    loadTagCases(context, { demo: Boolean(session.isDemo), incidents: dashboardPermissionMatches(session.permissions, "incidents:read", session.deniedPermissions) }),
  ]);
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, safeFilter(query[key])])) as Record<(typeof FILTER_KEYS)[number], string>;
  const confirmedPayload = payload || undefined;
  const now = new Date();
  const period = filters.from && filters.to ? riskPeriodDays(filters.from, filters.to) : null;
  const activeFilters = FILTER_KEYS.filter((key) => key !== "limit" && key !== "to" && filters[key]).length + (filters.to && !filters.from ? 1 : 0);
  const iotTrackerEvidenceSelected = isIotTrackerEvidenceCarrier(filters.carrier);

  const unavailable = (
        <EnterpriseOpsState
          variant="error"
          title="Riesgo no está disponible"
          description={`No pudimos calcular el riesgo en este momento, No se muestran ceros falsos. Código: ${reason || (status ? `HTTP ${status}` : "sin conexión")}.`}
          checklist={["Reintentá en unos minutos.", "Si persiste, avisá a soporte de nexID con el código de arriba.", "Para soporte: confirmar permisos de lectura sensibles y Aplicar la migración enterprise 0096 en el entorno destino."]}
          action={<Link href="/risk-analytics" className="rounded-xl border border-white/15 px-3 py-2 text-sm font-bold text-white">Reintentar</Link>}
        />
  );

  return (
    <main className="space-y-5">
      <SectionHeading
        eyebrow="Riesgo operativo"
        title="Riesgo explicable"
        description="Qué lecturas encendieron alertas, por qué regla y qué conviene hacer. Un tap válido prueba el mensaje NFC; no certifica por sí solo el producto físico."
      />

      <SectionTabs label="Secciones de riesgo" initial={activeFilters || period !== null ? "alertas" : "casos"} tabs={[
        { id: "casos", label: "Casos", count: tagCases.cases.filter((item) => item.state === "open").length || undefined, content: (
          <TagCasesBoard cases={tagCases.cases} available={tagCases.available} limitReached={tagCases.limitReached} canWrite={canWriteIncidents} canConfigure={canConfigure} askForMarkets={canConfigure && tagCases.askForMarkets} showTenant={context.canSelectTenant && !context.tenantSlug}
            readOnlyNote={session.isDemo ? "Esta demostración es de sólo lectura: no cierra casos reales." : undefined} />
        ) },
        { id: "alertas", label: "Alertas y lecturas", content: <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" data-testid="risk-periods">
        <span className="text-sm font-bold text-slate-300">Ver últimos</span>
        {RISK_PERIODS.map(({ days, label }) => (
          <Link key={days} href={riskPeriodHref({ ...filters, tenant: safeFilter(query.tenant) }, days, now)} prefetch={false} aria-current={period === days ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold transition active:scale-95 ${period === days ? "border-cyan-300/50 bg-cyan-500/20 text-cyan-100" : "border-white/10 bg-slate-900/60 text-slate-300 hover:border-cyan-300/40"}`}>{label}</Link>
        ))}
        {activeFilters ? <Link href="/risk-analytics" prefetch={false} className="inline-flex min-h-11 items-center px-3 text-sm font-bold text-cyan-200 underline">Quitar filtros ({activeFilters})</Link> : null}
      </div>

      <details open={activeFilters > 0 && period === null} className="rounded-2xl border border-white/10 bg-slate-900/60 px-4">
        <summary className="flex min-h-12 cursor-pointer items-center text-sm font-bold text-cyan-200">Buscar por producto, lote, región, nivel de riesgo o fecha</summary>
        <form aria-label="Filtros enterprise de riesgo" className="grid gap-3 pb-4 pt-2 md:grid-cols-2 xl:grid-cols-5">
          {context.canSelectTenant ? <Filter name="tenant" label="Empresa" value={safeFilter(query.tenant)} placeholder="slug o UUID" /> : null}
          <Filter name="sku" label="SKU" value={filters.sku} />
          <Filter name="product" label="Producto" value={filters.product} />
          <Filter name="batch" label="Lote (BID)" value={filters.batch} />
          <Filter name="lot" label="Lote" value={filters.lot} />
          <Filter name="region" label="Región" value={filters.region} />
          <Filter name="distributor" label="Distribuidor" value={filters.distributor} />
          <label className="grid gap-1.5 text-xs font-bold text-slate-300">
            Nivel de riesgo
            <select name="riskLevel" defaultValue={filters.riskLevel} className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-sm text-white">
              <option value="">Todos</option>
              <option value="none">Sin riesgo</option>
              <option value="low">Bajo</option>
              <option value="medium">Medio</option>
              <option value="high">Alto</option>
              <option value="critical">Crítico</option>
            </select>
          </label>
          <Filter name="from" label="Desde (UTC)" value={filters.from} type="datetime-local" />
          <Filter name="to" label="Hasta (UTC)" value={filters.to} type="datetime-local" />
          <label className="grid gap-1.5 text-xs font-bold text-slate-300">
            Transporte
            <select name="carrier" defaultValue={filters.carrier} className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-sm text-white">
              <option value="">Todos</option>
              <option value="ntag424_dna">NTAG 424 DNA</option>
              <option value="ntag424_dna_tt">NTAG 424 DNA TT</option>
              <option value="ntag213">NTAG 213</option>
              <option value="ntag215">NTAG 215</option>
              <option value="ntag216">NTAG 216</option>
              <option value="gs1_digital_link">GS1 Digital Link QR</option>
              <option value="qr_basic">QR básico</option>
              <option value="uhf_rfid">UHF RFID</option>
              <option value="event_wristband">Pulsera de evento</option>
              <option value="hotel_keycard">Tarjeta hotelera</option>
              <option value="iot_tracker_placeholder">{IOT_TRACKER_CARRIER_LABEL}</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-slate-300">
            Eventos visibles
            <select name="limit" defaultValue={filters.limit || "100"} className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-sm text-white">
              <option value="50">50</option>
              <option value="100">100</option>
              <option value="200">200</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className="min-h-11 rounded-xl bg-cyan-300 px-4 py-2 text-sm font-black text-slate-950">Aplicar</button>
            <Link href="/risk-analytics" className="grid min-h-11 place-items-center rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200">Limpiar</Link>
          </div>
        </form>
      </details>

      {iotTrackerEvidenceSelected ? (
        <section
          data-testid="iot-tracker-evidence-boundary"
          aria-labelledby="iot-tracker-evidence-title"
          className="rounded-2xl border border-cyan-300/20 bg-cyan-400/[0.06] p-4"
        >
          <h2 id="iot-tracker-evidence-title" className="text-sm font-black text-cyan-100">{IOT_TRACKER_CARRIER_LABEL}</h2>
          <p className="mt-1 text-xs leading-5 text-slate-300">{IOT_TRACKER_EVIDENCE_DESCRIPTION}</p>
        </section>
      ) : null}

          {!confirmedPayload ? unavailable : <>
          <section aria-label="Indicadores principales de riesgo" className="grid grid-cols-2 gap-3 xl:grid-cols-4" data-glow="compact">
            {KPI_CARDS.filter((card) => MAIN_KPIS.has(card.key)).map((card) => (
              <article key={card.key} title={card.detail} className={`rounded-2xl border p-4 ${card.tone === "risk" && Number(confirmedPayload.kpis[card.key] || 0) > 0 ? "border-rose-300/25 bg-rose-400/[0.05]" : card.tone === "good" ? "border-emerald-300/25 bg-emerald-400/[0.05]" : "border-white/10 bg-slate-900/60"}`}>
                <p className="text-xs font-bold text-slate-300">{card.label}</p>
                <p className="mt-1 text-3xl font-black text-white">{displayKpi(card.key, confirmedPayload.kpis[card.key])}</p>
              </article>
            ))}
          </section>

          {confirmedPayload.kpis.risk_unscored_events > 0 ? (
            <EnterpriseOpsState
              variant="warning"
              title="Cobertura histórica de riesgo incompleta"
              description={`${confirmedPayload.kpis.risk_unscored_events.toLocaleString("es-AR")} evento(s) de esta ventana todavía no fueron recalculados con nexID Risk v1. Las tasas y promedios de riesgo excluyen esos eventos; los demás KPIs conservan su scope declarado.`}
              checklist={["Ejecutar el backfill 0096 en lotes controlados.", "Confirmar cobertura 100% antes de usar tasas históricas en un reporte ejecutivo."]}
            />
          ) : null}

          <RiskEventBoard
            note="Referencia local por evento, ubicación aproximada y reglas persistidas; no se entrega UID ni un hash global correlacionable."
            rules={(confirmedPayload.triggered_rules ?? []).map((item) => ({ rule: item.rule, label: RULE_LABEL[item.rule] ?? item.rule, events: item.events }))}
            events={(confirmedPayload.events ?? []).map((event) => {
              const level = String(event.risk_level || "").toLowerCase();
              return {
                key: `${event.id}-${event.created_at}`,
                date: new Date(event.created_at).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }),
                place: context.canSelectTenant ? `${event.tenant_slug} · ${event.bid}` : String(event.bid ?? ""),
                unit: String(event.unit_reference ?? ""),
                result: RESULT_LABEL[String(event.result || "").toUpperCase()] ?? (event.result || "Sin resultado"),
                detail: [EVENT_TYPE_LABEL[event.event_type] ?? event.event_type, event.carrier_profile_code ? (CARRIER_LABEL[event.carrier_profile_code] ?? event.carrier_profile_code) : "etiqueta no informada"].filter(Boolean).join(" · "),
                level: event.risk_classified ? level : "unclassified",
                levelLabel: event.risk_classified ? (RISK_LABEL[level] ?? String(event.risk_level)) : "Sin clasificar",
                score: event.risk_classified ? `${event.risk_score} puntos` : "",
                rules: event.triggered_rules ?? [],
                ruleLabels: event.triggered_rules?.length ? event.triggered_rules.map((rule) => RULE_LABEL[rule] ?? rule).join(" · ") : "Sin alertas",
                action: event.recommended_action ? (ACTION_LABEL[event.recommended_action] ?? event.recommended_action) : "Sin acción sugerida",
              };
            })}
            empty={
              <EnterpriseOpsState
                  variant="empty"
                  compact
                  title={iotTrackerEvidenceSelected ? IOT_TRACKER_EMPTY_TITLE : "Sin eventos confirmados"}
                  description={iotTrackerEvidenceSelected ? IOT_TRACKER_EMPTY_DESCRIPTION : "No hubo lecturas con estos filtros en el período. Ampliá el período o tocá una etiqueta para registrar una."}
                />
            }
          />
          </>}
        </div> },
        { id: "indicadores", label: "Todos los indicadores", content: !confirmedPayload ? unavailable : <>
          <section aria-label="Todos los indicadores de riesgo" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {KPI_CARDS.filter((card) => !OPTIONAL_VERTICAL_KPIS.has(card.key) || Number(confirmedPayload.kpis[card.key] || 0) > 0).map((card) => (
              <article key={card.key} className={`rounded-2xl border p-4 ${card.tone === "risk" && Number(confirmedPayload.kpis[card.key] || 0) > 0 ? "border-rose-300/25 bg-rose-400/[0.05]" : card.tone === "good" ? "border-emerald-300/25 bg-emerald-400/[0.05]" : "border-white/10 bg-slate-900/60"}`}>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">{card.label}</p>
                <p className="mt-2 text-3xl font-black text-white">{displayKpi(card.key, confirmedPayload.kpis[card.key])}</p>
                <p className="mt-2 text-xs leading-5 text-slate-400">{card.detail}</p>
              </article>
            ))}
          </section>
        </> },
        { id: "calculo", label: "Cómo se calcula", content: <>
          <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-xs leading-5 text-slate-400">
            <strong className="text-white">Cómo se calcula:</strong> los eventos respetan los filtros y el período elegidos (hora UTC); "nunca escaneadas" cuenta todo el inventario que coincide con los filtros de producto, lote y región; las entregas de webhooks usan el período elegido; el riesgo sólo considera eventos clasificados con nexID Risk v1. Los clicks de CTA no se presentan como conversiones.
          </section>
        </> },
      ]} />
    </main>
  );
}

function Filter({ name, label, value, placeholder, type = "text" }: { name: string; label: string; value: string; placeholder?: string; type?: "text" | "datetime-local" }) {
  return (
    <label className="grid gap-1.5 text-xs font-bold text-slate-300">
      {label}
      <input name={name} type={type} defaultValue={value} placeholder={placeholder} maxLength={160} className="min-h-11 rounded-xl border border-white/10 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-600" />
    </label>
  );
}
