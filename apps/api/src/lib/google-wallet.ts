// Pase de Google Wallet para un producto autenticado por tap NFC.
// El pase muestra lo que ya es público en el pasaporte (producto, lote, estado, prueba en cadena)
// y nunca datos del consumidor. Se firma con la cuenta de servicio del emisor; sin credenciales, no se emite.
import { createHash, createSign } from "node:crypto";

export const GOOGLE_WALLET_SAVE_URL = "https://pay.google.com/gp/v/save/";
export const GOOGLE_WALLET_ORIGINS = ["https://nexid.lat", "https://www.nexid.lat"];

export type GoogleWalletServiceAccount = { client_email: string; private_key: string };
export type GoogleWalletConfig = { issuerId: string; serviceAccount: GoogleWalletServiceAccount };

export type WalletPassInput = {
  tenantSlug: string;
  tenantName: string;
  bid: string;
  uidHex: string;
  productName: string;
  subtitle: string | null;
  verifiedAt: string;
  authenticityLabel: string;
  imageUrl: string | null;
  passportUrl: string;
  elabelUrl: string | null;
  /** Historia del producto publicada (etapas y sensores), si existe. */
  journeyUrl?: string | null;
  anchor: { network: string; txHash: string; explorerUrl: string } | null;
  locale: "es" | "en" | "pt";
};

const ISSUER_ID_RE = /^\d{6,25}$/;

/** Lee la configuración de variables de entorno. Devuelve null si falta algo: el pase no se ofrece. */
export function readGoogleWalletConfig(env: Record<string, string | undefined> = process.env): GoogleWalletConfig | null {
  const issuerId = String(env.GOOGLE_WALLET_ISSUER_ID || "").trim();
  const raw = String(env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON || "").trim();
  if (!ISSUER_ID_RE.test(issuerId) || !raw) return null;
  try {
    const parsed = JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8")) as Record<string, unknown>;
    const client_email = typeof parsed.client_email === "string" ? parsed.client_email.trim() : "";
    const private_key = typeof parsed.private_key === "string" ? parsed.private_key.replace(/\\n/g, "\n") : "";
    if (!/^[^@\s]+@[^@\s]+\.iam\.gserviceaccount\.com$/.test(client_email) || !private_key.includes("PRIVATE KEY")) return null;
    return { issuerId, serviceAccount: { client_email, private_key } };
  } catch {
    return null;
  }
}

function idSuffix(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9_.-]/g, "_").slice(0, 60) || "x";
}

export function walletClassId(issuerId: string, tenantSlug: string) {
  return `${issuerId}.nexid_${idSuffix(tenantSlug)}`;
}

/** Un objeto por botella: si se vuelve a guardar, se actualiza el mismo pase. */
export function walletObjectId(issuerId: string, tenantSlug: string, bid: string, uidHex: string) {
  const digest = createHash("sha256").update(`${tenantSlug}|${bid}|${uidHex.toUpperCase()}`).digest("hex").slice(0, 32);
  return `${issuerId}.nx_${digest}`;
}

const COPY = {
  es: { auth: "Autenticidad", lot: "Lote", chain: "Prueba en blockchain", passport: "Ver pasaporte del producto", elabel: "Ingredientes e información nutricional", explorer: "Ver transacción", verifiedOn: "Verificado por tap NFC el", qr: "Escaneá para ver el pasaporte", journey: "Historia del producto: etapas y sensores", qrTitle: "¿Para qué sirve el QR?", qrBody: "Cualquiera puede escanearlo para ver el pasaporte de esta botella. No es un cupón: si la botella trae premio, se guarda en un pase aparte.", how: "Cómo canjear", howBody: "Mostrá este QR en la bodega o el evento. El personal lo escanea y el premio queda usado: vale una sola vez." },
  en: { auth: "Authenticity", lot: "Batch", chain: "Blockchain proof", passport: "Open product passport", elabel: "Ingredients and nutrition", explorer: "View transaction", verifiedOn: "Verified by NFC tap on", qr: "Scan to open the passport", journey: "Product story: stages and sensors", qrTitle: "What is the QR for?", qrBody: "Anyone can scan it to open this bottle's passport. It is not a coupon: if the bottle has a prize, it is saved as a separate pass.", how: "How to redeem", howBody: "Show this QR at the winery or event. Staff scan it and the prize is marked as used: it works once." },
  pt: { auth: "Autenticidade", lot: "Lote", chain: "Prova em blockchain", passport: "Abrir passaporte do produto", elabel: "Ingredientes e informação nutricional", explorer: "Ver transação", verifiedOn: "Verificado por toque NFC em", qr: "Escaneie para ver o passaporte", journey: "História do produto: etapas e sensores", qrTitle: "Para que serve o QR?", qrBody: "Qualquer pessoa pode escaneá-lo para ver o passaporte desta garrafa. Não é um cupom: se a garrafa tiver prêmio, ele fica em um passe separado.", how: "Como resgatar", howBody: "Mostre este QR na vinícola ou no evento. A equipe o escaneia e o prêmio fica usado: vale uma única vez." },
} as const;

