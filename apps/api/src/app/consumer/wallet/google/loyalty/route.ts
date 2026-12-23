export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { getConsumerFromRequest } from "../../../../../lib/consumer-auth";
import { enforceConsumerMutationOrigin } from "../../../../../lib/consumer-mutation-origin";
import { enforceCriticalRateLimit } from "../../../../../lib/critical-rate-limit";
import { RequestBodyTooLargeError, readBoundedJsonBody } from "../../../../../lib/bounded-request-body";
import { json } from "../../../../../lib/http";
import { googleWalletSaveUrlFromJwt } from "../../../../../lib/google-wallet";
import { buildLoyaltyCard, loyaltySaveClaims } from "../../../../../lib/google-wallet-loyalty";
import { readLoyaltyCard, scheduleLoyaltyCardRefresh } from "../../../../../lib/google-wallet-loyalty-service";
import { readGoogleWalletFederationConfig, signJwtWithFederatedServiceAccount, vercelOidcToken } from "../../../../../lib/google-wallet-signer";

const NO_STORE = { "cache-control": "private, no-store, max-age=0" };

export async function GET(req: Request) {
  return json({ ok: true, available: Boolean(readGoogleWalletFederationConfig() && vercelOidcToken(req)) }, 200, { "cache-control": "private, max-age=60" });
}

// Enlace para guardar la tarjeta del club de una marca. Solo para el titular con sesión y membresía activa.
export async function POST(req: Request) {
  const crossSite = enforceConsumerMutationOrigin(req);
  if (crossSite) return crossSite;
  const consumer = await getConsumerFromRequest(req);
  if (!consumer) return json({ ok: false, error: "unauthorized" }, 401, NO_STORE);
  const limited = await enforceCriticalRateLimit(req, { rateClass: "public_write", tenantId: "consumer", subjectId: `consumer:${consumer.id}:wallet-loyalty` });
  if (limited) return limited;
  const config = readGoogleWalletFederationConfig(), oidc = vercelOidcToken(req);
  if (!config || !oidc) return json({ ok: false, error: "wallet_not_configured" }, 503, NO_STORE);
  let body: Record<string, unknown>;
  try { body = await readBoundedJsonBody<Record<string, unknown>>(req, 2048); } catch (error) {
    const tooLarge = error instanceof RequestBodyTooLargeError;
    return json({ ok: false, error: tooLarge ? "request_body_too_large" : "invalid_json" }, tooLarge ? 413 : 400, NO_STORE);
  }
  const tenantSlug = typeof body?.tenant === "string" ? body.tenant.trim().toLowerCase() : "";
  if (!/^[a-z0-9][a-z0-9._-]{0,119}$/.test(tenantSlug)) return json({ ok: false, error: "invalid_tenant" }, 400, NO_STORE);
  const card = await readLoyaltyCard({ consumerId: String(consumer.id), tenantSlug });
  if (!card) return json({ ok: false, error: "club_not_available" }, 409, NO_STORE);
  try {
    const saveUrl = googleWalletSaveUrlFromJwt(await signJwtWithFederatedServiceAccount(config, oidc, loyaltySaveClaims(config.serviceAccountEmail, buildLoyaltyCard(config.issuerId, card))));
    // Si ya la tenía guardada, el enlace no cambia el saldo: se pone al día aparte y sin avisar.
    await scheduleLoyaltyCardRefresh(req, { consumerId: String(consumer.id), tenantId: card.tenantId, notify: false });
    return json({ ok: true, saveUrl }, 200, NO_STORE);
  } catch {
    return json({ ok: false, error: "wallet_sign_unavailable" }, 503, NO_STORE);
  }
}
