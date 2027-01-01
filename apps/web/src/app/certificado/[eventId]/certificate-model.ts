export type CertificateFactor = { label?: string; ok?: boolean };
export type CertificateTimelineItem = { eventId?: string; result?: string | null; city?: string | null; country?: string | null; at?: string | null };
export type ChainCheck = { state?: "linked" | "unlinked" | "missing" | "unavailable"; receipt?: string | null; observedAt?: string | null };

export type Certificate = {
  id?: string;
  publicUrl?: string;
  /** Lectura simulada de la empresa de muestra. */
  demonstration?: boolean;
  links?: { certificateUrl?: string | null; walletUrl?: string | null; marketplaceUrl?: string | null; explorerUrl?: string | null };
  verification?: {
    state?: string;
    nfcMessageValidated?: boolean;
    /** @deprecated Compatibilidad: nunca es prueba de autenticidad física. */
    tagMessageValidated?: boolean;
    actionEligible?: boolean;
    resultCode?: string;
  };
  product?: { name?: string | null; brand?: string | null; sku?: string | null; imageUrl?: string | null; vertical?: string | null; vintage?: string | null; varietal?: string | null; batch?: string | null };
  tenant?: { slug?: string | null; name?: string | null; clubName?: string | null };
  tap?: { eventId?: string; result?: string | null; at?: string | null; city?: string | null; country?: string | null; scans?: number | string | null };
  origin?: { label?: string | null };
  identity?: { uidMasked?: string | null; bid?: string | null };
  ownership?: { claimed?: boolean; actionEligible?: boolean; claimedAt?: string | null };
  tokenization?: { status?: string | null; network?: string | null; txHash?: string | null; tokenId?: string | null; processedAt?: string | null; explorerUrl?: string | null; chainCheck?: ChainCheck | null };
  trust?: { factors?: CertificateFactor[] };
  timeline?: CertificateTimelineItem[];
};

export type StepState = "ok" | "wait" | "bad" | "none";
export type CertificateStep = { title: string; text: string; state: StepState };

export function fmtDate(value?: string | null, withTime = true) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "Sin fecha";
  return date.toLocaleString("es-AR", { dateStyle: "medium", ...(withTime ? { timeStyle: "short", hour12: false } : {}), timeZone: "America/Argentina/Buenos_Aires" } as Intl.DateTimeFormatOptions);
}

const RESULT_LABEL: Record<string, string> = {
  VALID: "Lectura válida", OPENED: "Etiqueta abierta", VALID_OPENED: "Etiqueta abierta", REPLAY_SUSPECT: "Enlace repetido", DUPLICATE: "Enlace repetido",
  TAMPER: "Precinto para revisar", TAMPERED: "Precinto para revisar", INVALID: "Lectura no válida", BLOCKED: "Lectura bloqueada",
};
export function resultLabel(value?: string | null) {
  const code = String(value || "").trim().toUpperCase();
  return RESULT_LABEL[code] || (code.includes("TAMPER") ? RESULT_LABEL.TAMPER : code.includes("OPEN") ? RESULT_LABEL.OPENED : "Lectura registrada");
}

/** Lo que se puede afirmar, en una frase, antes que cualquier detalle. */
export function certificateVerdict(cert: Certificate): { tone: "good" | "warn" | "bad"; title: string; text: string } {
  // nfcMessageValidated valida el mensaje de la etiqueta; no confirma autenticidad física.
  const validated = cert.verification?.nfcMessageValidated === true || cert.verification?.tagMessageValidated === true;
  const state = String(cert.verification?.state || "");
  const brand = cert.product?.brand || cert.tenant?.name || "la marca";
  if (validated && cert.demonstration) return { tone: "good", title: "Certificado de demostración", text: `La lectura es simulada: muestra cómo se ve el certificado de un producto de ${brand}.` };
  if (validated && /open_reported|opened/.test(state) && !/closed/.test(state)) return { tone: "good", title: "Lectura validada, etiqueta abierta", text: `El mensaje de la etiqueta es válido y avisa que ya fue abierta. Es lo esperado si alguien ya abrió el producto de ${brand}.` };
  if (validated) return { tone: "good", title: "Lectura validada", text: `nexID comprobó el mensaje de la etiqueta de este producto de ${brand}.` };
  if (state === "replay_blocked") return { tone: "bad", title: "Este enlace ya se usó", text: "Repite una lectura anterior, así que no prueba nada nuevo. Acercá el teléfono a la etiqueta para tener una lectura propia." };
  if (state === "tamper_review") return { tone: "warn", title: "Hay que revisar el precinto", text: "La etiqueta avisó un cambio en el precinto. Consultá con la marca antes de usar o comprar el producto." };
  return { tone: "warn", title: "Lectura sin validar", text: "Este registro no alcanza como prueba y no confirma autenticidad. Acercá el teléfono a la etiqueta para hacer una lectura nueva." };
}

