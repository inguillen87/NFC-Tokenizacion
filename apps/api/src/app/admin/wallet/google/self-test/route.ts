export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { checkAdmin } from "../../../../../lib/auth";
import { json } from "../../../../../lib/http";
import { buildGoogleWalletPass, googleWalletSaveClaims, readGoogleWalletConfig, signGoogleWalletSaveUrl } from "../../../../../lib/google-wallet";
import { GoogleWalletSignerError, readGoogleWalletFederationConfig, signJwtWithFederatedServiceAccount, vercelOidcToken } from "../../../../../lib/google-wallet-signer";

// Prueba de punta a punta: firma un pase de ejemplo sin consumir ningún tap. Nunca devuelve el JWT.
export async function GET(req: Request) {
  const auth = await checkAdmin(req);
  if (auth) return auth;
  const federation = readGoogleWalletFederationConfig();
  const key = federation ? null : readGoogleWalletConfig();
  const checks: Record<string, boolean | string> = {
    issuerConfigured: Boolean(federation || key),
    mode: federation ? "federation" : key ? "key" : "none",
    vercelOidcToken: Boolean(vercelOidcToken(req)),
  };
  if (!federation && !key) return json({ ok: false, checks }, 200, { "cache-control": "no-store" });
  const issuerId = federation ? federation.issuerId : key!.issuerId;
  const pass = buildGoogleWalletPass(issuerId, {
    tenantSlug: "nexid-selftest", tenantName: "nexID", bid: "SELFTEST", uidHex: "00", productName: "Prueba de firma", subtitle: null,
    verifiedAt: new Date().toISOString(), authenticityLabel: "Prueba", imageUrl: null, passportUrl: "https://nexid.lat", elabelUrl: null, anchor: null, locale: "es",
  });
  try {
    if (federation) {
      const token = vercelOidcToken(req);
      if (!token) return json({ ok: false, checks }, 200, { "cache-control": "no-store" });
      const jwt = await signJwtWithFederatedServiceAccount(federation, token, googleWalletSaveClaims(federation.serviceAccountEmail, pass));
      checks.signed = jwt.split(".").length === 3;
    } else {
      checks.signed = signGoogleWalletSaveUrl(key!, pass).length > 100;
    }
    return json({ ok: checks.signed === true, checks }, 200, { "cache-control": "no-store" });
  } catch (error) {
    checks.error = error instanceof GoogleWalletSignerError ? error.reason : "wallet_sign_unavailable";
    return json({ ok: false, checks }, 200, { "cache-control": "no-store" });
  }
}
