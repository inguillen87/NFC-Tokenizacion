// Firma de pases de Google Wallet sin claves descargadas.
// Vercel entrega un token OIDC por solicitud; Google lo canjea (Workload Identity Federation)
// y la cuenta de servicio firma el JWT con su clave administrada por Google (signJwt).
// No hay ningún secreto guardado en variables de entorno.

export type GoogleWalletFederationConfig = {
  issuerId: string;
  serviceAccountEmail: string;
  projectNumber: string;
  poolId: string;
  providerId: string;
};

const ISSUER_ID_RE = /^\d{6,25}$/;
const SA_RE = /^[a-z0-9-]{6,30}@[a-z0-9-]{6,30}\.iam\.gserviceaccount\.com$/;
const ID_RE = /^[a-z0-9-]{3,32}$/;

export function readGoogleWalletFederationConfig(env: Record<string, string | undefined> = process.env): GoogleWalletFederationConfig | null {
  const issuerId = String(env.GOOGLE_WALLET_ISSUER_ID || "").trim();
  const serviceAccountEmail = String(env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL || "").trim();
  const projectNumber = String(env.GCP_PROJECT_NUMBER || "").trim();
  const poolId = String(env.GCP_WORKLOAD_IDENTITY_POOL_ID || "vercel").trim();
  const providerId = String(env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID || "vercel").trim();
  if (!ISSUER_ID_RE.test(issuerId) || !SA_RE.test(serviceAccountEmail) || !/^\d{6,20}$/.test(projectNumber) || !ID_RE.test(poolId) || !ID_RE.test(providerId)) return null;
  return { issuerId, serviceAccountEmail, projectNumber, poolId, providerId };
}

/** Token OIDC de Vercel: llega en el encabezado de la solicitud en producción, o en el entorno en desarrollo. */
export function vercelOidcToken(req: Request, env: Record<string, string | undefined> = process.env) {
  const fromHeader = String(req.headers.get("x-vercel-oidc-token") || "").trim();
  const token = fromHeader || String(env.VERCEL_OIDC_TOKEN || "").trim();
  return /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) ? token : null;
}

export class GoogleWalletSignerError extends Error {
  constructor(public reason: string) { super(reason); }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Canjea el token de Vercel por uno federado de Google. */
async function exchangeFederatedToken(config: GoogleWalletFederationConfig, subjectToken: string, fetchImpl: FetchLike) {
  const audience = `//iam.googleapis.com/projects/${config.projectNumber}/locations/global/workloadIdentityPools/${config.poolId}/providers/${config.providerId}`;
  const sts = await fetchImpl("https://sts.googleapis.com/v1/token", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grantType: "urn:ietf:params:oauth:grant-type:token-exchange",
      audience,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      requestedTokenType: "urn:ietf:params:oauth:token-type:access_token",
      subjectTokenType: "urn:ietf:params:oauth:token-type:jwt",
      subjectToken,
    }),
    signal: AbortSignal.timeout(8000),
  });
  const stsBody = (await sts.json().catch(() => null)) as { access_token?: string } | null;
  if (!sts.ok || !stsBody?.access_token) throw new GoogleWalletSignerError("wallet_federation_exchange_failed");
  return stsBody.access_token;
}

export async function signJwtWithFederatedServiceAccount(
  config: GoogleWalletFederationConfig,
  subjectToken: string,
  claims: Record<string, unknown>,
  fetchImpl: FetchLike = fetch,
) {
  const federated = await exchangeFederatedToken(config, subjectToken, fetchImpl);
  const sign = await fetchImpl(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(config.serviceAccountEmail)}:signJwt`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${federated}` },
    body: JSON.stringify({ payload: JSON.stringify(claims) }),
    signal: AbortSignal.timeout(8000),
  });
  const signBody = (await sign.json().catch(() => null)) as { signedJwt?: string } | null;
  if (!sign.ok || typeof signBody?.signedJwt !== "string" || signBody.signedJwt.split(".").length !== 3) throw new GoogleWalletSignerError("wallet_sign_failed");
  return signBody.signedJwt;
}

/** Modifica un pase ya guardado. "not_saved" es normal: la persona nunca agregó esa tarjeta. */
export async function patchWalletObject(config: GoogleWalletFederationConfig, subjectToken: string, kind: "loyaltyObject", objectId: string, patch: Record<string, unknown>, fetchImpl: FetchLike = fetch): Promise<"updated" | "not_saved"> {
  if (!objectId.startsWith(`${config.issuerId}.`)) throw new GoogleWalletSignerError("wallet_object_out_of_scope");
  const federated = await exchangeFederatedToken(config, subjectToken, fetchImpl);
  const token = await fetchImpl(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(config.serviceAccountEmail)}:generateAccessToken`, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${federated}` },
    body: JSON.stringify({ scope: ["https://www.googleapis.com/auth/wallet_object.issuer"], lifetime: "300s" }), signal: AbortSignal.timeout(8000),
  });
  const tokenBody = (await token.json().catch(() => null)) as { accessToken?: string } | null;
  if (!token.ok || !tokenBody?.accessToken) throw new GoogleWalletSignerError("wallet_access_token_failed");
  const send = (body: Record<string, unknown>) => fetchImpl(`https://walletobjects.googleapis.com/walletobjects/v1/${kind}/${encodeURIComponent(objectId)}`, {
    method: "PATCH", headers: { "content-type": "application/json", authorization: `Bearer ${tokenBody.accessToken}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  });
  let r = await send(patch);
  // El saldo importa más que el aviso: si Google rechaza la preferencia, se actualiza sin notificar.
  if (r.status === 400 && "notifyPreference" in patch) {
    const { notifyPreference: _omit, ...silent } = patch;
    r = await send(silent);
  }
  if (r.status === 404) return "not_saved";
  if (!r.ok) throw new GoogleWalletSignerError(`wallet_patch_failed_${r.status}`);
  return "updated";
}