const localized = (value: string, language: string) => ({ defaultValue: { language, value: value.slice(0, 120) } });

export function shortHash(value: string) {
  return value.length > 14 ? `${value.slice(0, 8)}…${value.slice(-4)}` : value;
}

export function buildGoogleWalletPass(issuerId: string, input: WalletPassInput) {
  const c = COPY[input.locale];
  const language = input.locale === "pt" ? "pt-BR" : input.locale === "en" ? "en" : "es";
  const date = new Date(input.verifiedAt);
  const dateLabel = Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : input.verifiedAt.slice(0, 10);
  const classId = walletClassId(issuerId, input.tenantSlug);
  const textModulesData = [
    { id: "authenticity", header: c.auth, body: `${input.authenticityLabel}. ${c.verifiedOn} ${dateLabel}.` },
    { id: "batch", header: c.lot, body: input.bid },
    { id: "qr", header: c.qrTitle, body: c.qrBody },
    ...(input.anchor ? [{ id: "chain", header: c.chain, body: `${input.anchor.network} · ${shortHash(input.anchor.txHash)}` }] : []),
  ];
  const uris = [
    { id: "passport", uri: input.passportUrl, description: c.passport },
    ...(input.journeyUrl ? [{ id: "journey", uri: input.journeyUrl, description: c.journey }] : []),
    ...(input.elabelUrl ? [{ id: "elabel", uri: input.elabelUrl, description: c.elabel }] : []),
    ...(input.anchor ? [{ id: "explorer", uri: input.anchor.explorerUrl, description: c.explorer }] : []),
  ];
  const genericClass = { id: classId };
  const genericObject: Record<string, unknown> = {
    id: walletObjectId(issuerId, input.tenantSlug, input.bid, input.uidHex),
    classId,
    state: "ACTIVE",
    cardTitle: localized(input.tenantName, language),
    header: localized(input.productName, language),
    ...(input.subtitle ? { subheader: localized(input.subtitle, language) } : {}),
    hexBackgroundColor: "#3a0f1b",
    logo: { sourceUri: { uri: "https://nexid.lat/nexid-mark-512.png" }, contentDescription: localized("nexID", language) },
    ...(input.imageUrl ? { heroImage: { sourceUri: { uri: input.imageUrl }, contentDescription: localized(input.productName, language) } } : {}),
    textModulesData,
    linksModuleData: { uris },
    barcode: { type: "QR_CODE", value: input.passportUrl, alternateText: c.qr },
  };
  return { genericClass, genericObject };
}

