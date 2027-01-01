"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Boxes, CheckCircle2, Clock3, Fingerprint, ShieldCheck } from "lucide-react";
import { Card } from "@product/ui";
import type { ChainCheck } from "../lib/certificate-status";
import { CertificatesBoard, type CertificateRequest, type IssuanceState } from "./certificates-board";
import { SectionTabs } from "./section-tabs";

type ReadinessCheck = {
  key: string;
  label: string;
  status: "pass" | "warn" | "fail";
  detail?: string;
};

type PolygonReadiness = {
  scope?: "tenant" | string;
  starting?: boolean;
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

async function parseJsonSafe(response: Response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { ok: false, reason: "invalid_json", raw: text };
  }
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
  tokenization_issuer_paused: "La emisión está en pausa. El pedido sigue guardado y se puede emitir más adelante.",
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
  tenant_capability: "Emisión de certificados nuevos",
};

const CHECK_STATUS_ES: Record<string, string> = { pass: "OK", fail: "Falla", warn: "Revisar" };

const WAKE_LIMIT = 15;

function modeBadgeLabel(mode: string, polygonLive: boolean) {
  if (polygonLive) return "En vivo";
  if (mode === "simulated") return "Simulación";
  if (mode === "disabled" || mode === "off") return "Apagado";
  if (mode === "polygon") return "En pausa";
  return "Sin habilitar";
}

/** Por qué el emisor no responde, con el próximo paso. Sólo lo ve nexID. */
function issuerReason(reason?: string) {
  const code = String(reason || "");
  const http = /^executor_readiness_http_(\d{3})$/.exec(code)?.[1];
  if (http && Number(http) >= 500) return `El servicio emisor responde con error ${http}. Revisá en Google Cloud que el proyecto tenga la facturación activa y mirá los registros del servicio.`;
  if (http) return `El servicio emisor rechaza la consulta (${http}). Revisá que la clave compartida sea la misma en los dos lados.`;
  if (code === "executor_readiness_timeout") return "El servicio emisor tarda demasiado en responder.";
  if (code === "executor_readiness_unverified") return "El servicio emisor responde, pero falta el contrato, el permiso de la cuenta emisora o el saldo para comisiones.";
  if (code === "executor_not_configured") return "No hay un servicio emisor configurado.";
  return "El servicio emisor no está disponible.";
}

