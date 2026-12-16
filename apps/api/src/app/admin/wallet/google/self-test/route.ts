export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { checkAdmin } from "../../../../../lib/auth";
import { json } from "../../../../../lib/http";
import { buildGoogleWalletPass, googleWalletSaveClaims, googleWalletSaveUrlFromJwt, readGoogleWalletConfig, signGoogleWalletSaveUrl } from "../../../../../lib/google-wallet";
import { GoogleWalletSignerError, readGoogleWalletFederationConfig, signJwtWithFederatedServiceAccount, vercelOidcToken } from "../../../../../lib/google-wallet-signer";

// Prueba de punta a punta: firma un pase de ejemplo sin consumir ningún tap.
// Con ?preview=1 devuelve el enlace de guardado de ese pase de ejemplo (datos ficticios), para verlo en Google Wallet.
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
    tenantSlug: "nexid-selftest", tenantName: "Bodega Balmec · ejemplo", bid: "DEMO-2026-02", uidHex: "00", productName: "Gran Reserva Malbec", subtitle: "Cosecha 2022 · Malbec",
    verifiedAt: new Date().toISOString(), authenticityLabel: "Sello NFC auténtico (pase de ejemplo)", imageUrl: null, passportUrl: "https://nexid.lat/sun?bid=DEMO-2026-02&qr=1", elabelUrl: "https://nexid.lat/e/ejemplo", anchor: null, locale: "es",
  });
  try {
    if (federation) {
      const token = vercelOidcToken(req);
      if (!token) return json({ ok: false, checks }, 200, { "cache-control": "no-store" });
      const jwt = await signJwtWithFederatedServiceAccount(federation, token, googleWalletSaveClaims(federation.serviceAccountEmail, pass));
      checks.signed = jwt.split(".").length === 3;
      if (new URL(req.url).searchParams.get("preview") === "1") return json({ ok: true, checks, previewSaveUrl: googleWalletSaveUrlFromJwt(jwt) }, 200, { "cache-control": "no-store" });
    } else {
      checks.signed = signGoogleWalletSaveUrl(key!, pass).length > 100;
    }
    return json({ ok: checks.signed === true, checks }, 200, { "cache-control": "no-store" });
  } catch (error) {
    checks.error = error instanceof GoogleWalletSignerError ? error.reason : "wallet_sign_unavailable";
    return json({ ok: false, checks }, 200, { "cache-control": "no-store" });
  }
}
