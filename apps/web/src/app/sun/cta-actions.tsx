"use client";

import { useEffect, useRef, useState } from "react";
import { isSecurePostTapActionAllowed, type SecurePostTapActionKey } from "./post-tap-policy";
import { selectSunTruthCopy, SUN_DEMO_COPY } from "./sun-truth-copy";
import { authStartErrorMessage, consumerDeliveryMessage } from "../login/consumer-login-delivery";
import { requestConsumerJson } from "../../lib/consumer-request";

type TapState = "valid" | "opened" | "manual_opened" | "blocked";
type RightsPolicy = {
  conditionState?: string | null;
  claimMode?: string | null;
  tokenizationPolicy?: string | null;
  marketplaceMode?: string | null;
  requirements?: string[];
  consumerCopy?: string | null;
  recommendedNextStep?: string | null;
};
import type { ReportNavigation } from "./report-problem-model";

type Props = { reportNavigation: ReportNavigation; bid: string; uid?: string; eventId?: string; freshToken?: string; canExecute?: boolean; tapState?: TapState; rightsPolicy?: RightsPolicy; allowedActions?: string[]; blockedActions?: string[]; isDemoPreview?: boolean };
type ActionState = "idle" | "loading" | "success" | "error";
type ActionKey = SecurePostTapActionKey;
type CallResponse = {
  ok?: boolean;
  authenticated?: boolean;
  reason?: string;
  error?: string;
  code?: string;
  mode?: string;
  deliveryChannel?: string;
  delivery?: { channel?: string; status?: string };
  secondaryDelivery?: { channel?: string; status?: string };
  ttlMinutes?: number;
  next_step?: string;
  status?: string | null;
  request_status?: string | null;
  provenance?: string | { mode?: string | null; status?: string | null } | null;
  warranty?: { status?: string | null } | null;
  ticket?: { id?: string | number | null; status?: string | null; tenant_assigned?: boolean | null } | null;
  consumer?: Record<string, unknown>;
  ownership?: { status?: string | null } | null;
  ownership_status?: string | null;
  anchor?: { ok?: boolean; status?: string; tx_hash?: string | null; token_id?: string | null; reason?: string | null; next_attempt_at?: string | null } | null;
  tokenization_request?: { status?: string | null; tx_hash?: string | null; token_id?: string | null; next_attempt_at?: string | null; last_error?: string | null } | null;
  mint_ok?: boolean;
  tokenization_status?: string | null;
  tokenization_error?: string | null;
  tx_hash?: string | null;
  token_id?: string | null;
  next_attempt_at?: string | null;
  explainer?: string | null;
  _httpStatus?: number;
  _httpOk?: boolean;
  _traceId?: string | null;
};
type ReceiptOcrUiState = {
  mode: "live_confirmed" | "demo_mock" | "unavailable";
  confirmed: boolean;
  provider: string | null;
  model: string | null;
  score: number;
  extractionReady: boolean;
  authorizationConfirmed: boolean;
  message: string;
};
type LastRequest = { path: string; method: "POST" | "GET"; actionKey: ActionKey };
type ProvenanceResponse = {
  ok?: boolean;
  reason?: string;
  ownership?: Record<string, unknown>;
  ledger?: Record<string, unknown>;
  timeline?: Array<{ stage?: string; status?: string; at?: string | null }>;
  commercial_signals?: Record<string, unknown>;
};
const SECURITY_GATED_ACTIONS = new Set<ActionKey>(["claimOwnership", "registerWarranty", "tokenization"]);

function normalizeUnknownError(error: unknown) {
  if (error instanceof Error && error.message.trim()) return error.message;
  return "No se pudo completar la acción por un problema de conexión. Reintentá en unos segundos.";
}

function normalizeClaimAuthError(error: unknown) {
  const message = normalizeUnknownError(error);
  if (message.includes("email_contact_required")) return "Usa un email valido para recibir el codigo por este canal.";
  if (message.includes("phone_contact_required")) return "Usa un celular con codigo de pais para recibir el codigo por este canal.";
  if (["invalid", "mismatch", "invalid_code", "contact_and_code_required"].includes(message)) return "El codigo no coincide. Revisa el mensaje mas reciente e intenta de nuevo.";
  if (message === "expired") return "El codigo vencio. Usa la opcion de pedir un nuevo codigo.";
  if (message === "locked") return "Este codigo alcanzo el limite de intentos. Espera antes de solicitar otro.";
  const knownMessage = authStartErrorMessage(message);
  return knownMessage === authStartErrorMessage(undefined) ? "No pudimos confirmar este paso. Conservamos tus datos; intenta de nuevo." : knownMessage;
}

function labelPolicy(value?: string | null) {
  const raw = String(value || "").replace(/_/g, " ").trim();
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : "No configurado";
}

async function call(path: string, method: "POST" | "GET", payload: Record<string, unknown> | null): Promise<CallResponse> {
  if (method === "POST" && ["/api/consumer/auth/start", "/api/consumer/auth/verify"].includes(path)) {
    const result = await requestConsumerJson(path, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload || {}) });
    if (result.status !== "received") throw new Error("consumer_auth_unavailable");
    return { ...result.payload, _httpStatus: result.httpStatus, _httpOk: result.ok } as CallResponse;
  }
  const url = new URL(path, window.location.origin);
  if (method === "GET" && payload) {
    Object.entries(payload).forEach(([key, value]) => {
      if (value == null || value === "") return;
      url.searchParams.set(key, String(value));
    });
  }
  const res = await fetch(url.toString(), {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: method === "POST" ? JSON.stringify(payload || {}) : undefined,
  });
  const parsed = await res.json().catch(() => ({ ok: false, reason: "invalid json" }));
  return {
    ...(parsed as Record<string, unknown>),
    _httpStatus: res.status,
    _httpOk: res.ok,
    _traceId: res.headers.get("x-nexid-trace-id"),
  };
}

function roundApproximateCoordinate(value: number) {
  return Math.round(value * 1000) / 1000;
}

async function getClientMetadata(shareApproximateLocation: boolean) {
  let lat: number | null = null;
  let lng: number | null = null;
  let acc: number | null = null;

  try {
    if (shareApproximateLocation && typeof window !== "undefined" && window.navigator && window.navigator.geolocation) {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        window.navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 4000,
          maximumAge: 5 * 60 * 1000,
        });
      });
      lat = roundApproximateCoordinate(position.coords.latitude);
      lng = roundApproximateCoordinate(position.coords.longitude);
      acc = Math.max(150, Math.round(position.coords.accuracy || 150));
    }
  } catch (error) {
    console.warn("Geolocation gathering failed or denied", error);
  }

  const fingerprint = {
    language: typeof navigator !== "undefined" ? navigator.language : "",
    platform: typeof navigator !== "undefined" ? (navigator as any).platform || "" : "",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    screenWidth: typeof window !== "undefined" ? window.screen?.width || 0 : 0,
    screenHeight: typeof window !== "undefined" ? window.screen?.height || 0 : 0,
    touchPoints: typeof navigator !== "undefined" ? navigator.maxTouchPoints || 0 : 0,
  };

  return {
    latitude: lat,
    longitude: lng,
    accuracy: acc,
    locationConsent: shareApproximateLocation,
    geoPrecision: shareApproximateLocation ? "approximate" : "not_requested",
    screenSize: {
      width: typeof window !== "undefined" ? window.innerWidth || 0 : 0,
      height: typeof window !== "undefined" ? window.innerHeight || 0 : 0,
    },
    deviceFingerprint: fingerprint,
  };
}