export function TokenizationQueuePanel({ canWrite = true, tenantSlug = "", technicalView = false, guide = null, photos = null }: { canWrite?: boolean; tenantSlug?: string; technicalView?: boolean; guide?: ReactNode; photos?: ReactNode }) {
  // Toda la cola de la empresa: los filtros del tablero nunca cambian los totales.
  const [allRows, setAllRows] = useState<CertificateRequest[]>([]);
  const [checks, setChecks] = useState<ChainCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "good" | "warn"; text: string } | null>(null);
  const [lastResponse, setLastResponse] = useState("{}");
  const [readiness, setReadiness] = useState<PolygonReadiness | null>(null);
  const [readinessChecked, setReadinessChecked] = useState(false);
  const [wakeTries, setWakeTries] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const scope = new URLSearchParams(tenantSlug ? { tenant: tenantSlug } : {});
    let rows: CertificateRequest[] = [];
    try {
      const response = await fetch(`/api/admin/tokenization/requests?limit=120&${scope}`, { cache: "no-store" });
      const data = await parseJsonSafe(response);
      setLastResponse(JSON.stringify(data, null, 2));
      if (!response.ok || data?.ok === false) throw new Error(String(data?.reason || "unavailable"));
      rows = Array.isArray(data.rows) ? data.rows as CertificateRequest[] : [];
      setAllRows(rows);
    } catch {
      setError("La consulta no respondió. Tus certificados no cambiaron: probá de nuevo en un momento.");
    } finally {
      setLoading(false);
    }
    // La red se lee aparte: si tarda, la lista ya está a la vista.
    if (!rows.some((row) => row.token_id)) { setChecks([]); return; }
    setChecking(true);
    try {
      const response = await fetch(`/api/admin/tokenization/chain-check?${scope}`, { cache: "no-store" });
      const data = await parseJsonSafe(response);
      setChecks(response.ok && Array.isArray(data?.checks) ? data.checks as ChainCheck[] : []);
    } catch {
      setChecks([]);
    } finally {
      setChecking(false);
    }
  }, [tenantSlug]);

  const loadReadiness = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/polygon/wallet", { cache: "no-store" });
      const data = await parseJsonSafe(response);
      if (!response.ok || data?.ok === false) throw new Error(String(data?.reason || "readiness_failed"));
      setReadiness(data as PolygonReadiness);
    } catch {
      setReadiness(null);
    } finally {
      setReadinessChecked(true);
    }
  }, []);

  async function processRequest(requestId: string) {
    setActiveRequestId(requestId);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/tokenization/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ request_id: requestId }),
      });
      const data = await parseJsonSafe(response);
      setLastResponse(JSON.stringify(data, null, 2));
      if (!response.ok || data?.ok === false) throw new Error(tokenizationErrorLabel(String(data?.reason || "")));
      setNotice({ tone: "good", text: data.status === "simulated" ? "Simulación completada: no se creó transacción ni certificado." : "Listo: el recibo de Polygon quedó confirmado y asociado al producto." });
    } catch (failure) {
      setNotice({ tone: "warn", text: failure instanceof Error ? failure.message : "No se pudo procesar el pedido." });
    } finally {
      setActiveRequestId(null);
      void Promise.all([load(), loadReadiness()]);
    }
  }

  useEffect(() => {
    void Promise.all([load(), loadReadiness()]);
  }, [load, loadReadiness]);

  const mode = String(readiness?.mode || "unavailable").toLowerCase();
  // La empresa recibe sólo si puede emitir o no; los datos del contrato y del emisor los administra nexID.
  const managed = readiness?.scope === "tenant";
  const polygonLive = mode === "polygon"
    && readiness?.chainReady === true
    && readiness?.verificationLevel === (managed ? "tenant_capability_verified" : "live_verified")
    && (readiness?.executor?.configured !== true || readiness.executor.liveVerified === true);
  const simulationMode = mode === "simulated";
  const disabledMode = mode === "disabled" || mode === "off";
  // El emisor se apaga cuando nadie lo usa y tarda en arrancar: se vuelve a preguntar solo, hasta dos minutos.
  const starting = mode === "polygon" && !polygonLive && wakeTries < WAKE_LIMIT && (readiness?.starting === true || /^executor_readiness_(?:timeout|http_503|http_429)$/.test(String(readiness?.executor?.reason || "")));
  useEffect(() => {
    if (!starting) return;
    const timer = setTimeout(() => { setWakeTries((tries) => tries + 1); void loadReadiness(); }, 8_000);
    return () => clearTimeout(timer);
  }, [starting, wakeTries, loadReadiness]);
  const issuance: IssuanceState = !readinessChecked ? "checking" : polygonLive ? "live" : starting ? "starting" : simulationMode ? "simulation" : disabledMode ? "off" : "paused";
  const modeLabel = polygonLive ? "Emisión activa en Polygon Amoy" : simulationMode ? "Simulación explícita" : disabledMode ? "Certificados desactivados" : starting ? "Encendiendo la emisión" : mode === "polygon" ? "Emisión en pausa" : "Red todavía no habilitada";
  const modeBody = polygonLive
    ? "La última verificación confirmó la red de prueba Amoy, el contrato, la cuenta emisora y el saldo para comisiones. Cada emisión igual exige recibo y evidencia."
    : simulationMode
      ? "Sirve para ensayar la operación. Guarda una referencia interna, pero no crea transacción, certificado ni enlace al explorador."
      : disabledMode
        ? "Está apagado a propósito. Ninguna solicitud figura como registrada en blockchain hasta que nexID habilite un modo."
        : starting
          ? "El servicio descansa cuando nadie lo usa. Lo estamos despertando: puede tardar hasta un minuto y esta pantalla se actualiza sola."
        : `Los certificados que ya emitiste siguen en la red y se pueden comprobar. Los pedidos nuevos quedan guardados y se emiten cuando nexID reactive el servicio.${technicalView ? ` ${issuerReason(readiness?.executor?.reason)}` : ""}`;

  return (
    <SectionTabs label="Secciones de certificados" tabs={[
      { id: "solicitudes", label: "Certificados", count: allRows.length || undefined, content: <>
      {notice ? <p role="status" className={`rounded-xl border px-4 py-3 text-sm font-semibold ${notice.tone === "good" ? "border-emerald-300/25 bg-emerald-500/10 text-emerald-100" : "border-amber-300/25 bg-amber-500/10 text-amber-100"}`}>{notice.text}</p> : null}
      <CertificatesBoard
        rows={allRows}
        checks={checks}
        checking={checking}
        issuance={issuance}
        loading={loading}
        error={error}
        busyId={activeRequestId}
        canWrite={canWrite}
        formatDate={formatDate}
        networkLabel={networkLabel}
        explorerUrl={polygonExplorerUrl}
        errorLabel={tokenizationErrorLabel}
        onRefresh={() => { setWakeTries(0); void Promise.all([load(), loadReadiness()]); }}
        onIssue={(id) => void processRequest(id)}
      />
      {!canWrite ? <p className="rounded-lg border border-amber-300/20 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-100">Tu perfil puede ver y comprobar certificados, pero no emitirlos.</p> : null}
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
                {starting ? "Encendiendo" : modeBadgeLabel(mode, polygonLive)}
              </span>
            </div>

            <div className="mt-5 grid gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 sm:grid-cols-4">
              <RuntimeMetric label="Red" value={simulationMode ? "Sin blockchain" : mode === "polygon" ? "Polygon Amoy (prueba)" : "No activa"} />
              <RuntimeMetric label="Contrato" value={managed ? "Lo administra nexID" : readiness?.contract?.deployed ? "Verificado" : readiness?.contract?.address ? "Sin verificar" : "No configurado"} />
              <RuntimeMetric label="Emisor" value={managed ? (polygonLive ? "Activo" : starting ? "Encendiendo" : "En pausa") : readiness?.executor?.liveVerified ? "Verificado" : readiness?.executor?.configured ? "No responde" : readiness?.useLocalMinter ? "Local" : "No configurado"} />
              <RuntimeMetric label="Comisiones" value={managed ? "Sin costo en la red de prueba" : typeof readiness?.minter?.balancePol === "number" ? `${readiness.minter.balancePol.toFixed(4)} POL` : "No informado"} />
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
          {(readiness?.checks || []).map((item) => <ReadinessRow key={item.key} item={item} showDetail={technicalView} starting={starting} />)}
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

function ReadinessRow({ item, showDetail = false, starting = false }: { item: ReadinessCheck; showDetail?: boolean; starting?: boolean }) {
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
      <span className="text-[11px] font-black uppercase tracking-[0.12em]">{item.key === "tenant_capability" && item.status === "fail" ? (starting ? "Encendiendo" : "En pausa") : CHECK_STATUS_ES[item.status] || "Pendiente"}</span>
    </div>
  );
}
