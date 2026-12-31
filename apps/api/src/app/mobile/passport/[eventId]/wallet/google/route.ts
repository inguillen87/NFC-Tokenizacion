export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { walletProductForUnit } from "../../../../../../lib/google-wallet";
import { json } from "../../../../../../lib/http";
import { sql } from "../../../../../../lib/db";
import { getTapEvent } from "../../../../../../lib/loyalty-service";
import { isClaimableOwnershipResult, matchesOwnershipBatch, matchesOwnershipTenant } from "../../../../../../lib/ownership-policy";
import { enforceCriticalRateLimit } from "../../../../../../lib/critical-rate-limit";
import { RequestBodyTooLargeError, readBoundedJsonBody } from "../../../../../../lib/bounded-request-body";
import { consumeSunFreshHandoff } from "../../../../../../lib/sun-fresh-handoff";
import { evaluateTapCommercialRights, readCurrentTapCommercialRights } from "../../../../../../lib/tap-commercial-rights";
import { buildGoogleWalletPass, googleWalletSaveClaims, googleWalletSaveUrlFromJwt, polygonExplorerUrl, readGoogleWalletConfig, signGoogleWalletSaveUrl } from "../../../../../../lib/google-wallet";
import { readGoogleWalletFederationConfig, signJwtWithFederatedServiceAccount, vercelOidcToken } from "../../../../../../lib/google-wallet-signer";

/** Preferimos federación sin claves; una clave JSON solo queda como alternativa. */
function walletSigning() {
  const federation = readGoogleWalletFederationConfig();
  if (federation) return { kind: "federation" as const, issuerId: federation.issuerId, federation };
  const key = readGoogleWalletConfig();
  if (key) return { kind: "key" as const, issuerId: key.issuerId, key };
  return null;
}

const NO_STORE = { "cache-control": "private, no-store, max-age=0" };