export function CtaActions({ reportNavigation, bid, uid = "", eventId = "", freshToken = "", canExecute = true, tapState = "valid", rightsPolicy, allowedActions = [], blockedActions = [], isDemoPreview = false }: Props) {
  const [status, setStatus] = useState<string>("");
  const [pending, setPending] = useState(false);
  const [actionStates, setActionStates] = useState<Record<ActionKey, ActionState>>({
    claimOwnership: "idle",
    registerWarranty: "idle",
    provenance: "idle",
    tokenization: "idle",
    report: "idle",
  });
  const [actionError, setActionError] = useState<string>("");
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [leadEmail, setLeadEmail] = useState("");
  const [leadSaved, setLeadSaved] = useState(false);
  const leadIntent = "tokenization_optional";
  const [provenance, setProvenance] = useState<ProvenanceResponse | null>(null);
  const [lastActionMessage, setLastActionMessage] = useState("");
  const [lastTraceId, setLastTraceId] = useState<string>("");
  const [lastRequest, setLastRequest] = useState<LastRequest | null>(null);
  const [claimAuthOpen, setClaimAuthOpen] = useState(false);
  const [claimContact, setClaimContact] = useState("");
  const [claimCode, setClaimCode] = useState("");
  const [claimAuthStarted, setClaimAuthStarted] = useState(false);
  const [claimAuthMessage, setClaimAuthMessage] = useState("");
  const [claimAuthError, setClaimAuthError] = useState("");
  const [claimAuthLoading, setClaimAuthLoading] = useState(false);
  const [consumerSessionLoading, setConsumerSessionLoading] = useState(false);

  // States for user session & receipt uploads
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [consumerData, setConsumerData] = useState<any>(null);
  const [showReceiptForm, setShowReceiptForm] = useState(false);
  const [receiptFileName, setReceiptFileName] = useState("");
  const [receiptFileData, setReceiptFileData] = useState("");
  const [receiptEstablishment, setReceiptEstablishment] = useState("");
  const [receiptDate, setReceiptDate] = useState("");
  const [receiptTime, setReceiptTime] = useState("");
  const [receiptPrice, setReceiptPrice] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrVerification, setOcrVerification] = useState<ReceiptOcrUiState | null>(null);
  const [securityPin, setSecurityPin] = useState("");
  const [shareApproximateLocation, setShareApproximateLocation] = useState(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const tokenModalRef = useRef<HTMLDivElement | null>(null);
  const tokenActionButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusedElementRef = useRef<HTMLElement | null>(null);
  const claimContactRef = useRef<HTMLInputElement | null>(null);
  const claimCodeRef = useRef<HTMLInputElement | null>(null);
  const primaryClaimButtonRef = useRef<HTMLButtonElement | null>(null);
  const receiptHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const claimAuthLock = useRef(false);
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadEmail.trim());
  const normalizedClaimContact = claimContact.trim();
  const claimContactLooksEmail = normalizedClaimContact.includes("@");
  const claimPhoneDigits = normalizedClaimContact.replace(/\D/g, "");
  const isClaimContactValid = claimContactLooksEmail
    ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedClaimContact)
    : claimPhoneDigits.length >= 8 && claimPhoneDigits.length <= 15;
  const isClaimCodeValid = claimCode.trim().length >= 4;
  const tokenPolicy = String(rightsPolicy?.tokenizationPolicy || "").toLowerCase();
  const claimMode = String(rightsPolicy?.claimMode || "").toLowerCase();
  const policySummary = rightsPolicy?.consumerCopy || "";
  const policyAllowsAction = (actionKey: ActionKey) => isSecurePostTapActionAllowed(
    actionKey,
    allowedActions,
    blockedActions,
  );
  const isManualOpenedConsumerFlow = tapState === "manual_opened";
  const isSensorOpenedConsumerFlow = tapState === "opened";
  const isOpenedConsumerFlow = isSensorOpenedConsumerFlow || isManualOpenedConsumerFlow;
  const commercialActionsAllowed = canExecute && !isManualOpenedConsumerFlow;
  const canStartClaim = commercialActionsAllowed && policyAllowsAction("claimOwnership");
  const showReportFlow = isOpenedConsumerFlow || tapState === "blocked";
  const ownerClaimState = !canStartClaim
    ? "Protegido"
    : isAuthenticated
      ? "Canal confirmado"
      : claimAuthStarted
        ? "Envío solicitado"
        : "Listo para iniciar";
  const ownerClaimTone = isOpenedConsumerFlow
    ? "text-amber-100 border-amber-300/30 bg-amber-500/10"
    : canStartClaim
      ? "text-emerald-100 border-emerald-300/30 bg-emerald-500/10"
      : "text-amber-100 border-amber-300/30 bg-amber-500/10";
  const ownerClaimSteps = [
    {
      label: selectSunTruthCopy(isDemoPreview, SUN_DEMO_COPY.claimTapLabel, isOpenedConsumerFlow ? "Estado del sello" : "Lectura digital"),
      state: selectSunTruthCopy(
        isDemoPreview,
        SUN_DEMO_COPY.claimTapState,
        isManualOpenedConsumerFlow ? "Apertura declarada" : isSensorOpenedConsumerFlow ? "Apertura detectada" : commercialActionsAllowed ? "Confirmada" : "Requerida",
      ),
    },
    { label: "Garantía de la marca", state: policyAllowsAction("claimOwnership") ? "Disponible" : "No disponible" },
    { label: "Tu email o celular", state: claimAuthStarted ? "Código enviado" : "Te lo pedimos después" },
    { label: "Comprobante de compra", state: claimMode.includes("purchase") || claimMode.includes("review") ? "Te lo pueden pedir" : "Opcional" },
  ];
  const primaryCtaLabel = !commercialActionsAllowed
    ? "Necesito una nueva lectura NFC"
    : !policyAllowsAction("claimOwnership")
      ? "Registro de comprador no habilitado"
      : claimAuthStarted
        ? "Confirmar codigo"
        : isOpenedConsumerFlow
          ? "Lo abrí yo: continuar con postventa"
          : "Activar garantía o beneficios";
  const primaryCtaHelp = !commercialActionsAllowed
    ? isManualOpenedConsumerFlow
      ? "La apertura fue declarada por un operador y necesita revisión. Podés avisar a la marca, pero no habilita propiedad, garantía ni tokenización."
      : "Podés consultar el producto. Para solicitar garantía o un registro digital, volvé a leer la etiqueta NFC."
    : !policyAllowsAction("claimOwnership")
      ? "La marca no habilitó el registro de comprador para este producto. Consultá las opciones disponibles abajo."
      : isOpenedConsumerFlow
        ? "Continuá sólo si reconocés la apertura y el envase está en condiciones. La marca puede pedir contacto y comprobante."
        : "Confirmamos el canal de contacto y revisamos la prueba de compra antes de activar garantía o beneficios.";
  const tokenSubtitle = tokenPolicy === "issuer_transfer"
    ? "La transferencia del registro digital requiere documentación y autorización del emisor."
    : tokenPolicy === "lot_anchor"
      ? "Solicitá registrar la información declarada del lote. Esto no confirma su origen físico ni la propiedad individual."
      : tokenPolicy === "manual_review"
        ? "La marca revisa la solicitud antes de emitir el registro digital."
        : "Podés solicitar un registro digital después de validar la compra. Sólo se confirma con una transacción verificable.";
  const realGatedCopy = tapState === "blocked"
    ? "Para solicitar propiedad, garantía o un registro digital necesitás una nueva lectura NFC validada. Esa lectura no prueba el producto físico."
    : policySummary || (isManualOpenedConsumerFlow
      ? "Un operador informó una apertura. La etiqueta digital no la detectó automáticamente; la marca puede revisar el registro y acompañarte con la postventa."
      : isSensorOpenedConsumerFlow
      ? "La etiqueta digital informó una apertura. Si no la reconocés o el envase está dañado, no uses el producto y avisá a la marca."
      : "La lectura digital fue validada. Compra, propiedad y beneficios requieren validaciones separadas.");
  const gatedCopy = selectSunTruthCopy(isDemoPreview, SUN_DEMO_COPY.gatedActions, realGatedCopy);
  const realTokenModalCopy = tokenPolicy === "issuer_transfer"
    ? "La transferencia del registro digital requiere prueba de compra o autorización del emisor; no concede propiedad por sí sola."
    : tokenPolicy === "lot_anchor"
      ? "Una transaccion confirmada puede registrar información declarada del lote; no prueba por si sola origen fisico, recorrido ni propiedad individual."
      : tokenPolicy === "manual_review"
        ? "La marca debe revisar y aprobar la solicitud antes de emitir el registro digital."
        : isOpenedConsumerFlow
    ? "Una transaccion confirmada puede registrar la apertura informada y declaraciones aprobadas de propiedad u origen; no prueba por si sola una apertura fisica ni el contenido."
    : "Una transaccion confirmada puede registrar declaraciones aprobadas de propiedad, origen o garantia; no prueba por si sola custodia ni contenido fisico.";
  const tokenModalCopy = selectSunTruthCopy(isDemoPreview, SUN_DEMO_COPY.tokenModal, realTokenModalCopy);
  const actionMeta: Record<string, { title: string; subtitle: string; icon: string; path: string; method: "POST" | "GET"; tone: string }> = {
    claimOwnership: {
      title: "Validar comprador",
      subtitle: "Confirma el canal de contacto y revisa la prueba de compra antes de aprobar propiedad o garantia.",
      icon: "BUY",
      path: "/api/public-cta/claim-ownership",
      method: "POST",
      tone: "border-indigo-300/40 bg-indigo-500/10 text-indigo-100 transition hover:bg-indigo-500/20",
    },
    registerWarranty: {
      title: "Solicitar revisión de garantía",
      subtitle: "Registra una solicitud para revisión de cobertura, postventa y fecha declarada de compra.",
      icon: "WAR",
      path: "/api/public-cta/register-warranty",
      method: "POST",
      tone: "border-violet-300/40 bg-violet-500/10 text-violet-100 transition hover:bg-violet-500/20",
    },
    provenance: {
      title: "Consultar origen",
      subtitle: "Consultá el origen y recorrido declarados por la marca y los registros disponibles.",
      icon: "PRO",
      path: "/api/public-cta/provenance",
      method: "GET",
      tone: "border-amber-300/40 bg-amber-500/10 text-amber-100 transition hover:bg-amber-500/20",
    },
    report: {
      title: reportNavigation.label,
      subtitle: reportNavigation.canReport ? "Podés revisar tu aviso antes de enviarlo a la marca." : "Acercá el teléfono a la etiqueta y abrí el enlace nuevo.",
      icon: "RPT",
      path: "/api/public-cta/report-problem",
      method: "POST",
      tone: "border-rose-300/40 bg-rose-500/10 text-rose-100 transition hover:bg-rose-500/20",
    }
  };
  const successCopy: Record<ActionKey, string> = {
    claimOwnership: "Registro de comprador aprobado y asociado a la marca.",
    registerWarranty: "Solicitud de garantía registrada · pendiente de revisión.",
    provenance: "Información de origen consultada.",
    tokenization: "Solicitud de registro digital recibida. No hay NFT confirmado hasta contar con una transacción y un identificador verificables.",
    report: "Aviso registrado para revisión.",
  };

  function tokenizationStatus(data: CallResponse) {
    return String(data.tokenization_status || data.anchor?.status || data.tokenization_request?.status || "").toLowerCase();
  }

  function tokenizationTx(data: CallResponse) {
    return data.tx_hash || data.anchor?.tx_hash || data.tokenization_request?.tx_hash || null;
  }

  function tokenizationTokenId(data: CallResponse) {
    return data.token_id || data.anchor?.token_id || data.tokenization_request?.token_id || null;
  }

  function tokenizationError(data: CallResponse) {
    return data.tokenization_error || data.anchor?.reason || data.tokenization_request?.last_error || data.reason || null;
  }

  function tokenizationUiResult(data: CallResponse) {
    const status = tokenizationStatus(data);
    const txHash = tokenizationTx(data);
    const tokenId = tokenizationTokenId(data);
    const hasMint = Boolean(data.mint_ok || status === "anchored" || data.anchor?.ok || txHash || tokenId);
    const hasSavedRequest = Boolean(data.tokenization_request || data.tokenization_status || data.anchor || data._httpOk || data.ok === true || status);
    const nextAttempt = data.next_attempt_at || data.anchor?.next_attempt_at || data.tokenization_request?.next_attempt_at;

    if (status === "pending_retry" || (status === "failed" && hasSavedRequest)) {
      return {
        ok: true,
        message: data.explainer || `Solicitud protegida guardada. Polygon Amoy queda pendiente de procesamiento o reconciliacion${nextAttempt ? ` a partir de ${nextAttempt}` : ""}; todavia no hay NFT confirmado.`,
      };
    }

    if (!data._httpOk && data.ok !== true) {
      return {
        ok: false,
        message: status === "failed"
          ? `No se pudo guardar la solicitud de tokenizacion: ${tokenizationError(data) || "revisar gas, RPC o minter"}`
          : normalizeReason(data),
      };
    }

    if (status === "failed" || data.ok === false) {
      return {
        ok: hasSavedRequest,
        message: hasSavedRequest
          ? `Solicitud protegida guardada. El anclaje queda pendiente de procesamiento o reconciliacion${nextAttempt ? ` a partir de ${nextAttempt}` : ""}; no se confirma automaticamente desde esta pantalla.`
          : `No se pudo guardar la solicitud de tokenizacion: ${tokenizationError(data) || "procesamiento operativo requerido"}.`,
      };
    }

    if (hasMint) {
      return {
        ok: true,
        message: tokenId
          ? `Token anclado en Polygon Amoy (#${tokenId}${txHash ? ", tx registrada" : ""}).`
          : "Token anclado en Polygon Amoy con UID hasheado.",
      };
    }

    if (status === "pending" || status === "processing") {
      return {
        ok: true,
        message: `Solicitud en cola para Polygon Amoy${nextAttempt ? `; elegible para revision a partir de ${nextAttempt}` : ""}. Estar en cola no confirma mint ni garantiza ejecucion automatica.`,
      };
    }

    return {
      ok: Boolean(data.ok),
      message: successCopy.tokenization,
    };
  }

  function requiresConsumerAuth(data: CallResponse) {
    const reason = String(data.reason || data.error || "").toLowerCase();
    return reason.includes("consumer_auth_required") || (data._httpStatus === 401 && reason.includes("unauthorized"));
  }

  function successMessageFor(actionKey: ActionKey, data: CallResponse) {
    if (actionKey === "claimOwnership") {
      const ownershipStatus = String(data.ownership_status || data.ownership?.status || "").toLowerCase();
      return ownershipStatus === "claimed"
        ? successCopy.claimOwnership
        : "Solicitud de comprador registrada. La propiedad y la garantia esperan la aprobación de la marca.";
    }
    const provenance = typeof data.provenance === "string"
      ? data.provenance
      : data.provenance?.status || data.provenance?.mode || "";
    const responseStatus = String(
      data.request_status
      || data.status
      || data.warranty?.status
      || data.ticket?.status
      || provenance,
    ).toLowerCase();
    const confirmedStatuses = new Set(["approved", "active", "confirmed", "completed", "ticket_open", "open"]);
    if (actionKey === "registerWarranty") {
      return confirmedStatuses.has(responseStatus)
        ? "Garantía confirmada por el servicio de validación para postventa."
        : successCopy.registerWarranty;
    }
    if (actionKey === "report") {
      const hasConfirmedTicket = Boolean(data.ticket?.id) && confirmedStatuses.has(responseStatus);
      return hasConfirmedTicket
        ? data.ticket?.tenant_assigned
          ? "Aviso registrado. Quedó asignado al equipo de la marca para revisar esta lectura."
          : "Aviso registrado en nexID para revisar esta lectura."
        : successCopy.report;
    }
    if (actionKey !== "tokenization") return successCopy[actionKey];
    return tokenizationUiResult(data).message;
  }

  function renderStateBadge(actionKey: ActionKey) {
    const state = actionStates[actionKey];
    if (!policyAllowsAction(actionKey) && state === "idle") {
      return <span className="rounded-full border border-slate-400/30 bg-slate-500/10 px-2 py-0.5 text-[11px] text-slate-200">No habilitada</span>;
    }
    if (!commercialActionsAllowed && SECURITY_GATED_ACTIONS.has(actionKey) && state === "idle") {
      return <span className="rounded-full border border-amber-300/35 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-100">Requiere verificación</span>;
    }
    if (state === "loading") return <span className="rounded-full border border-cyan-300/40 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-100">Procesando...</span>;
    if (state === "success") return <span className="rounded-full border border-emerald-300/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-100">Recibido</span>;
    if (state === "error") return <span className="rounded-full border border-rose-300/40 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-100">Error</span>;
    return <span className="rounded-full border border-white/20 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">Disponible</span>;
  }

  function cardStateClass(actionKey: ActionKey) {
    const state = actionStates[actionKey];
    if (state === "loading") return "ring-1 ring-cyan-300/60 shadow-[0_0_0_1px_rgba(34,211,238,0.25)]";
    if (state === "success") return "ring-1 ring-emerald-300/45 shadow-[0_0_0_1px_rgba(52,211,153,0.2)]";
    if (state === "error") return "ring-1 ring-rose-300/45 shadow-[0_0_0_1px_rgba(251,113,133,0.2)]";
    return "ring-0";
  }

  function isActionDisabled(actionKey: ActionKey) {
    return pending || !policyAllowsAction(actionKey) || (!commercialActionsAllowed && SECURITY_GATED_ACTIONS.has(actionKey));
  }

  function basePayload(extra?: Record<string, unknown>) {
    const payload: Record<string, unknown> = {
      ...(extra || {}),
      bid,
      uid,
    };
    if (eventId) payload.event_id = eventId;
    if (freshToken) payload.fresh_token = freshToken;
    if (rightsPolicy?.conditionState) payload.condition_state = rightsPolicy.conditionState;
    if (rightsPolicy?.claimMode) payload.claim_mode = rightsPolicy.claimMode;
    if (rightsPolicy?.tokenizationPolicy) payload.tokenization_policy = rightsPolicy.tokenizationPolicy;
    if (rightsPolicy?.marketplaceMode) payload.marketplace_mode = rightsPolicy.marketplaceMode;
    if (Array.isArray(rightsPolicy?.requirements)) payload.requirements = rightsPolicy.requirements.slice(0, 8);
    return payload;
  }

  useEffect(() => {
    if (claimAuthOpen) (claimAuthStarted ? claimCodeRef.current : claimContactRef.current)?.focus();
  }, [claimAuthOpen, claimAuthStarted]);
  useEffect(() => {
    if (claimAuthOpen && claimAuthError && !claimAuthLoading) (claimAuthStarted ? claimCodeRef.current : claimContactRef.current)?.focus();
  }, [claimAuthOpen, claimAuthError, claimAuthLoading, claimAuthStarted]);
  useEffect(() => {
    if (showReceiptForm) receiptHeadingRef.current?.focus();
  }, [showReceiptForm]);
  useEffect(() => {
    const hasSuccess = Object.values(actionStates).some((item) => item === "success");
    if (!hasSuccess) return;
    const timeout = setTimeout(() => {
      setActionStates((current) => {
        const next = { ...current };
        (Object.keys(next) as ActionKey[]).forEach((key) => {
          if (next[key] === "success") next[key] = "idle";
        });
        return next;
      });
    }, 5000);
    return () => clearTimeout(timeout);
  }, [actionStates]);

  useEffect(() => {
    if (!showTokenModal) return;
    previousFocusedElementRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    emailInputRef.current?.focus();
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowTokenModal(false);
      if (event.key !== "Tab") return;
      const focusable = tokenModalRef.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
      );
      if (!focusable || !focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onEscape);
    return () => {
      window.removeEventListener("keydown", onEscape);
      (previousFocusedElementRef.current || tokenActionButtonRef.current)?.focus();
    };
  }, [showTokenModal]);

  function normalizeReason(data: { reason?: string; error?: string; _httpStatus?: number }) {
    const reason = String(data.error || data.reason || "").toLowerCase();
    if (reason.includes("consumer_auth_required")) {
      return "Para iniciar la validacion de compra o solicitar un NFT necesitamos confirmar un email o celular. El producto queda visible, pero no se asocia a nadie solo por confirmar ese canal.";
    }
    if (reason.includes("ownership_claim_required")) {
      return "Primero completa la validacion de compra segun la politica de la marca. Despues se habilita la solicitud NFT y la conexion de wallet.";
    }
    if (reason.includes("fresh") || reason.includes("physical") || reason.includes("expired")) {
      return "Para solicitar propiedad, garantía o un registro digital necesitás una nueva lectura NFC validada. Volvé a leer la etiqueta.";
    }
    if (reason.includes("share") || reason.includes("token")) {
      return "Acción no disponible en este enlace. Abrí el SUN desde un link firmado o escaneá nuevamente.";
    }
    if ((data._httpStatus || 0) >= 500) {
      return "El servicio está con demora temporal. Probá reintentar en unos segundos.";
    }
    return "No se pudo completar la acción. Conservamos los datos; reintentá en unos segundos.";
  }

  const trigger = async (path: string, method: "POST" | "GET", actionKey: ActionKey) => {
    if (actionKey === "report") {
      window.location.hash = reportNavigation.href;
      return;
    }
    if (actionStates[actionKey] === "loading") return;
    if (!policyAllowsAction(actionKey)) {
      setActionError("La politica de este producto no habilita esta accion. Revisa las opciones disponibles para este lote.");
      return;
    }
    if (!commercialActionsAllowed && SECURITY_GATED_ACTIONS.has(actionKey)) {
      setActionError(isManualOpenedConsumerFlow
        ? "Una apertura declarada necesita revisión antes de habilitar propiedad, garantía o tokenización."
        : "Este tap no habilita propiedad, garantia ni tokenizacion. Escanea nuevamente la etiqueta fisica.");
      setActionStates((current) => ({ ...current, [actionKey]: "error" }));
      return;
    }
    setPending(true);
    setActionError("");
    setLastActionMessage("");
    setLastTraceId("");
    setActionStates((current) => ({ ...current, [actionKey]: "loading" }));
    setLastRequest({ path, method, actionKey });
    try {
      let extraPayload: Record<string, unknown> | undefined;
      if (actionKey === "claimOwnership") {
        const meta = await getClientMetadata(shareApproximateLocation);
        extraPayload = {
          ...meta,
          receiptDate: receiptDate || null,
          receiptTime: receiptTime || null,
          receiptPrice: receiptPrice ? Number(receiptPrice) : null,
          receiptEstablishment: receiptEstablishment || null,
          receiptFileName: receiptFileName || null,
          receiptFileData: receiptFileData || null,
          pin: securityPin || null,
        };
      }
      const data = await call(path, method, basePayload(extraPayload));
      setStatus(JSON.stringify(data));
      if (data._traceId) setLastTraceId(data._traceId);
      if ((actionKey === "claimOwnership" || actionKey === "tokenization") && requiresConsumerAuth(data)) {
        setClaimAuthOpen(true);
        setActionStates((current) => ({ ...current, [actionKey]: "error" }));
        setActionError(normalizeReason(data));
        return;
      }
      const result = actionKey === "tokenization"
        ? tokenizationUiResult(data)
        : { ok: Boolean(data.ok && data._httpOk), message: data.ok && data._httpOk ? successMessageFor(actionKey, data) : normalizeReason(data) };
      setActionStates((current) => ({ ...current, [actionKey]: result.ok ? "success" : "error" }));
      if (!result.ok) {
        setActionError(result.message);
      } else {
        setLastActionMessage(result.message);
        if (actionKey === "claimOwnership") {
          // Ocultar formulario de ticket de compra tras éxito
          setShowReceiptForm(false);
        }
      }
      if (method === "GET" && path.includes("provenance")) setProvenance(data as ProvenanceResponse);
    } catch (error) {
      setActionStates((current) => ({ ...current, [actionKey]: "error" }));
      setActionError(normalizeUnknownError(error));
      setStatus(JSON.stringify({ ok: false, reason: normalizeUnknownError(error) }));
    } finally {
      setPending(false);
    }
  };

  function getButtonLabel(idleLabel: string, actionKey: ActionKey) {
    const state = actionStates[actionKey];
    if (state === "loading") return "Procesando...";
    if (state === "success") return "Recibido";
    if (state === "error") return "Error";
    return idleLabel;
  }

  async function saveTokenizationLead() {
    if (!leadEmail.trim() || !isEmailValid || actionStates.tokenization === "loading") return;
    setPending(true);
    setLeadSaved(false);
    setActionError("");
    setLastActionMessage("");
    setLastTraceId("");
    setActionStates((current) => ({ ...current, tokenization: "loading" }));
    try {
      const leadPayload = {
        name: "SUN visitor",
        email: leadEmail.trim(),
        source: "sun_validation_center",
        vertical: "premium",
        role: "buyer",
        message: `Tokenization optional CTA from SUN page [bid=${bid}] [uid=${uid || "event:" + eventId}] [intent=${leadIntent}] [token_policy=${tokenPolicy || "default"}] [claim_mode=${claimMode || "default"}]`,
        notes: `commercial_signal=tokenization_optional | bid=${bid} | uid=${uid || "event:" + eventId} | event_id=${eventId} | token_policy=${tokenPolicy || "default"} | claim_mode=${claimMode || "default"}`,
      };
      const lead = await call("/api/leads", "POST", leadPayload);
      const tokenization = await call("/api/public-cta/tokenize-request", "POST", basePayload({
        claim_source: "sun_cta_modal",
        ledger_status: "simulated",
        ledger_network: "not_selected",
      }));
      setStatus(JSON.stringify({ lead, tokenization }));
      if ((tokenization as CallResponse)._traceId) setLastTraceId(String((tokenization as CallResponse)._traceId));
      const leadOk = Boolean((lead as CallResponse)._httpOk && (lead as CallResponse).ok !== false);
      const tokenizationResult = tokenizationUiResult(tokenization as CallResponse);
      const ok = Boolean(leadOk && tokenizationResult.ok);
      setLeadSaved(ok);
      setActionStates((current) => ({ ...current, tokenization: ok ? "success" : "error" }));
      if (!ok) {
        const reason = leadOk ? tokenizationResult.message : normalizeReason(lead as CallResponse);
        setActionError(reason);
      } else {
        setLastActionMessage(tokenizationResult.message);
      }
    } catch (error) {
      setActionStates((current) => ({ ...current, tokenization: "error" }));
      setActionError(normalizeUnknownError(error));
      setStatus(JSON.stringify({ ok: false, reason: normalizeUnknownError(error) }));
    } finally {
      setPending(false);
    }
  }

  async function startClaimAuth() {
    if (!isClaimContactValid || claimAuthLoading || claimAuthLock.current) return;
    claimAuthLock.current = true;
    setClaimAuthLoading(true);
    setClaimAuthError("");
    setClaimAuthMessage("");
    try {
      const payload = claimContactLooksEmail
        ? { email: normalizedClaimContact }
        : { phone: normalizedClaimContact };
      const data = await call("/api/consumer/auth/start", "POST", payload);
      if (!data._httpOk || data.ok !== true) {
        throw new Error(String(data.error || data.reason || "auth_start_failed"));
      }
      setClaimAuthStarted(true);
      setClaimAuthMessage(consumerDeliveryMessage(data));
    } catch (error) {
      setClaimAuthError(normalizeClaimAuthError(error));
    } finally {
      claimAuthLock.current = false;
      setClaimAuthLoading(false);
    }
  }

  async function verifyClaimAuthAndRetry() {
    if (!isClaimContactValid || !isClaimCodeValid || claimAuthLoading || claimAuthLock.current) return;
    claimAuthLock.current = true;
    setClaimAuthLoading(true);
    setClaimAuthError("");
    setClaimAuthMessage("");
    try {
      const payload = claimContactLooksEmail
        ? { email: normalizedClaimContact, code: claimCode.trim() }
        : { phone: normalizedClaimContact, code: claimCode.trim() };
      const data = await call("/api/consumer/auth/verify", "POST", payload);
      if (!data._httpOk || data.ok !== true || !data.consumer) {
        throw new Error(String(data.error || data.reason || "auth_verify_failed"));
      }
      setClaimAuthOpen(false);
      setClaimAuthStarted(false);
      setClaimCode("");
      setClaimAuthMessage("");
      
      setIsAuthenticated(true);
      if (data.consumer) {
        setConsumerData(data.consumer);
      }
      
      setShowReceiptForm(true);
      setLastActionMessage("Canal de contacto confirmado. Subi tu comprobante para continuar con la validacion de compra.");
    } catch (error) {
      setClaimAuthError(normalizeClaimAuthError(error));
    } finally {
      claimAuthLock.current = false;
      setClaimAuthLoading(false);
    }
  }

  async function resolveConsumerSessionForClaim(): Promise<"authenticated" | "anonymous" | "error"> {
    if (isAuthenticated) return "authenticated";
    if (consumerSessionLoading) return "error";

    setConsumerSessionLoading(true);
    setActionError("");
    setLastActionMessage("");
    setLastTraceId("");
    try {
      const data = await call("/api/consumer/session", "GET", null);
      setStatus(JSON.stringify(data));
      if (data._traceId) setLastTraceId(data._traceId);

      if (data._httpStatus === 401 && data.authenticated === false) {
        return "anonymous";
      }
      if (!data._httpOk || data.ok === false) {
        setActionError(normalizeReason(data));
        return "error";
      }
      if (data.authenticated !== true) {
        setActionError("No pudimos confirmar tu sesión. Reintentá antes de continuar con la validación de compra.");
        return "error";
      }

      setIsAuthenticated(true);
      setConsumerData(data.consumer || null);
      return "authenticated";
    } catch (error) {
      const message = normalizeUnknownError(error);
      setActionError(message);
      setStatus(JSON.stringify({ ok: false, reason: message }));
      return "error";
    } finally {
      setConsumerSessionLoading(false);
    }
  }

  async function continuePrimaryClaimAction() {
    const sessionState = await resolveConsumerSessionForClaim();
    if (sessionState === "authenticated") {
      setShowReceiptForm(true);
      return;
    }
    if (sessionState === "anonymous") {
      setClaimAuthOpen(true);
    }
  }

  function retryLastAction() {
    if (!lastRequest || pending) return;
    void trigger(lastRequest.path, lastRequest.method, lastRequest.actionKey);
  }

  function handlePrimaryClaimAction() {
    if (!canStartClaim) {
      if (commercialActionsAllowed && !policyAllowsAction("claimOwnership")) {
        setActionError("La marca no habilitó el registro de comprador para este producto. Usá una opción disponible para el lote.");
        return;
      }
      setActionError(isManualOpenedConsumerFlow
        ? "La apertura declarada puede enviarse a revisión, pero no habilita comprador, garantía ni propiedad."
        : "Para registrar la compra, solicitar garantía o propiedad necesitás una nueva lectura NFC validada.");
      return;
    }
    if (claimAuthStarted) {
      void verifyClaimAuthAndRetry();
      return;
    }
    if (!isAuthenticated) {
      void continuePrimaryClaimAction();
      return;
    }
    setShowReceiptForm(true);
  }

  return (
    <div className="sun-public-cta mt-4 v3-space-y-2">
      {showReportFlow ? (
        <section id="report-action" className="scroll-mt-24 rounded-2xl border border-amber-300/35 bg-amber-500/10 p-4 text-amber-50" aria-labelledby="report-action-title">
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">Ayuda con esta lectura</p>
          <h3 id="report-action-title" className="mt-1 text-base font-black text-white">
            {isOpenedConsumerFlow ? "¿No reconocés esta apertura?" : "¿Querés avisar sobre esta lectura?"}
          </h3>
          <p className="mt-2 text-xs leading-5 text-amber-50/85">
            {isOpenedConsumerFlow ? "Si no reconocés la apertura o ves daños, no uses el producto." : null}{" "}
            {actionMeta.report.subtitle}
          </p>
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => void trigger("/api/public-cta/report-problem", "POST", "report")}
            data-sun-report-link={reportNavigation.href}
            data-sun-experience-event={reportNavigation.canReport ? "PROBLEM_REPORTED" : undefined}
            data-sun-experience-placement={reportNavigation.canReport ? "protected_actions" : undefined}
            data-sun-experience-interaction={reportNavigation.canReport ? "report_started" : undefined}
            className="mt-3 min-h-12 w-full rounded-xl border border-amber-200/50 bg-amber-300 px-4 py-3 text-sm font-black text-slate-950 transition hover:bg-amber-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {reportNavigation.label}
          </button>
          {actionStates.report === "success" ? (
            <p className="mt-2 rounded-xl border border-emerald-300/25 bg-emerald-500/10 p-2 text-xs text-emerald-100" aria-live="polite">
              Aviso registrado. El equipo ya puede revisar esta lectura.
            </p>
          ) : null}
        </section>
      ) : null}
      
      <div className={`rounded-2xl border p-4 ${ownerClaimTone} v3-space-y-4`}>
        {showReceiptForm ? (
          <div className="v3-space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-200">Validacion de compra</p>
                <h3 ref={receiptHeadingRef} tabIndex={-1} className="text-sm font-black text-white">Comprobante de Compra (Ticket/Factura)</h3>
              </div>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setShowReceiptForm(false)}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-200 border border-white/10 rounded px-2 py-0.5"
              >
                Cancelar
              </button>
            </div>
            
            <p className="text-[11px] text-slate-300">
              Para revisar la evidencia de compra antes de habilitar garantia, propiedad o tokenizacion NFT, subi tu ticket y completa los datos.
              <span className="block mt-1 text-[11px] text-cyan-300/90 font-medium">
                La ubicacion GPS y el canal de contacto son señales auxiliares de auditoria. No prueban identidad, compra ni ubicacion fisica del producto por si solos.
              </span>
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              {/* File Uploader */}
              <div className="v3-space-y-1">
                <label className="text-[11px] uppercase font-bold text-slate-300 block">Foto de Comprobante / Ticket</label>
                <div className="relative border border-dashed border-white/20 rounded-xl p-3 flex flex-col items-center justify-center bg-slate-950/40 hover:border-cyan-400/50 transition">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={ocrLoading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setReceiptFileName(file.name);
                        setOcrLoading(true);
                        setOcrVerification(null);
                        const reader = new FileReader();
                        reader.onload = async (evt) => {
                          if (evt.target?.result) {
                            const base64 = evt.target.result as string;
                            setReceiptFileData(base64);

                            try {
                              console.log("[OCR] Digitalizando comprobante con IA...");
                              const response = await fetch("/api/public-cta/receipt-ocr", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  bid,
                                  uid_hex: uid,
                                  event_id: eventId,
                                  receiptFileData: base64,
                                  receiptFileName: file.name,
                                }),
                              });

                              const data = await response.json().catch(() => ({}));
                              if (data.ocr) {
                                const ocr = data.ocr as Record<string, any>;
                                const provenance = ocr.provenance && typeof ocr.provenance === "object"
                                  ? ocr.provenance as Record<string, any>
                                  : {};
                                const mode = ["live_confirmed", "demo_mock", "unavailable"].includes(String(provenance.mode))
                                  ? String(provenance.mode) as ReceiptOcrUiState["mode"]
                                  : "unavailable";
                                const score = Number.isFinite(Number(ocr.compliance_score)) ? Number(ocr.compliance_score) : 0;
                                const extractionReady = Boolean(
                                  response.ok
                                  && data.ok
                                  && mode === "live_confirmed"
                                  && provenance.confirmed === true
                                  && provenance.provider
                                  && provenance.model,
                                );
                                const purchaseAuthorization = data.purchase_authorization && typeof data.purchase_authorization === "object"
                                  ? data.purchase_authorization as Record<string, any>
                                  : {};
                                const authorizationConfirmed = Boolean(
                                  response.ok
                                  && data.ok
                                  && ["approved", "confirmed"].includes(String(purchaseAuthorization.status).toLowerCase())
                                  && ["signed_pos", "tenant_manual_approval"].includes(String(purchaseAuthorization.source).toLowerCase()),
                                );
                                const message = extractionReady
                                  ? `Datos extraídos por ${String(provenance.provider)} con ${String(provenance.model)}. Revisalos: OCR no valida pago, producto ni titularidad.`
                                  : mode === "demo_mock"
                                    ? "Extracción simulada de demo. No valida el comprobante ni habilita propiedad."
                                    : mode === "live_confirmed"
                                      ? String(data.error || "El OCR respondió, pero los datos requieren revisión manual.")
                                      : String(data.error || "No se completó la extracción OCR. Reintentá o solicitá revisión manual.");
                                setOcrVerification({
                                  mode,
                                  confirmed: provenance.confirmed === true,
                                  provider: typeof provenance.provider === "string" ? provenance.provider : null,
                                  model: typeof provenance.model === "string" ? provenance.model : null,
                                  score,
                                  extractionReady,
                                  authorizationConfirmed,
                                  message,
                                });
                                if (extractionReady) {
                                  if (ocr.establishment) setReceiptEstablishment(ocr.establishment);
                                  if (ocr.date) setReceiptDate(ocr.date);
                                  if (ocr.time) setReceiptTime(ocr.time);
                                  if (ocr.price) setReceiptPrice(String(ocr.price));
                                }
                              } else {
                                setOcrVerification({
                                  mode: "unavailable",
                                  confirmed: false,
                                  provider: null,
                                  model: null,
                                  score: 0,
                                  extractionReady: false,
                                  authorizationConfirmed: false,
                                  message: String(data.error || "No se pudo extraer el comprobante. Reintentá o solicitá revisión manual."),
                                });
                              }
                            } catch (err) {
                              console.warn("[OCR] Error de escaneo IA:", err);
                            } finally {
                              setOcrLoading(false);
                            }
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                  {ocrLoading ? (
                    <div className="flex flex-col items-center justify-center gap-1.5 py-1">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
                      <span className="text-[11px] text-cyan-300 font-medium animate-pulse">Digitalizando con IA...</span>
                    </div>
                  ) : receiptFileData ? (
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center gap-2">
                        <img src={receiptFileData} className="w-8 h-8 object-cover rounded border border-white/10" alt="Preview" />
                        <span className="text-[11px] font-mono text-emerald-300 max-w-[120px] truncate">{receiptFileName}</span>
                      </div>
                      {ocrVerification && (
                        <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md border ${
                          ocrVerification.extractionReady
                            ? "bg-cyan-500/10 text-cyan-300 border-cyan-500/20 shadow-[0_0_8px_rgba(34,211,238,0.12)]"
                            : "bg-amber-500/10 text-amber-300 border-amber-500/20"
                        }`}>
                          {ocrVerification.extractionReady
                            ? `Datos extraídos por OCR (score de lectura ${ocrVerification.score}%)`
                            : ocrVerification.mode === "demo_mock"
                              ? "Extracción demo simulada · no habilita propiedad"
                              : "Revisión manual requerida"}
                        </span>
                      )}
                      {ocrVerification ? (
                        <span className="max-w-[240px] text-center text-[11px] leading-4 text-slate-400">{ocrVerification.message}</span>
                      ) : null}
                    </div>
                  ) : (
                    <>
                      <span className="text-xs text-slate-400">📁 Seleccionar o tomar foto</span>
                      <span className="text-[11px] text-slate-500">JPG, PNG</span>
                    </>
                  )}
                </div>
              </div>

              {/* Establecimiento */}
              <div className="v3-space-y-1">
                <label className="text-[11px] uppercase font-bold text-slate-300 block">Establecimiento / Vinoteca</label>
                <input
                  type="text"
                  placeholder="Ej: Vinoteca Mendoza, Online Shop"
                  value={receiptEstablishment}
                  onChange={(e) => setReceiptEstablishment(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-600 outline-hidden focus:border-cyan-400/40"
                />
              </div>

              {/* Fecha de Compra */}
              <div className="v3-space-y-1">
                <label className="text-[11px] uppercase font-bold text-slate-300 block">Fecha de Compra</label>
                <input
                  type="date"
                  value={receiptDate}
                  onChange={(e) => setReceiptDate(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-hidden focus:border-cyan-400/40"
                />
              </div>

              {/* Hora de Compra */}
              <div className="v3-space-y-1">
                <label className="text-[11px] uppercase font-bold text-slate-300 block">Hora de Compra</label>
                <input
                  type="time"
                  value={receiptTime}
                  onChange={(e) => setReceiptTime(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white outline-hidden focus:border-cyan-400/40"
                />
              </div>

              {/* Precio */}
              <div className="v3-space-y-1">
                <label className="text-[11px] uppercase font-bold text-slate-300 block">Precio Pagado (USD / ARS)</label>
                <input
                  type="number"
                  placeholder="Ej: 45.00"
                  value={receiptPrice}
                  onChange={(e) => setReceiptPrice(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-600 outline-hidden focus:border-cyan-400/40"
                />
              </div>

              {/* WhatsApp como DNI */}
              <div className="v3-space-y-1">
                <label className="text-[11px] uppercase font-bold text-slate-300 block">DNI Digital Vinculado (Contacto)</label>
                <input
                  type="text"
                  disabled
                  value={consumerData?.phone || consumerData?.email || "Canal de contacto confirmado"}
                  className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs text-slate-400 outline-hidden font-mono"
                />
              </div>
            </div>

            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-cyan-300/20 bg-cyan-500/10 p-3 text-left">
              <input
                type="checkbox"
                checked={shareApproximateLocation}
                onChange={(event) => setShareApproximateLocation(event.target.checked)}
                className="mt-0.5 h-5 w-5 rounded border-white/20 bg-slate-950 accent-cyan-400"
              />
              <span>
                <span className="block text-[11px] font-black text-cyan-100">Incluir zona en la solicitud de propiedad (opcional)</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-cyan-100/70">
                  Solo se solicita si marcas esta opcion. Se redondea antes de enviarla, no guarda GPS exacto y no demuestra compra, custodia ni recorrido fisico.
                </span>
              </span>
            </label>

            <button
              suppressHydrationWarning
              type="button"
              disabled={pending || !ocrVerification?.authorizationConfirmed || !receiptEstablishment.trim() || !receiptDate || !receiptPrice || !receiptFileData}
              onClick={() => void trigger("/api/public-cta/claim-ownership", "POST", "claimOwnership")}
              className="mt-3 w-full rounded-xl border border-emerald-300/35 bg-emerald-400 px-4 py-3 text-xs font-black text-slate-950 shadow-[0_16px_40px_rgba(16,185,129,0.22)] hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 transition"
            >
              {pending ? "Procesando autorizacion..." : ocrVerification?.authorizationConfirmed ? "Enviar autorización y activar beneficios" : "Esperando aprobación de la marca o comprobante firmado"}
            </button>
            {!ocrVerification?.authorizationConfirmed ? (
              <p className="text-[11px] text-amber-300 text-center">
                * La lectura automática sólo extrae los datos del comprobante. No valida pago, producto ni titularidad: la propiedad sigue bloqueada hasta recibir aprobación de la marca o un comprobante de caja firmado.
              </p>
            ) : !receiptFileData || !receiptEstablishment.trim() || !receiptDate || !receiptPrice ? (
              <p className="text-[11px] text-amber-300 text-center">
                * Para mayor seguridad, todos los campos y la foto del ticket son obligatorios.
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.18em] opacity-80">{isOpenedConsumerFlow ? "Si vos abriste el sello" : "Tu producto, tu cuenta"}</p>
                <h3 className="mt-1 text-sm font-black text-white">{isOpenedConsumerFlow ? "Continuar con postventa" : "Activar garantía o beneficios"}</h3>
                <p className="mt-1 text-[11px] leading-5 opacity-85">
                  {selectSunTruthCopy(isDemoPreview, SUN_DEMO_COPY.claimIntro, isOpenedConsumerFlow
                    ? "Si reconocés la apertura y el envase está en condiciones, podés seguir. La marca puede pedir un contacto y comprobante antes de habilitar garantía o beneficios."
                    : "La marca puede confirmar un canal de contacto y revisar el comprobante antes de habilitar garantía o beneficios.")}
                </p>
              </div>
              <div className="shrink-0 rounded-xl border border-white/15 bg-slate-950/50 px-3 py-2 text-right">
                <span className="block text-[11px] uppercase tracking-[0.12em] opacity-70">Estado</span>
                <strong className="text-xs text-white">{ownerClaimState}</strong>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              {ownerClaimSteps.map((step) => (
                <div key={step.label} className="rounded-xl border border-white/10 bg-slate-950/35 p-2">
                  <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-300">{step.label}</p>
                  <span className="mt-1 block text-[11px] font-bold text-white">
                    {step.label.includes("celular") && isAuthenticated
                      ? "Canal confirmado"
                      : step.label.includes("Ticket") && showReceiptForm
                      ? "En carga"
                      : step.state}
                  </span>
                </div>
              ))}
            </div>
            <button
              suppressHydrationWarning
              ref={primaryClaimButtonRef}
              type="button"
              disabled={!canStartClaim || pending || claimAuthLoading || consumerSessionLoading || (claimAuthStarted && !isClaimCodeValid)}
              onClick={handlePrimaryClaimAction}
              className={`sun-primary-claim-button mt-3 w-full rounded-xl border px-4 py-3 text-sm font-black text-slate-950 transition disabled:cursor-not-allowed disabled:opacity-60 ${isOpenedConsumerFlow ? "border-amber-300/40 bg-amber-300 shadow-[0_16px_40px_rgba(245,158,11,0.18)] hover:bg-amber-200" : "border-emerald-300/35 bg-emerald-400 shadow-[0_16px_40px_rgba(16,185,129,0.22)] hover:bg-emerald-300"}`}
            >
              {consumerSessionLoading ? "Confirmando sesión..." : pending || claimAuthLoading ? "Procesando..." : primaryCtaLabel}
            </button>
            <p className="mt-2 text-[11px] leading-5 opacity-85">{primaryCtaHelp}</p>
          </>
        )}
      </div>

      <details open={!policyAllowsAction("claimOwnership") && policyAllowsAction("registerWarranty")} className="sun-advanced-actions rounded-2xl border border-white/10 bg-slate-950/45 p-3 text-xs">
        <summary className="cursor-pointer text-sm font-black text-slate-100">Opciones avanzadas de garantía y propiedad digital</summary>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
        {(Object.keys(actionMeta) as Array<Exclude<ActionKey, "tokenization">>).filter((key) => !(showReportFlow && key === "report")).map((key) => {
          const item = actionMeta[key];
          return (
            <button suppressHydrationWarning
              id={key === "registerWarranty" ? "warranty-action" : undefined}
              key={key}
              disabled={isActionDisabled(key)}
              onClick={() => void trigger(item.path, item.method, key)}
              data-sun-report-link={key === "report" ? reportNavigation.href : undefined}
              data-sun-experience-event={key === "report" && reportNavigation.canReport ? "PROBLEM_REPORTED" : undefined}
              data-sun-experience-placement={key === "report" && reportNavigation.canReport ? "protected_actions" : undefined}
              data-sun-experience-interaction={key === "report" && reportNavigation.canReport ? "report_started" : undefined}
              className={`sun-public-cta-card rounded-xl border px-3 py-3 text-left transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60 ${item.tone} ${cardStateClass(key)}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold"><span className="sun-public-cta-code">{item.icon}</span> {key === "report" ? "Reportar problema" : item.title}{actionStates[key] === "loading" ? <span className="ml-1 inline-flex h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-200" /> : null}</p>
                {renderStateBadge(key)}
              </div>
              <p className="mt-1 text-[11px] opacity-90">{item.subtitle}</p>
            </button>
          );
        })}
        <button suppressHydrationWarning
          ref={tokenActionButtonRef}
          disabled={isActionDisabled("tokenization")}
          onClick={() => void trigger("/api/public-cta/tokenize-request", "POST", "tokenization")}
          className={`sun-public-cta-card rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-3 py-3 text-left text-emerald-100 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60 ${cardStateClass("tokenization")}`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold"><span className="sun-public-cta-code">NFT</span> Solicitar NFT / token{actionStates.tokenization === "loading" ? <span className="ml-1 inline-flex h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-200" /> : null}</p>
            {renderStateBadge("tokenization")}
          </div>
          <p className="mt-1 text-[11px] text-emerald-50/80">{tokenSubtitle}</p>
        </button>
        </div>
        {rightsPolicy ? (
          <p className="mt-3 rounded-xl border border-white/10 bg-slate-950/45 p-2 text-[11px] leading-4 text-slate-400">
            Configuración técnica: propiedad {labelPolicy(rightsPolicy.claimMode)} · token {labelPolicy(rightsPolicy.tokenizationPolicy)} · marketplace {labelPolicy(rightsPolicy.marketplaceMode)}
          </p>
        ) : null}
        <p className="sun-cta-tip mt-3 text-[11px] text-slate-300">{gatedCopy}</p>
      </details>
      {pending ? <p className="text-xs text-cyan-200" aria-live="polite">Ejecutando acción...</p> : null}
      {lastActionMessage ? <p className="rounded-lg border border-emerald-300/30 bg-emerald-500/10 p-2 text-xs text-emerald-100" aria-live="polite">{lastActionMessage}</p> : null}
      {actionError ? <p className="rounded-lg border border-rose-300/30 bg-rose-500/10 p-2 text-xs text-rose-100" aria-live="assertive">{actionError}</p> : null}
      
      {claimAuthOpen ? (
        <form className="rounded-2xl border border-cyan-300/25 bg-slate-950/80 p-3 text-xs text-slate-200" aria-busy={claimAuthLoading} onSubmit={(event) => { event.preventDefault(); void (claimAuthStarted ? verifyClaimAuthAndRetry() : startClaimAuth()); }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-200">Validacion de compra</p>
              <h3 className="mt-1 text-sm font-black text-white">Confirma tu email o celular</h3>
              <p id="sun-claim-contact-help" className="mt-1 text-[11px] leading-5 text-slate-300">
                El codigo solo confirma el canal de contacto. La botella no se asocia a una cuenta ni propiedad sin comprobante aprobado y politica de marca.
              </p>
            </div>
            <button suppressHydrationWarning type="button" disabled={claimAuthLoading} onClick={() => { setClaimAuthOpen(false); primaryClaimButtonRef.current?.focus(); }} className="min-h-11 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 disabled:opacity-50">
              Cerrar
            </button>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-[1.1fr_0.9fr_auto]">
            <label className="grid gap-1">Email o celular
            <input
              suppressHydrationWarning
              ref={claimContactRef}
              autoComplete="username"
              disabled={claimAuthLoading || claimAuthStarted}
              aria-describedby="sun-claim-contact-help sun-claim-contact-validation"
              aria-invalid={!isClaimContactValid && Boolean(normalizedClaimContact)}
              value={claimContact}
              onChange={(event) => setClaimContact(event.target.value)}
              placeholder="WhatsApp (+54...) o Email"
              className="min-h-11 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-base text-white outline-hidden focus:border-cyan-300/50 disabled:opacity-60"
            />
            </label>
            {claimAuthStarted ? <label className="grid gap-1">Codigo recibido
            <input
              suppressHydrationWarning
              ref={claimCodeRef}
              autoComplete="one-time-code"
              inputMode="numeric"
              disabled={claimAuthLoading}
              aria-invalid={Boolean(claimAuthError)}
              aria-describedby={claimAuthError ? "sun-claim-auth-error" : undefined}
              value={claimCode}
              onChange={(event) => setClaimCode(event.target.value)}
              placeholder={claimAuthStarted ? "Codigo recibido" : "Codigo"}
              className="min-h-11 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-base text-white outline-hidden focus:border-cyan-300/50 disabled:opacity-60"
            />
            </label> : null}
            <button
              suppressHydrationWarning
              type="submit"
              disabled={claimAuthLoading || !isClaimContactValid || (claimAuthStarted && !isClaimCodeValid)}
              className="rounded-xl border border-cyan-300/35 bg-cyan-500/10 px-4 py-2 font-bold text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {claimAuthLoading ? "Validando..." : claimAuthStarted ? "Confirmar" : "Enviar codigo"}
            </button>
          </div>
          <p id="sun-claim-contact-validation" className="mt-2 text-[11px] text-amber-200">{!isClaimContactValid && normalizedClaimContact ? "Usa un email valido o un celular con codigo de pais." : ""}</p>
          {claimAuthStarted ? <button type="button" disabled={claimAuthLoading} onClick={() => { setClaimAuthStarted(false); setClaimCode(""); setClaimAuthError(""); setClaimAuthMessage(""); }} className="min-h-11 rounded-lg border border-white/15 px-3 py-2 text-xs disabled:opacity-50">Usar otro contacto o pedir un nuevo codigo</button> : null}
          {claimAuthLoading ? <p role="status" className="mt-2 text-xs text-cyan-100">{claimAuthStarted ? "Confirmando el codigo…" : "Solicitando el envio del codigo…"}</p> : null}
          {claimAuthMessage ? <p role="status" className="mt-2 text-[11px] text-cyan-100">{claimAuthMessage}</p> : null}
          {claimAuthError ? <p id="sun-claim-auth-error" role="alert" className="mt-2 rounded-lg border border-rose-300/30 bg-rose-500/10 p-2 text-[11px] text-rose-100">{claimAuthError}</p> : null}
          
        </form>
      ) : null}
      {lastTraceId ? <p className="text-[11px] text-slate-400">trace_id: <span className="font-mono">{lastTraceId}</span></p> : null}
      {provenance?.timeline?.length ? (
        <details className="rounded border border-cyan-300/15 bg-slate-950/45 p-2 text-[11px] text-slate-200">
          <summary className="cursor-pointer font-semibold text-cyan-100">Historial del registro</summary>
          <ul className="mt-2 v3-space-y-1">
            {provenance.timeline.map((item, index) => (
              <li key={`${String(item.stage || "stage")}-${index}`}>
                <span className="text-white">{String(item.stage || "-")}</span> · {String(item.status || "-")}
                {item.at ? ` · ${item.at}` : ""}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {status ? (
        <details className="rounded border border-white/10 bg-slate-950/55 p-2 text-[11px] text-slate-300">
          <summary className="cursor-pointer font-semibold text-slate-100">Detalle tecnico</summary>
          <pre className="mt-2 overflow-x-auto text-slate-300">{status}</pre>
        </details>
      ) : null}
      {showTokenModal ? (
        <div ref={tokenModalRef} role="dialog" aria-modal="true" aria-labelledby="sun-token-modal-title" className="rounded-xl border border-emerald-300/30 bg-slate-950/90 p-3 text-xs text-slate-200">
          <p id="sun-token-modal-title" className="font-semibold text-emerald-100">Registro digital opcional · sujeto a confirmación</p>
          <p className="mt-1 text-slate-300">{tokenModalCopy}</p>
          <ul className="mt-2 list-disc pl-4 text-[11px] text-slate-300">
            <li>Solicitarlo es opcional y está sujeto a la política de la marca, documentación y confirmación de la transacción.</li>
            <li>La lectura NFC y la consulta del producto siguen disponibles sin este registro.</li>
          </ul>
          <input suppressHydrationWarning
            ref={emailInputRef}
            value={leadEmail}
            onChange={(event) => setLeadEmail(event.target.value)}
            placeholder="Email de contacto"
            aria-label="Email de contacto"
            type="email"
            autoComplete="email"
            inputMode="email"
            aria-invalid={Boolean(leadEmail.trim()) && !isEmailValid}
            className="mt-2 w-full rounded border border-white/10 bg-slate-900 px-2 py-1 text-white"
          />
          {leadEmail.trim() && !isEmailValid ? <p className="mt-1 text-[11px] text-rose-300">Ingresá un email válido para guardar el interés.</p> : null}
          <div className="mt-2 flex gap-2">
            <button suppressHydrationWarning disabled={pending || !leadEmail.trim() || !isEmailValid} onClick={() => void saveTokenizationLead()} className="rounded border border-emerald-300/40 bg-emerald-500/10 px-3 py-1 text-emerald-100 disabled:cursor-not-allowed disabled:opacity-60">{getButtonLabel("Guardar interés", "tokenization")}</button>
            <button suppressHydrationWarning onClick={() => setShowTokenModal(false)} className="rounded border border-white/20 px-3 py-1 text-white">Cerrar</button>
          </div>
          {leadSaved ? <p className="mt-2 text-emerald-300">Solicitud registrada para revisión.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
