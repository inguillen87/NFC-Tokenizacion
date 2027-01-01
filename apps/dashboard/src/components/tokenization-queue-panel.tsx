"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  CircleOff,
  Clock3,
  ExternalLink,
  Fingerprint,
  FlaskConical,
  LoaderCircle,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Card } from "@product/ui";
import { ReadFlowDiagram, type ReadFlowBranch } from "./charts/read-flow-diagram";
import { SectionTabs } from "./section-tabs";

type QueueStatus = "pending" | "processing" | "failed" | "anchored" | "simulated" | "blocked";
type StatusFilter = "all" | QueueStatus;

type TokenizationRow = {
  id: string;
  bid: string;
  uid_hex: string;
  status: string;
  network?: string;
  issuer_wallet?: string | null;
  tx_hash?: string | null;
  token_id?: string | null;
  anchor_hash?: string | null;
  external_ref?: string | null;
  requested_at?: string;
  processed_at?: string | null;
  attempt_count?: number;
  last_error?: string | null;
  tenant_slug?: string | null;
  meta?: Record<string, unknown> | null;
};

type ReadinessCheck = {
  key: string;
  label: string;
  status: "pass" | "warn" | "fail";
  detail?: string;
};

type PolygonReadiness = {
  ready?: boolean;
  chainReady?: boolean;
  verificationLevel?: "live_verified" | "configured_unverified" | "not_live_verified" | string;
  mode?: string;
  network?: string;
  autoTokenize?: boolean;
  useLocalMinter?: boolean;
  chainId?: string | null;
  executor?: { configured?: boolean; liveVerified?: boolean; reason?: string; url?: string | null; secretConfigured?: boolean };
  contract?: { address?: string | null; deployed?: boolean };
  minter?: { address?: string | null; configured?: boolean; balancePol?: number | null };
  recipient?: { address?: string | null; balancePol?: number | null };
  checks?: ReadinessCheck[];
};

const FILTERS: Array<{ key: StatusFilter; label: string }> = [
  { key: "all", label: "Todos" },
  { key: "pending", label: "En cola" },
  { key: "processing", label: "Procesando" },
  { key: "failed", label: "Con error" },
  { key: "anchored", label: "Confirmados" },
  { key: "simulated", label: "Simulados" },
  { key: "blocked", label: "Bloqueados" },
];

async function parseJsonSafe(response: Response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { ok: false, reason: "invalid_json", raw: text };
  }
}

function shorten(value: string | null | undefined, start = 10, end = 8) {
  const normalized = String(value || "").trim();
  if (!normalized) return "-";
  if (normalized.length <= start + end + 3) return normalized;
  return `${normalized.slice(0, start)}...${normalized.slice(-end)}`;
}

function formatDate(value?: string | null) {
  if (!value) return "Sin procesar";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin procesar";
  return date.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", hour12: false, timeZone: "America/Argentina/Buenos_Aires" });
}