// Emite el enlace "Agregar a Google Wallet" solo tras un tap NFC auténtico y fresco.
export async function POST(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const signing = walletSigning();
  if (!signing) return json({ ok: false, error: "wallet_not_configured" }, 503, NO_STORE);
  const oidc = signing.kind === "federation" ? vercelOidcToken(req) : null;
  if (signing.kind === "federation" && !oidc) return json({ ok: false, error: "wallet_not_configured" }, 503, NO_STORE);
  const { eventId } = await params;
  const limited = await enforceCriticalRateLimit(req, { rateClass: "public_write", tenantId: "consumer", subjectId: `wallet-google:${eventId}` });
  if (limited) return limited;
  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonBody<Record<string, unknown>>(req, 8 * 1024);
  } catch (error) {
    const tooLarge = error instanceof RequestBodyTooLargeError;
    return json({ ok: false, error: tooLarge ? "request_body_too_large" : "invalid_json" }, tooLarge ? 413 : 400, NO_STORE);
  }
  const tapEvent = await getTapEvent(eventId);
  if (!tapEvent) return json({ ok: false, error: "event_not_found" }, 404, NO_STORE);
  if (!matchesOwnershipTenant({ eventTenantId: tapEvent.tenant_id, eventTenantSlug: tapEvent.tenant_slug, requestedTenantSlug: body.tenantSlug as string | undefined, requestedTenant: body.tenant as string | undefined })) {
    return json({ ok: false, error: "tenant_mismatch" }, 403, NO_STORE);
  }
  if (!matchesOwnershipBatch({ eventBid: tapEvent.bid, requestedBid: body.bid as string | undefined })) return json({ ok: false, error: "tenant_batch_mismatch" }, 403, NO_STORE);
  if (!evaluateTapCommercialRights(tapEvent).allowed || !isClaimableOwnershipResult(String(tapEvent.result || ""))) return json({ ok: false, error: "tap_not_eligible" }, 409, NO_STORE);
  const capability = await consumeSunFreshHandoff(req, body, {
    eventId: String(tapEvent.id), bid: String(tapEvent.bid || ""), uidHex: String(tapEvent.uid_hex || ""), readCounter: tapEvent.sdm_read_ctr,
  }, "wallet_google_pass");
  if (!capability.ok) return json({ ok: false, error: "fresh_tap_capability_required", fresh_token_status: capability.reason }, 403, NO_STORE);
  const rights = await readCurrentTapCommercialRights(tapEvent.id);
  if (!rights.allowed) return json({ ok: false, error: rights.reason, fresh_tap_required: true }, 409, NO_STORE);

  const tenantSlug = String(tapEvent.tenant_slug || "");
  const bid = String(tapEvent.bid || "");
  const uidHex = String(tapEvent.uid_hex || "").toUpperCase();
  const [info] = await sql`
    SELECT t.name AS tenant_name,
           -- La ficha que la empresa edita en el panel manda sobre la copia vieja de sun.product: el pase muestra
           -- el mismo nombre e imagen que el pasaporte y la historia pública.
           (CASE WHEN jsonb_typeof(b.sdm_config->'sun'->'product') = 'object' THEN b.sdm_config->'sun'->'product' ELSE '{}'::jsonb END)
             || jsonb_strip_nulls(jsonb_build_object(
               'name', NULLIF(b.sdm_config->>'product_name', ''),
               'vintage', NULLIF(b.sdm_config->>'vintage', ''),
               'varietal', COALESCE(NULLIF(b.sdm_config->>'grape_varietal', ''), NULLIF(b.sdm_config->>'varietal', '')),
               'image', NULLIF(b.sdm_config->>'image_url', '')
             )) AS product,
           (b.sdm_config->'sun'->'elabel'->>'published') = 'true' AS elabel_published,
           (b.sdm_config->'sun'->'journey'->>'published') = 'true' AS journey_published
    FROM batches b JOIN tenants t ON t.id = b.tenant_id
    WHERE b.id = ${tapEvent.batch_id} LIMIT 1`;
  const [anchor] = await sql`
    SELECT network, tx_hash FROM tokenization_requests
    WHERE bid = ${bid} AND UPPER(uid_hex) = ${uidHex} AND status = 'anchored' AND tx_hash ~ '^0x[0-9a-fA-F]{64}$'
    ORDER BY processed_at DESC NULLS LAST LIMIT 1`;
  // Si esta unidad tiene ficha propia, el pase lleva su producto (el mismo que muestra el pasaporte), no el genérico del lote.
  const [unit] = await sql`
    SELECT tp.product_name, tp.vintage, tp.grape_varietal FROM tags tg JOIN tag_profiles tp ON tp.tag_id = tg.id
    WHERE tg.batch_id = ${tapEvent.batch_id} AND UPPER(tg.uid_hex) = ${uidHex} LIMIT 1`.catch(() => []);
  const batchProduct = (info?.product && typeof info.product === "object" ? info.product : {}) as Record<string, unknown>;
  const product = walletProductForUnit(batchProduct, unit);
  const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
  const image = text(product.image || product.imageUrl || product.image_url);
  const locale = body.locale === "en" ? "en" : body.locale === "pt" || body.locale === "pt-BR" ? "pt" : "es";
  const pass = buildGoogleWalletPass(signing.issuerId, {
    tenantSlug, tenantName: text(info?.tenant_name) || tenantSlug, bid, uidHex,
    productName: text(product.name) || bid,
    subtitle: [text(product.vintage) && (locale === "en" ? `Vintage ${text(product.vintage)}` : locale === "pt" ? `Safra ${text(product.vintage)}` : `Cosecha ${text(product.vintage)}`), text(product.varietal)].filter(Boolean).join(" · ") || null,
    verifiedAt: new Date(tapEvent.created_at || Date.now()).toISOString(),
    authenticityLabel: locale === "en" ? "Authentic NFC seal" : locale === "pt" ? "Selo NFC autêntico" : "Sello NFC auténtico",
    imageUrl: /^https:\/\/[^\s]{1,500}$/.test(image) ? image : null,
    passportUrl: `https://nexid.lat/sun?${new URLSearchParams({ bid, qr: "1" })}`,
    journeyUrl: info?.journey_published ? `https://nexid.lat/historia/${encodeURIComponent(tenantSlug)}/${encodeURIComponent(bid)}` : null,
    elabelUrl: info?.elabel_published ? `https://nexid.lat/e/${encodeURIComponent(tenantSlug)}/${encodeURIComponent(bid)}` : null,
    anchor: anchor ? { network: /amoy/i.test(String(anchor.network)) ? "Polygon Amoy" : "Polygon", txHash: String(anchor.tx_hash), explorerUrl: polygonExplorerUrl(String(anchor.network), String(anchor.tx_hash)) } : null,
    locale,
  });
  try {
    const saveUrl = signing.kind === "federation"
      ? googleWalletSaveUrlFromJwt(await signJwtWithFederatedServiceAccount(signing.federation, oidc!, googleWalletSaveClaims(signing.federation.serviceAccountEmail, pass)))
      : signGoogleWalletSaveUrl(signing.key, pass);
    return json({ ok: true, saveUrl }, 200, NO_STORE);
  } catch {
    // La capacidad del tap ya se consumió: el comprador debe volver a tocar la etiqueta.
    return json({ ok: false, error: "wallet_sign_unavailable", fresh_tap_required: true }, 503, NO_STORE);
  }
}

// El pasaporte pregunta si conviene mostrar el botón; no revela credenciales.
export async function GET(req: Request) {
  const signing = walletSigning();
  const available = Boolean(signing && (signing.kind === "key" || vercelOidcToken(req)));
  return json({ ok: true, available }, 200, { "cache-control": "private, max-age=60" });
}
