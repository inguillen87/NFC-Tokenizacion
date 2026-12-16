export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import QRCode from "qrcode";
import { json } from "../../../../../lib/http";
import { sql } from "../../../../../lib/db";
import { getTapEvent } from "../../../../../lib/loyalty-service";
import { isClaimableOwnershipResult, matchesOwnershipBatch, matchesOwnershipTenant } from "../../../../../lib/ownership-policy";
import { enforceCriticalRateLimit } from "../../../../../lib/critical-rate-limit";
import { RequestBodyTooLargeError, readBoundedJsonBody } from "../../../../../lib/bounded-request-body";
import { consumeSunFreshHandoff } from "../../../../../lib/sun-fresh-handoff";
import { evaluateTapCommercialRights } from "../../../../../lib/tap-commercial-rights";
import { claimUnitPrize } from "../../../../../lib/unit-prizes";
import { buildGoogleWalletPrizeOffer, googleWalletOfferSaveClaims, googleWalletSaveUrlFromJwt } from "../../../../../lib/google-wallet";
import { readGoogleWalletFederationConfig, signJwtWithFederatedServiceAccount, vercelOidcToken } from "../../../../../lib/google-wallet-signer";

const NO_STORE = { "cache-control": "private, no-store, max-age=0" };

// "¿Esta botella tiene premio?" Solo tras un tap NFC auténtico y fresco; el resultado queda fijo por unidad.
export async function POST(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  const limited = await enforceCriticalRateLimit(req, { rateClass: "public_write", tenantId: "consumer", subjectId: `unit-prize:${eventId}` });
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
  if (!evaluateTapCommercialRights(tapEvent).allowed || !isClaimableOwnershipResult(String(tapEvent.result || ""))) return json({ ok: true, result: { status: "none" } }, 200, NO_STORE);
  const capability = await consumeSunFreshHandoff(req, body, {
    eventId: String(tapEvent.id), bid: String(tapEvent.bid || ""), uidHex: String(tapEvent.uid_hex || ""), readCounter: tapEvent.sdm_read_ctr,
  }, "unit_prize_claim");
  if (!capability.ok) return json({ ok: false, error: "fresh_tap_capability_required", fresh_token_status: capability.reason }, 403, NO_STORE);

  const result = await claimUnitPrize(sql as never, { tenantId: String(tapEvent.tenant_id), batchId: String(tapEvent.batch_id), uidHex: String(tapEvent.uid_hex || ""), eventId: String(tapEvent.id) });
  let walletSaveUrl: string | null = null;
  if (result.status === "won" && !result.redeemed) {
    const federation = readGoogleWalletFederationConfig();
    const oidc = vercelOidcToken(req);
    if (federation && oidc) {
      try {
        const [tenant] = await sql`SELECT name FROM tenants WHERE id = ${tapEvent.tenant_id} LIMIT 1`;
        const locale = body.locale === "en" ? "en" : body.locale === "pt" || body.locale === "pt-BR" ? "pt" : "es";
        const offer = buildGoogleWalletPrizeOffer(federation.issuerId, {
          tenantSlug: String(tapEvent.tenant_slug), tenantName: String(tenant?.name || tapEvent.tenant_slug), campaignId: result.prize.campaignId,
          code: result.code, title: result.prize.title, details: result.prize.description, redeemUntil: result.prize.redeemUntil,
          passportUrl: `https://nexid.lat/sun?${new URLSearchParams({ bid: String(tapEvent.bid), qr: "1" })}`, legalTermsUrl: result.prize.legalTermsUrl, locale,
        });
        walletSaveUrl = googleWalletSaveUrlFromJwt(await signJwtWithFederatedServiceAccount(federation, oidc, googleWalletOfferSaveClaims(federation.serviceAccountEmail, offer)));
      } catch {
        walletSaveUrl = null; // El premio queda igual; solo falta el atajo a Wallet.
      }
    }
  }
  const qrSvg = result.status === "won" && !result.redeemed
    ? await QRCode.toString(result.code, { type: "svg", errorCorrectionLevel: "M", margin: 2, width: 240 }).catch(() => null)
    : null;
  return json({ ok: true, result, walletSaveUrl, qrSvg }, 200, NO_STORE);
}