const TOKENIZATION_ERROR_LABEL: Record<string, string> = {
  tokenization_historical_anchor_scope_unverified: "Emisión anterior sin vínculo verificado con esta unidad: queda en revisión y no se reintenta sola.",
  tokenization_anchor_evidence_not_verified: "La evidencia del anclaje todavía no está verificada.",
  tokenization_asset_identity_mismatch: "La identidad del producto no coincide con la solicitud.",
  tokenization_auto_opt_in_required: "Falta habilitar la emisión automática para esta empresa.",
  tokenization_auto_policy_not_authorized: "La política de emisión automática no está autorizada.",
  tokenization_commercial_scope_migration_required: "Falta actualizar el alcance comercial de la cuenta.",
  tokenization_disabled: "La emisión de certificados está desactivada.",
  tokenization_disabled_by_tenant_policy: "La empresa tiene desactivada la emisión de certificados.",
  tokenization_event_identity_incomplete: "La lectura no tiene todos los datos de identidad necesarios.",
  tokenization_event_time_identity_missing: "La lectura no tiene fecha verificable.",
  tokenization_execution_simulation_only: "Este entorno solo permite simular la emisión.",
  tokenization_execution_reconciliation_required: "Hay que conciliar el estado con la red antes de reintentar.",
  tokenization_execution_unavailable: "El emisor no está disponible en este momento.",
  tokenization_request_recipient_mismatch: "El destinatario del certificado no coincide.",
  tokenization_request_network_class_mismatch: "La red solicitada no coincide con la configurada.",
};
function tokenizationErrorLabel(code: string) {
  return TOKENIZATION_ERROR_LABEL[String(code).trim()] ?? "Requiere revisión técnica antes de emitir.";
}
function networkLabel(network?: string | null) {
  const value = String(network || "").trim().toLowerCase();
  if (!value) return "-";
  return ({ "polygon-amoy": "Polygon Amoy (red de prueba)", amoy: "Polygon Amoy (red de prueba)", polygon: "Polygon", "polygon-mainnet": "Polygon" } as Record<string, string>)[value] ?? String(network);
}

function polygonExplorerUrl(network?: string, txHash?: string | null) {
  if (!txHash) return null;
  const normalized = String(network || "").toLowerCase();
  if (normalized.includes("amoy")) return `https://amoy.polygonscan.com/tx/${encodeURIComponent(txHash)}`;
  if (normalized.includes("polygon")) return `https://polygonscan.com/tx/${encodeURIComponent(txHash)}`;
  return null;
}

function normalizeStatus(value: string): QueueStatus {
  const normalized = String(value || "").toLowerCase();
  if (["pending", "processing", "failed", "anchored", "simulated", "blocked"].includes(normalized)) return normalized as QueueStatus;
  return "pending";
}

function statusDescriptor(status: QueueStatus) {
  if (status === "anchored") return { label: "On-chain confirmado", tone: "emerald", icon: CheckCircle2 } as const;
  if (status === "simulated") return { label: "Simulación sin tx", tone: "violet", icon: FlaskConical } as const;
  if (status === "processing") return { label: "Procesando", tone: "cyan", icon: LoaderCircle } as const;
  if (status === "failed") return { label: "Requiere revisión", tone: "rose", icon: AlertTriangle } as const;
  if (status === "blocked") return { label: "Bloqueado por política", tone: "amber", icon: CircleOff } as const;
  return { label: "En cola", tone: "slate", icon: Clock3 } as const;
}

function statusClass(tone: ReturnType<typeof statusDescriptor>["tone"]) {
  if (tone === "emerald") return "border-emerald-300/25 bg-emerald-500/10 text-emerald-100";
  if (tone === "violet") return "border-violet-300/25 bg-violet-500/10 text-violet-100";
  if (tone === "cyan") return "border-cyan-300/25 bg-cyan-500/10 text-cyan-100";
  if (tone === "rose") return "border-rose-300/25 bg-rose-500/10 text-rose-100";
  if (tone === "amber") return "border-amber-300/25 bg-amber-500/10 text-amber-100";
  return "border-white/10 bg-white/[0.04] text-slate-200";
}

const CHECK_LABEL_ES: Record<string, string> = {
  mode: "Modo de emisión",
  auto_tokenize: "Emisión automática al escanear",
  uid_salt: "Protección de los UID",
  metadata: "Ficha pública del certificado",
  rpc_url: "Conexión a Polygon",
  rpc_live: "Conexión a Polygon en vivo",
  chain_id: "Red Polygon Amoy",
  contract_address: "Dirección del contrato",
  contract_code: "Contrato publicado en la red",
  default_recipient: "Billetera receptora",
  deploy_owner: "Dueño del contrato",
  minter_address: "Cuenta emisora autorizada",
  minter_key: "Clave de la cuenta emisora",
  minter_match: "Clave y cuenta emisora coinciden",
  minter_gas: "Saldo para comisiones",
  minter_or_executor: "Emisor configurado",
  executor: "Servicio emisor externo",
};