export function certificateSteps(cert: Certificate): CertificateStep[] {
  const validated = certificateVerdict(cert).tone === "good";
  const tap = cert.tap || {}, token = cert.tokenization || {}, check = token.chainCheck || null;
  const place = [tap.city, tap.country].filter(Boolean).join(", ");
  const minted = Boolean(token.tokenId && token.txHash);
  const status = String(token.status || "none").toLowerCase();
  const network = String(token.network || "").toLowerCase().includes("amoy") ? "Polygon (red de prueba)" : "Polygon";
  const number = `N.º ${token.tokenId}`;
  const chain: CertificateStep = minted
    ? check?.state === "linked"
      ? { title: `Certificado en ${network}`, text: `${number}. Lo leímos recién en la red y es de esta etiqueta.`, state: "ok" }
      : check?.state === "unlinked" || check?.state === "missing"
        ? { title: `Certificado en ${network}`, text: check.state === "missing" ? `${number} no aparece en la red.` : `${number} existe, pero su huella no es la de esta etiqueta.`, state: "bad" }
        : { title: `Certificado en ${network}`, text: `${number}. Ahora no pudimos leer la red: abrilo en Polygonscan para comprobarlo.`, state: "wait" }
    : ["pending", "processing", "pending_retry"].includes(status)
      ? { title: "Certificado en Polygon", text: "Está pedido. Aparece acá cuando se emita.", state: "wait" }
      : status === "reconciling"
        ? { title: "Certificado en Polygon", text: "Lo estamos confirmando con la red.", state: "wait" }
        : status === "simulated"
          ? { title: "Certificado en Polygon", text: "Fue un ensayo: no hay certificado en la red.", state: "none" }
          : { title: "Certificado en Polygon", text: "Este producto no tiene uno. Es opcional y lo decide la marca.", state: "none" };
  return [
    { title: cert.demonstration ? "Lectura de demostración" : resultLabel(tap.result), text: [place, fmtDate(tap.at)].filter(Boolean).join(" · "), state: validated ? "ok" : "bad" },
    cert.ownership?.claimed
      ? { title: "Guardado a nombre de su dueño", text: `En nexID${cert.ownership.claimedAt ? `, el ${fmtDate(cert.ownership.claimedAt, false)}` : ""}. No mostramos quién es.`, state: "ok" }
      : { title: "Todavía sin dueño registrado", text: validated ? "Quien tenga el producto puede guardarlo a su nombre con una lectura nueva." : "Hace falta una lectura válida para guardarlo.", state: "none" },
    chain,
  ];
}

/** Dibujo de seguridad, distinto para cada certificado: sale de su número, no es una prueba. */
export function certificateRosette(seed: string) {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  const lobes = 5 + (hash % 6), depth = 0.16 + ((hash >>> 5) % 10) / 60, twist = 2 + ((hash >>> 9) % 3);
  const points = Array.from({ length: 145 }, (_, index) => {
    const t = (index / 144) * Math.PI * 2;
    const radius = 100 * (1 - depth) + 100 * depth * Math.sin(lobes * t) * Math.cos(twist * t);
    return `${(Math.cos(t) * radius).toFixed(1)} ${(Math.sin(t) * radius).toFixed(1)}`;
  });
  return { path: `M${points.join("L")}Z`, copies: 10, step: 360 / lobes / 10 };
}
