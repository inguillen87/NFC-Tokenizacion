import Link from "next/link";
import { Card, SectionHeading, StatusChip } from "@product/ui";
import { EnterpriseOpsState } from "../../../../components/enterprise-ops-state";
import {
  adminResourceFailure,
  readAdminResourceResponse,
  type AdminResourceReadResult,
} from "../../../../lib/admin-resource-read";
import { requireDashboardSession } from "../../../../lib/session";
import { createAdminPageContext, fetchAdminPage, type AdminPageContext } from "../../../../lib/admin-page-access";
import { dashboardPermissionMatches } from "../../../../lib/permission-policy";
import { TagLifecyclePanel } from "./tag-lifecycle-panel";

type PassportResponse = {
  ok: boolean;
  scope?: { tenant: string; source: string; range: string; country: string };
  passport?: {
    identity: { uidHex: string; bid: string; tenantSlug: string; tagStatus: string; lifecycleState?: string; lifecycleRevision?: number; readCounter: number; scanCount: number };
    product: { productName: string; winery: string; region: string; vintage: string; varietal: string };
    provenance: {
      origin: { harvestYear: string | null; barrelMonths: number | null; temperatureStorage: number | null };
      firstVerified: { at: string | null; city: string; country: string };
      lastVerified: { at: string | null; result: string; city: string; country: string; deviceLabel: string };
    };
    tokenization: { status: string; network: string; txHash: string | null; tokenId: string | null };
  };
  timeline?: Array<{
    id: number;
    createdAt: string;
    result: string;
    reason: string;
    source: string;
    location: { city: string; country: string; lat: number | null; lng: number | null };
    device: { label: string; os: string; browser: string; deviceType: string; timezone: string };
  }>;
};

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "-" : d.toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function selectPassport(payload: unknown): PassportResponse | null {
  if (!isRecord(payload) || payload.ok !== true || !isRecord(payload.passport)) return null;
  const passport = payload.passport;
  if (
    !isRecord(passport.identity)
    || !isRecord(passport.product)
    || !isRecord(passport.provenance)
    || !isRecord(passport.provenance.origin)
    || !isRecord(passport.provenance.firstVerified)
    || !isRecord(passport.provenance.lastVerified)
    || !isRecord(passport.tokenization)
  ) return null;
  if (payload.timeline !== undefined && !Array.isArray(payload.timeline)) return null;
  if (Array.isArray(payload.timeline) && payload.timeline.some((event) => (
    !isRecord(event) || !isRecord(event.location) || !isRecord(event.device)
  ))) return null;
  return payload as unknown as PassportResponse;
}

async function getPassport(
  context: AdminPageContext,
  uid: string,
  params: URLSearchParams,
): Promise<AdminResourceReadResult<PassportResponse>> {
  const query = params.toString() ? `?${params.toString()}` : "";
  try {
    const response = await fetchAdminPage(context, `tags/${encodeURIComponent(uid)}/passport${query}`);
    return await readAdminResourceResponse(response, selectPassport);
  } catch {
    return adminResourceFailure("unreachable");
  }
}