const CHECK_STATUS_ES: Record<string, string> = { pass: "OK", fail: "Falla", warn: "Revisar" };

function modeBadgeLabel(mode: string, polygonLive: boolean) {
  if (polygonLive) return "En vivo";
  if (mode === "simulated") return "Simulación";
  if (mode === "disabled" || mode === "off") return "Apagado";
  if (mode === "polygon") return "Sin verificar";
  return "Sin habilitar";
}

export function TokenizationQueuePanel({ canWrite = true, tenantSlug = "", technicalView = false, guide = null, photos = null }: { canWrite?: boolean; tenantSlug?: string; technicalView?: boolean; guide?: ReactNode; photos?: ReactNode }) {
  const [rows, setRows] = useState<TokenizationRow[]>([]);
  // Totales de toda la cola: no cambian al filtrar la lista.
  const [allRows, setAllRows] = useState<TokenizationRow[]>([]);
  const [pending, setPending] = useState(false);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [message, setMessage] = useState("Sincronizando estado operativo...");
  const [lastResponse, setLastResponse] = useState("{}");
  const [readiness, setReadiness] = useState<PolygonReadiness | null>(null);

  const load = useCallback(async () => {
    setPending(true);
    try {
      const query = new URLSearchParams({ limit: "120" });
      if (tenantSlug) query.set("tenant", tenantSlug);
      if (statusFilter !== "all") query.set("status", statusFilter);
      const response = await fetch(`/api/admin/tokenization/requests?${query.toString()}`, { cache: "no-store" });
      const data = await parseJsonSafe(response);
      setLastResponse(JSON.stringify(data, null, 2));
      if (!response.ok || data?.ok === false) throw new Error(String(data?.reason || "No se pudo cargar la cola"));
      const nextRows = Array.isArray(data.rows) ? data.rows as TokenizationRow[] : [];
      setRows(nextRows);
      if (statusFilter === "all") setAllRows(nextRows);
      else {
        query.delete("status");
        const totals = await fetch(`/api/admin/tokenization/requests?${query.toString()}`, { cache: "no-store" });
        const totalsData = await parseJsonSafe(totals);
        if (totals.ok && Array.isArray(totalsData?.rows)) setAllRows(totalsData.rows as TokenizationRow[]);
      }
      setMessage(`${nextRows.length} solicitudes visibles en el alcance actual.`);
    } catch (error) {
      setRows([]);
      setMessage(error instanceof Error ? error.message : "No se pudo cargar la cola");
    } finally {
      setPending(false);
    }
  }, [statusFilter, tenantSlug]);

  const loadReadiness = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/polygon/wallet", { cache: "no-store" });
      const data = await parseJsonSafe(response);
      if (!response.ok || data?.ok === false) throw new Error(String(data?.reason || "readiness_failed"));
      setReadiness(data as PolygonReadiness);
    } catch {
      setReadiness(null);
    }
  }, []);

  async function processRequest(requestId: string) {
    setPending(true);
    setActiveRequestId(requestId);
    setMessage(`Procesando ${requestId.slice(0, 8)}...`);
    try {
      const response = await fetch("/api/admin/tokenization/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ request_id: requestId }),
      });
      const data = await parseJsonSafe(response);
      setLastResponse(JSON.stringify(data, null, 2));
      if (!response.ok || data?.ok === false) throw new Error(String(data?.reason || "No se pudo procesar la solicitud"));
      await Promise.all([load(), loadReadiness()]);
      setMessage(data.status === "simulated"
        ? "Simulación completada sin crear transacción ni token."
        : "Recibo Polygon confirmado y asociado al registro digital del producto.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo procesar la solicitud");
    } finally {
      setPending(false);
      setActiveRequestId(null);
    }
  }

  useEffect(() => {
    void Promise.all([load(), loadReadiness()]);
  }, [load, loadReadiness]);

  const counters = useMemo(() => {
    const counts: Record<QueueStatus | "total", number> = {
      total: allRows.length,
      pending: 0,
      processing: 0,
      failed: 0,
      anchored: 0,
      simulated: 0,
      blocked: 0,
    };
    allRows.forEach((row) => { counts[normalizeStatus(row.status)] += 1; });
    return counts;
  }, [allRows]);
  const flowBranches: ReadFlowBranch[] = [
    { id: counters.pending ? "pending" : "processing", label: "En cola", value: counters.pending + counters.processing, detail: "Solicitudes que esperan turno o se están procesando ahora.", color: "#06b6d4" },
    { id: "anchored", label: "Confirmados", value: counters.anchored, detail: "Con recibo confirmado en la red. Es el único estado que equivale a un certificado emitido.", color: "#10b981" },
    { id: "simulated", label: "Simulados", value: counters.simulated, detail: "Ensayos internos: no crearon transacción ni certificado.", color: "#8b5cf6" },
    { id: "failed", label: "Con error", value: counters.failed, detail: "Necesitan que alguien las revise antes de reintentar.", color: "#ef4444" },
    { id: "blocked", label: "Bloqueados", value: counters.blocked, detail: "La política de la empresa o de la red no permite emitirlas.", color: "#f59e0b" },
  ];

  const mode = String(readiness?.mode || "unavailable").toLowerCase();
  const polygonLive = mode === "polygon"
    && readiness?.chainReady === true
    && readiness?.verificationLevel === "live_verified"
    && (readiness?.executor?.configured !== true || readiness.executor.liveVerified === true);
  const simulationMode = mode === "simulated";
  const disabledMode = mode === "disabled" || mode === "off";
  const actionAllowed = canWrite && !disabledMode && (simulationMode || polygonLive);
  const modeLabel = polygonLive ? "Polygon Amoy verificado en vivo" : simulationMode ? "Simulación explícita" : disabledMode ? "Certificados desactivados" : mode === "polygon" ? "Polygon configurado, sin verificar" : "Red todavía no habilitada";
  const modeBody = polygonLive
    ? "La última verificación confirmó la red Amoy, el contrato, la cuenta emisora y el saldo para comisiones. Cada emisión igual exige recibo y evidencia."
    : simulationMode
      ? "Sirve para ensayar la operación. Guarda una referencia interna, pero no crea transacción, certificado ni enlace al explorador."
      : disabledMode
        ? "Está apagado a propósito. Ninguna solicitud figura como registrada en blockchain hasta que nexID habilite un modo."
        : `Podés ver la cola; las acciones se habilitan cuando nexID verifique la red en vivo${technicalView && readiness?.executor?.reason ? ` (${readiness.executor.reason})` : ""}.`;

  return (
    <SectionTabs label="Secciones de certificados" tabs={[
      { id: "solicitudes", label: "Solicitudes", count: counters.total || undefined, content: <>
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-200">Cola de tu empresa</p>
            <h2 className="mt-1 text-xl font-black text-white">Solicitudes y recibos</h2>
            <p className="mt-1 text-sm text-slate-400">{message}</p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => void Promise.all([load(), loadReadiness()])}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-black text-slate-100 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${pending ? "animate-spin" : ""}`} aria-hidden="true" />
            Actualizar
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 xl:grid-cols-6">
          <QueueCounter label="Total" value={counters.total} />
          <QueueCounter label="En cola" value={counters.pending + counters.processing} />
          <QueueCounter label="Confirmados" value={counters.anchored} tone="emerald" />
          <QueueCounter label="Simulados" value={counters.simulated} tone="violet" />
          <QueueCounter label="Con error" value={counters.failed} tone="rose" />
          <QueueCounter label="Bloqueados" value={counters.blocked} tone="amber" />
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar solicitudes">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={statusFilter === item.key}
              className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition ${statusFilter === item.key ? "border-cyan-300/35 bg-cyan-500/10 text-cyan-100" : "border-white/10 bg-transparent text-slate-400 hover:text-white"}`}
              onClick={() => setStatusFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <ReadFlowDiagram total={counters.total} branches={flowBranches} unit={["solicitud", "solicitudes"]} action="Ver estas solicitudes" hint="Pasá el mouse para ver qué significa cada estado, o tocá uno para filtrar la lista." onOpen={(id) => setStatusFilter(id as StatusFilter)} />
        <div tabIndex={0} role="region" aria-label="Solicitudes de certificado" className="max-h-[min(36rem,70dvh)] divide-y divide-white/10 overflow-y-auto rounded-lg border border-white/10 bg-slate-950/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500">
          {rows.map((row) => (
            <QueueRow
              key={row.id}
              row={row}
              canProcess={actionAllowed}
              pending={pending && activeRequestId === row.id}
              runtimeMode={mode}
              onProcess={processRequest}
            />
          ))}
          {!rows.length ? (
            <div className="grid min-h-36 place-items-center p-6 text-center">
              <div>
                <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-200" aria-hidden="true" />
                <p className="mt-3 text-sm font-black text-white">No hay solicitudes en este filtro</p>
                <p className="mt-1 text-xs text-slate-400">Cambiá el filtro o generá una solicitud desde un tap elegible.</p>
              </div>
            </div>
          ) : null}
        </div>
        </div>

        {!canWrite ? (
          <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-100">Tu perfil puede auditar la cola, pero no ejecutar mint ni simulaciones.</p>
        ) : null}
        {canWrite && !actionAllowed ? (
          <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-100">Las acciones están cerradas hasta que nexID habilite el modo simulación o verifique Polygon Amoy por completo.</p>
        ) : null}
      </Card>
      </> },
      { id: "red", label: "Estado de la red", content: <>
      <Card className="overflow-hidden p-0">
        <div className="grid gap-0 xl:grid-cols-[1.1fr_.9fr]">
          <div className="border-b border-white/10 p-5 xl:border-b-0 xl:border-r">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-cyan-200">Estado de la red</p>
                <h2 className="mt-1 text-2xl font-black text-white">{modeLabel}</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{modeBody}</p>
              </div>
              <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[0.12em] ${polygonLive ? "border-emerald-300/25 bg-emerald-500/10 text-emerald-100" : simulationMode ? "border-violet-300/25 bg-violet-500/10 text-violet-100" : "border-amber-300/25 bg-amber-500/10 text-amber-100"}`}>
                <span className={`h-2 w-2 rounded-full ${polygonLive ? "bg-emerald-300" : simulationMode ? "bg-violet-300" : "bg-amber-300"}`} />
                {modeBadgeLabel(mode, polygonLive)}
              </span>
            </div>

            <div className="mt-5 grid gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 sm:grid-cols-4">
              <RuntimeMetric label="Red" value={polygonLive ? "Amoy 80002" : simulationMode ? "Sin blockchain" : "No activa"} />
              <RuntimeMetric label="Contrato" value={readiness?.contract?.deployed ? "Verificado" : readiness?.contract?.address ? "Sin bytecode" : "No configurado"} />
              <RuntimeMetric label="Emisor" value={readiness?.executor?.liveVerified ? "Verificado" : readiness?.executor?.configured ? "Sin verificar" : readiness?.useLocalMinter ? "Local" : "No configurado"} />
              <RuntimeMetric label="Comisiones" value={typeof readiness?.minter?.balancePol === "number" ? `${readiness.minter.balancePol.toFixed(4)} POL` : "No informado"} />
            </div>
          </div>

          <div className="p-5">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-emerald-200">Cómo funciona</p>
            <div className="mt-3 space-y-3">
              <FlowRule icon={Fingerprint} title="nexID decide elegibilidad" body="Mensaje NFC válido según política, empresa, lote, titularidad digital y canal." />
              <FlowRule icon={ShieldCheck} title="IOTA conserva evidencia" body="Guarda la huella (hash) de cada hito para auditoría; no representa propiedad." />
              <FlowRule icon={Boxes} title="Polygon registra el certificado digital" body="Esta cola puede ejecutar mint con recibo verificable. Las transferencias quedan como solicitud hasta incorporar executor, recibo y verificación ownerOf; no acredita propiedad física." />
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-emerald-200">Chequeo técnico</p>
            <h2 className="mt-1 text-xl font-black text-white">Controles antes de operar</h2>
          </div>
          <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.12em] text-slate-300">sin datos secretos</span>
        </div>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {(readiness?.checks || []).map((item) => <ReadinessRow key={item.key} item={item} showDetail={technicalView} />)}
          {!readiness ? <p className="rounded-lg border border-rose-300/20 bg-rose-500/10 p-3 text-xs text-rose-100">No se pudo consultar el estado de la red. Las acciones siguen cerradas.</p> : null}
        </div>

        {technicalView ? (
          <details className="mt-4 rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-slate-300">
            <summary className="cursor-pointer font-black text-slate-100">Respuesta técnica de la última operación</summary>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-white/10 bg-black/30 p-3 text-[11px] leading-5">{lastResponse}</pre>
          </details>
        ) : null}
      </Card>
      </> },
      ...(photos ? [{ id: "fotos", label: "Fotos y ficha", content: photos }] : []),
      ...(guide ? [{ id: "como-funciona", label: "Cómo funciona", content: guide }] : []),
    ]} />
  );
}

function RuntimeMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 bg-slate-950/75 p-3">
      <span className="text-[11px] font-black uppercase tracking-[0.13em] text-slate-500">{label}</span>
      <strong className="mt-1 block break-words text-xs text-white">{value}</strong>
    </div>
  );
}

function FlowRule({ icon: Icon, title, body }: { icon: typeof Fingerprint; title: string; body: string }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-cyan-100"><Icon className="h-4 w-4" aria-hidden="true" /></span>
      <div>
        <b className="block text-sm text-white">{title}</b>
        <p className="mt-0.5 text-xs leading-5 text-slate-400">{body}</p>
      </div>
    </div>
  );
}

function QueueCounter({ label, value, tone = "slate" }: { label: string; value: number; tone?: "slate" | "emerald" | "violet" | "rose" | "amber" }) {
  const toneClass = tone === "emerald" ? "text-emerald-200" : tone === "violet" ? "text-violet-200" : tone === "rose" ? "text-rose-200" : tone === "amber" ? "text-amber-200" : "text-white";
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
      <strong className={`block text-xl ${toneClass}`}>{value}</strong>
      <span className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">{label}</span>
    </div>
  );
}

function QueueRow({
  row,
  canProcess,
  pending,
  runtimeMode,
  onProcess,
}: {
  row: TokenizationRow;
  canProcess: boolean;
  pending: boolean;
  runtimeMode: string;
  onProcess: (requestId: string) => Promise<void>;
}) {
  const status = normalizeStatus(row.status);
  const descriptor = statusDescriptor(status);
  const StatusIcon = descriptor.icon;
  const explorerUrl = status === "anchored" ? polygonExplorerUrl(row.network, row.tx_hash) : null;
  const actionable = !["anchored", "processing"].includes(status);
  const actionLabel = status === "failed" ? "Reintentar" : status === "simulated" && runtimeMode === "polygon" ? "Promover a Polygon" : runtimeMode === "simulated" ? "Simular" : "Emitir en Polygon";

  return (
    <article className="grid min-w-0 gap-4 p-4 md:grid-cols-2 md:items-start 2xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_auto] 2xl:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-black uppercase tracking-[0.11em] ${statusClass(descriptor.tone)}`}>
            <StatusIcon className={`h-3.5 w-3.5 ${status === "processing" || pending ? "animate-spin" : ""}`} aria-hidden="true" />
            {descriptor.label}
          </span>
          <span className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">{row.tenant_slug || "tenant"}</span>
        </div>
        <h3 className="mt-2 break-words text-sm font-black text-white">Lote {row.bid || "sin BID"}</h3>
        <p className="mt-1 break-all font-mono text-[11px] text-slate-400">UID {shorten(row.uid_hex, 8, 6)} · Request {shorten(row.id, 8, 6)}</p>
      </div>

      <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <dt className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">Red</dt>
          <dd className="mt-1 break-words font-semibold text-slate-200">{status === "simulated" ? "Sin blockchain" : networkLabel(row.network)}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">Intentos</dt>
          <dd className="mt-1 font-semibold text-slate-200">{Number(row.attempt_count || 0)}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">Token ID</dt>
          <dd className="mt-1 break-all font-mono text-[11px] text-slate-300">{status === "simulated" ? "No creado" : shorten(row.token_id, 8, 6)}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">Procesado</dt>
          <dd className="mt-1 text-slate-300">{formatDate(row.processed_at)}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-2 empty:hidden md:col-span-2 2xl:col-span-1 2xl:justify-end">
        {explorerUrl ? (
          <a href={explorerUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-emerald-300/25 bg-emerald-500/10 px-3 text-xs font-black text-emerald-100">
            Explorer <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : null}
        {actionable ? (
          <button
            type="button"
            disabled={!canProcess || pending}
            onClick={() => void onProcess(row.id)}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-cyan-300/30 bg-cyan-500/10 px-3 text-xs font-black text-cyan-100 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {status === "failed" ? <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
            {pending ? "Procesando" : actionLabel}
          </button>
        ) : null}
        {status === "anchored" && !explorerUrl ? (
          <span className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-amber-300/20 bg-amber-500/10 px-3 text-xs font-black text-amber-100">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Falta explorer
          </span>
        ) : null}
      </div>

      {row.last_error ? <p className="min-w-0 break-words text-xs leading-5 text-amber-100 lg:col-span-3">{tokenizationErrorLabel(row.last_error)} <span className="font-mono text-[11px] text-slate-500">({row.last_error})</span></p> : null}
      {status === "simulated" && row.external_ref ? <p className="min-w-0 break-all font-mono text-[11px] text-violet-200 lg:col-span-3">Referencia interna: {row.external_ref}</p> : null}
    </article>
  );
}

function ReadinessRow({ item, showDetail = false }: { item: ReadinessCheck; showDetail?: boolean }) {
  const Icon = item.status === "pass" ? CheckCircle2 : item.status === "fail" ? AlertTriangle : Clock3;
  const classes = item.status === "pass"
    ? "border-emerald-300/20 bg-emerald-500/[0.07] text-emerald-100"
    : item.status === "fail"
      ? "border-rose-300/20 bg-rose-500/[0.07] text-rose-100"
      : "border-amber-300/20 bg-amber-500/[0.07] text-amber-100";
  return (
    <div className={`grid grid-cols-[auto_1fr_auto] items-start gap-3 rounded-lg border p-3 ${classes}`}>
      <Icon className="mt-0.5 h-4 w-4" aria-hidden="true" />
      <div className="min-w-0">
        <b className="block text-xs text-white">{CHECK_LABEL_ES[item.key] || item.label}</b>
        {showDetail && item.detail ? <p className="mt-1 break-words text-[11px] leading-5 opacity-75">{item.detail}</p> : null}
      </div>
      <span className="text-[11px] font-black uppercase tracking-[0.12em]">{CHECK_STATUS_ES[item.status] || "Pendiente"}</span>
    </div>
  );
}