function base64url(input: Buffer | string) {
  return Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

/** Firma el JWT "savetowallet" (RS256) y devuelve el enlace para guardar el pase. */
export function googleWalletSaveClaims(serviceAccountEmail: string, pass: ReturnType<typeof buildGoogleWalletPass>, now = Math.floor(Date.now() / 1000)) {
  return {
    iss: serviceAccountEmail,
    aud: "google",
    typ: "savetowallet",
    iat: now,
    origins: GOOGLE_WALLET_ORIGINS,
    payload: { genericClasses: [pass.genericClass], genericObjects: [pass.genericObject] },
  };
}

export function googleWalletSaveUrlFromJwt(jwt: string) {
  return `${GOOGLE_WALLET_SAVE_URL}${jwt}`;
}

export function signGoogleWalletSaveUrl(config: GoogleWalletConfig, pass: ReturnType<typeof buildGoogleWalletPass>, now = Math.floor(Date.now() / 1000)) {
  const header = { alg: "RS256", typ: "JWT" };
  const claims = googleWalletSaveClaims(config.serviceAccount.client_email, pass, now);
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(config.serviceAccount.private_key);
  return `${GOOGLE_WALLET_SAVE_URL}${unsigned}.${base64url(signature)}`;
}

export function polygonExplorerUrl(network: string, txHash: string) {
  const base = /amoy/i.test(network) ? "https://amoy.polygonscan.com/tx/" : "https://polygonscan.com/tx/";
  return `${base}${txHash}`;
}

/** Cupón de premio (tipo "Oferta" de Google Wallet): se agrupa aparte de las tarjetas de pago y lleva el QR de canje. */
export function buildGoogleWalletPrizeOffer(issuerId: string, input: {
  tenantSlug: string; tenantName: string; campaignId: string; code: string; title: string; details: string | null;
  redeemUntil: string | null; passportUrl: string; legalTermsUrl: string | null; locale: "es" | "en" | "pt";
}) {
  const language = input.locale === "pt" ? "pt-BR" : input.locale === "en" ? "en" : "es";
  const classId = `${issuerId}.prize_${idSuffix(input.tenantSlug)}_${idSuffix(input.campaignId.replace(/-/g, "")).slice(0, 24)}`;
  const offerClass = {
    id: classId,
    issuerName: input.tenantName.slice(0, 60),
    provider: input.tenantName.slice(0, 60),
    title: input.title.slice(0, 60),
    redemptionChannel: "INSTORE",
    reviewStatus: "UNDER_REVIEW",
    ...(input.details ? { details: input.details.slice(0, 300) } : {}),
    ...(input.legalTermsUrl ? { finePrint: input.locale === "en" ? `Terms: ${input.legalTermsUrl}` : input.locale === "pt" ? `Regulamento: ${input.legalTermsUrl}` : `Bases y condiciones: ${input.legalTermsUrl}` } : {}),
    hexBackgroundColor: "#3a0f1b",
    localizedTitle: localized(input.title, language),
  };
  const offerObject: Record<string, unknown> = {
    id: `${issuerId}.code_${input.code.replace(/[^A-Z0-9]/g, "").toLowerCase()}`,
    classId,
    state: "ACTIVE",
    barcode: { type: "QR_CODE", value: input.code, alternateText: input.code },
    textModulesData: [{ id: "how", header: COPY[input.locale].how, body: COPY[input.locale].howBody }],
    ...(input.redeemUntil ? { validTimeInterval: { end: { date: input.redeemUntil } } } : {}),
    linksModuleData: { uris: [{ id: "passport", uri: input.passportUrl, description: COPY[input.locale].passport }] },
  };
  return { offerClass, offerObject };
}

export function googleWalletOfferSaveClaims(serviceAccountEmail: string, offer: ReturnType<typeof buildGoogleWalletPrizeOffer>, now = Math.floor(Date.now() / 1000)) {
  return { iss: serviceAccountEmail, aud: "google", typ: "savetowallet", iat: now, origins: GOOGLE_WALLET_ORIGINS, payload: { offerClasses: [offer.offerClass], offerObjects: [offer.offerObject] } };
}

/** Producto del pase: la ficha de la unidad manda sobre la del lote; si cambia el producto no se hereda cosecha ni varietal ajenos. */
export function walletProductForUnit(batchProduct: Record<string, unknown>, unit: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const t = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
  const name = t(unit?.product_name);
  if (!name) return batchProduct;
  const same = name.toLowerCase() === t(batchProduct.name).toLowerCase();
  return { ...batchProduct, name, vintage: t(unit?.vintage) || (same ? batchProduct.vintage : ""), varietal: t(unit?.grape_varietal) || (same ? batchProduct.varietal : "") };
}