export default async function TagPassportPage({ params, searchParams }: { params: Promise<{ uid: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const session = await requireDashboardSession();
  const resolvedParams = await params;
  const query = await searchParams;
  const uid = decodeURIComponent(resolvedParams.uid || "").toUpperCase();
  const adminContext = await createAdminPageContext(session, query.tenant);
  const tenantScope = adminContext.tenantSlug;
  const source = adminContext.canSelectTenant ? String(query.source || "all") : "real";
  const range = String(query.range || "30d");
  const country = String(query.country || "");

  const apiParams = new URLSearchParams();
  if (tenantScope) apiParams.set("tenant", tenantScope);
  if (source !== "all") apiParams.set("source", source);
  apiParams.set("range", range);
  if (country) apiParams.set("country", country.toUpperCase());
  const retryHref = `/tags/${encodeURIComponent(uid)}?${apiParams.toString()}`;

  const passportResult = await getPassport(adminContext, uid, apiParams);
  const data = passportResult.data;
  const passport = data?.passport;
  const timeline = passportResult.availability === "ready" && data && Array.isArray(data.timeline) ? data.timeline : [];
  const suspiciousCount = timeline.filter((event) => event.result !== "ok").length;
  const uniqueCountries = new Set(timeline.map((event) => event.location.country).filter(Boolean)).size;

  return (
    <main className="space-y-6">
      <SectionHeading eyebrow="Pasaporte del tag" title={uid} description="Identidad declarada, lecturas NFC, ubicación reportada y registro digital asociados a este UID." />
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Link href="/tags" className="rounded-lg border border-slate-400/30 px-3 py-1.5 font-semibold text-slate-200 hover:bg-white/5">← Volver a tags</Link>
        {adminContext.canSelectTenant ? <span className="rounded-full border border-slate-400/30 px-2.5 py-1 text-slate-300">Cliente: <b className="text-slate-200">{tenantScope || "todos"}</b></span> : null}
        <span className="rounded-full border border-slate-400/30 px-2.5 py-1 text-slate-300">Período: <b className="text-slate-200">{range === "24h" ? "24 h" : range === "7d" ? "7 días" : range === "30d" ? "30 días" : range}</b></span>
        {country ? <span className="rounded-full border border-slate-400/30 px-2.5 py-1 text-slate-300">País: <b className="text-slate-200">{country.toUpperCase()}</b></span> : null}
        {source !== "real" ? <span className="rounded-full border border-slate-400/30 px-2.5 py-1 text-slate-300">Fuente: <b className="text-slate-200">{source === "all" ? "todas" : source}</b></span> : null}
      </div>

      {passportResult.availability === "not_found" ? (
        <EnterpriseOpsState
          variant="empty"
          title="Passport no encontrado en este scope"
          description="La API confirmó HTTP 404 para este UID y el alcance seleccionado. Revisá el UID, tenant y filtros antes de concluir que falta importarlo."
          action={<Link href="/tags" className="rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-100">Volver a tags</Link>}
          testId="tag-passport-not-found"
        />
      ) : passportResult.availability !== "ready" ? (
        <EnterpriseOpsState
          variant="error"
          title="No se pudo cargar el passport"
          description="La fuente administrativa no entregó un resultado confiable. No mostramos conteos, riesgo ni países como si fueran cero y este estado no significa que el UID no exista."
          checklist={[
            `Estado de lectura: ${passportResult.availability}`,
            passportResult.status ? `Respuesta upstream: HTTP ${passportResult.status}` : "La fuente no respondió",
          ]}
          action={<Link href={retryHref} className="rounded-xl border border-rose-300/30 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-100">Reintentar lectura</Link>}
          testId="tag-passport-source-unavailable"
        />
      ) : !passport ? null : (
        <>
          <Card className="overflow-hidden p-0" data-testid="tag-passport-hero">
            <div className="grid gap-0 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <div className="relative p-6">
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_80%_at_0%_0%,rgba(34,211,238,.14),transparent_60%)]" />
                <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-300">{passport.product.winery} · {passport.product.region}</p>
                <h2 className="relative mt-1 text-2xl font-black tracking-tight text-slate-200">{passport.product.productName}</h2>
                <p className="relative mt-1 text-sm text-slate-400">{passport.product.varietal} · {passport.product.vintage}</p>
                <div className="relative mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <StatusChip label={passport.identity.lifecycleState || passport.identity.tagStatus} tone={(passport.identity.lifecycleState || passport.identity.tagStatus) === "active" ? "good" : "warn"} />
                  <span className="rounded-full border border-slate-400/30 px-2.5 py-1 font-mono text-slate-300">UID {passport.identity.uidHex}</span>
                  <Link href={`/batches/${encodeURIComponent(passport.identity.bid)}`} className="rounded-full border border-cyan-300/40 px-2.5 py-1 font-semibold text-cyan-300 hover:bg-cyan-400/10">Lote {passport.identity.bid} →</Link>
                  <span className="text-slate-400">operativo {passport.identity.tagStatus} · rev. {passport.identity.lifecycleRevision || 0}</span>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-px bg-slate-500/15 lg:grid-cols-2">
                {[
                  { label: "Lecturas registradas", value: passport.identity.scanCount.toLocaleString("es-AR"), tone: "text-cyan-300" },
                  { label: "Contador del chip", value: passport.identity.readCounter.toLocaleString("es-AR"), tone: "text-slate-200" },
                  { label: "Último evento reportado", value: formatDate(passport.provenance.lastVerified.at), tone: "text-slate-200", note: [passport.provenance.lastVerified.city, passport.provenance.lastVerified.country].filter(Boolean).join(", ") },
                  { label: "Resultado más reciente", value: passport.provenance.lastVerified.result, tone: passport.provenance.lastVerified.result === "ok" ? "text-emerald-300" : "text-amber-300", note: passport.provenance.lastVerified.deviceLabel },
                ].map((tile) => (
                  <div key={tile.label} className="bg-slate-900/70 p-4">
                    <dt className="text-[11px] font-semibold text-slate-400">{tile.label}</dt>
                    <dd className={`mt-1 font-black tabular-nums ${tile.tone} ${String(tile.value).length > 12 ? "text-sm leading-5" : "text-lg"}`}>{tile.value}</dd>
                    {tile.note ? <dd className="mt-0.5 truncate text-xs text-slate-400">{tile.note}</dd> : null}
                  </div>
                ))}
              </dl>
            </div>
          </Card>

          <TagLifecyclePanel
            uid={uid}
            tenantSlug={tenantScope || null}
            canWrite={session.role === "super-admin" || dashboardPermissionMatches(session.permissions, "tags:write")}
          />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div className="space-y-6">
              <Card className="p-5">
                <h2 className="text-sm font-bold text-slate-200">Datos declarados por la marca</h2>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  {[
                    { label: "Cosecha", value: passport.provenance.origin.harvestYear || "—" },
                    { label: "Meses en barrica", value: passport.provenance.origin.barrelMonths ?? "—" },
                    { label: "Temperatura de guarda", value: passport.provenance.origin.temperatureStorage != null ? `${passport.provenance.origin.temperatureStorage} °C` : "—" },
                    { label: "Primer evento reportado", value: formatDate(passport.provenance.firstVerified.at), note: [passport.provenance.firstVerified.city, passport.provenance.firstVerified.country].filter(Boolean).join(", ") },
                  ].map((fact) => (
                    <div key={fact.label} className="rounded-xl border border-slate-400/20 bg-slate-900/50 p-3">
                      <dt className="text-[11px] font-semibold text-slate-400">{fact.label}</dt>
                      <dd className="mt-1 text-sm font-bold text-slate-200">{fact.value}</dd>
                      {"note" in fact && fact.note ? <dd className="text-xs text-slate-400">{fact.note}</dd> : null}
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-xs text-slate-400">Las ubicaciones provienen del evento o dispositivo reportante; no prueban recorrido, custodia ni presencia física del producto.</p>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-bold text-slate-200">Registro digital</h2>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-[11px] font-semibold text-slate-400">Estado</dt><dd className="mt-1"><StatusChip label={passport.tokenization.status} tone={passport.tokenization.status === "minted" ? "good" : "neutral"} /></dd></div>
                  <div><dt className="text-[11px] font-semibold text-slate-400">Red</dt><dd className="mt-1 font-bold text-slate-200">{passport.tokenization.network}</dd></div>
                  <div><dt className="text-[11px] font-semibold text-slate-400">ID del token</dt><dd className="mt-1 font-mono text-slate-200">{passport.tokenization.tokenId || "—"}</dd></div>
                  <div><dt className="text-[11px] font-semibold text-slate-400">Transacción</dt><dd className="mt-1 break-all font-mono text-xs text-slate-200">{passport.tokenization.txHash || "—"}</dd></div>
                </dl>
              </Card>
            </div>

            <Card className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-200">Historial de lecturas</h2>
                <dl className="flex gap-4 text-xs">
                  <div><dt className="text-slate-400">En el período</dt><dd className="text-base font-black text-slate-200">{timeline.length}</dd></div>
                  <div><dt className="text-slate-400">Con alerta</dt><dd className={`text-base font-black ${suspiciousCount ? "text-amber-300" : "text-slate-200"}`}>{suspiciousCount}</dd></div>
                  <div><dt className="text-slate-400">Países reportados</dt><dd className="text-base font-black text-cyan-300">{uniqueCountries}</dd></div>
                </dl>
              </div>
              {!timeline.length ? <p className="mt-4 rounded-xl border border-dashed border-slate-400/30 p-4 text-sm text-slate-400">Todavía no hay lecturas en este período. Probá ampliar el rango o tocá la etiqueta con un celular para registrar la primera.</p> : (
                <ol className="mt-4 space-y-0" data-testid="tag-passport-timeline">
                  {timeline.map((event, index) => {
                    const ok = event.result === "ok";
                    return (
                      <li key={event.id} className="relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3 pb-4">
                        {index < timeline.length - 1 ? <span aria-hidden className="absolute left-[0.56rem] top-5 h-[calc(100%-0.75rem)] w-px bg-slate-500/30" /> : null}
                        <span aria-hidden className={`mt-1.5 h-3 w-3 rounded-full ring-4 ${ok ? "bg-emerald-400 ring-emerald-400/15" : "bg-amber-400 ring-amber-400/15"}`} />
                        <div className="min-w-0 rounded-xl border border-slate-400/20 bg-slate-900/50 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <b className="text-sm text-slate-200">{formatDate(event.createdAt)}</b>
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${ok ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-400/15 text-amber-300"}`}>{ok ? "Lectura correcta" : event.result}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-300">{[event.location.city, event.location.country].filter(Boolean).join(", ") || "Sin ubicación reportada"} · {event.device.label}</p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">{[event.device.os, event.device.browser, event.device.deviceType, event.device.timezone].filter(Boolean).join(" · ")} · fuente {event.source}{event.reason ? ` · ${event.reason}` : ""}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>
          </div>
        </>
      )}
    </main>
  );
}
