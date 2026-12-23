import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { readFileSync } from "node:fs";
import { buildGoogleWalletPass, readGoogleWalletConfig, signGoogleWalletSaveUrl, walletObjectId, polygonExplorerUrl, GOOGLE_WALLET_SAVE_URL } from "../src/lib/google-wallet.ts";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" });
const serviceJson = JSON.stringify({ client_email: "wallet@nexid-wallet-517911.iam.gserviceaccount.com", private_key: pem });
const input = {
  tenantSlug: "demobodega", tenantName: "Bodega Balmec", bid: "DEMO-2026-02", uidHex: "04a1b2c3d4e5f6",
  productName: "Gran Reserva Malbec", subtitle: "Cosecha 2022 · Malbec", verifiedAt: "2026-12-16T10:00:00Z",
  authenticityLabel: "Sello NFC auténtico", imageUrl: null, passportUrl: "https://nexid.lat/sun?bid=DEMO-2026-02&qr=1",
  elabelUrl: "https://nexid.lat/e/demobodega/DEMO-2026-02",
  anchor: { network: "Polygon Amoy", txHash: "0x" + "ab".repeat(32), explorerUrl: polygonExplorerUrl("polygon-amoy", "0x" + "ab".repeat(32)) },
  locale: "es",
};

test("sin credenciales completas no hay configuración (el botón no aparece)", () => {
  assert.equal(readGoogleWalletConfig({}), null);
  assert.equal(readGoogleWalletConfig({ GOOGLE_WALLET_ISSUER_ID: "abc", GOOGLE_WALLET_SERVICE_ACCOUNT_JSON: serviceJson }), null);
  assert.equal(readGoogleWalletConfig({ GOOGLE_WALLET_ISSUER_ID: "3388000000023269652", GOOGLE_WALLET_SERVICE_ACCOUNT_JSON: "{}" }), null);
  const base64 = Buffer.from(serviceJson).toString("base64");
  assert.ok(readGoogleWalletConfig({ GOOGLE_WALLET_ISSUER_ID: "3388000000023269652", GOOGLE_WALLET_SERVICE_ACCOUNT_JSON: base64 }));
});

test("un pase por botella, estable entre guardados", () => {
  assert.equal(walletObjectId("1", "demobodega", "DEMO-2026-02", "04a1"), walletObjectId("1", "demobodega", "DEMO-2026-02", "04A1"));
  assert.notEqual(walletObjectId("1", "demobodega", "DEMO-2026-02", "04a1"), walletObjectId("1", "demobodega", "DEMO-2026-02", "04a2"));
});

test("el pase muestra autenticidad, lote, prueba en Polygon y enlaces, sin datos del consumidor", () => {
  const { genericObject } = buildGoogleWalletPass("3388000000023269652", input);
  const text = JSON.stringify(genericObject);
  assert.match(text, /Sello NFC auténtico/);
  assert.match(text, /amoy\.polygonscan\.com\/tx\/0xabab/);
  assert.match(text, /\/e\/demobodega\/DEMO-2026-02/);
  assert.doesNotMatch(text, /04a1b2c3|email|@/i);
});

test("firma un JWT savetowallet RS256 verificable y de largo razonable", () => {
  const config = readGoogleWalletConfig({ GOOGLE_WALLET_ISSUER_ID: "3388000000023269652", GOOGLE_WALLET_SERVICE_ACCOUNT_JSON: serviceJson });
  const url = signGoogleWalletSaveUrl(config, buildGoogleWalletPass(config.issuerId, input), 1_800_000_000);
  assert.ok(url.startsWith(GOOGLE_WALLET_SAVE_URL));
  const jwt = url.slice(GOOGLE_WALLET_SAVE_URL.length);
  const [h, c, s] = jwt.split(".");
  const claims = JSON.parse(Buffer.from(c, "base64url").toString());
  assert.equal(claims.typ, "savetowallet");
  assert.equal(claims.aud, "google");
  assert.ok(createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(s, "base64url")));
  assert.ok(url.length < 4000, `largo ${url.length}`);
});

test("la ruta exige tap fresco, valida empresa y lote y no emite sin configuración", () => {
  const src = readFileSync(new URL("../src/app/mobile/passport/[eventId]/wallet/google/route.ts", import.meta.url), "utf8");
  assert.ok(src.indexOf("wallet_not_configured") < src.indexOf("consumeSunFreshHandoff(req"));
  assert.match(src, /consumeSunFreshHandoff\(req, body, \{/);
  assert.match(src, /"wallet_google_pass"/);
  assert.match(src, /matchesOwnershipTenant/);
  assert.match(src, /matchesOwnershipBatch/);
  assert.match(src, /readCurrentTapCommercialRights/);
});

test("firma sin claves: canjea el token OIDC de Vercel y pide signJwt para la cuenta de servicio", async () => {
  const { readGoogleWalletFederationConfig, signJwtWithFederatedServiceAccount, vercelOidcToken } = await import("../src/lib/google-wallet-signer.ts");
  const env = { GOOGLE_WALLET_ISSUER_ID: "3388000000023269652", GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL: "nexid-wallet-signer@nexid-wallet-517911.iam.gserviceaccount.com", GCP_PROJECT_NUMBER: "123456789012" };
  const config = readGoogleWalletFederationConfig(env);
  assert.equal(config.poolId, "vercel");
  assert.equal(readGoogleWalletFederationConfig({ ...env, GCP_PROJECT_NUMBER: "x" }), null);
  assert.equal(vercelOidcToken(new Request("https://x", { headers: { "x-vercel-oidc-token": "a.b.c" } }), {}), "a.b.c");
  assert.equal(vercelOidcToken(new Request("https://x"), {}), null);
  const calls = [];
  const fake = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), auth: init.headers.authorization });
    if (url.includes("sts.googleapis.com")) return new Response(JSON.stringify({ access_token: "fed-token" }), { status: 200 });
    return new Response(JSON.stringify({ signedJwt: "h.p.s" }), { status: 200 });
  };
  const jwt = await signJwtWithFederatedServiceAccount(config, "a.b.c", { typ: "savetowallet" }, fake);
  assert.equal(jwt, "h.p.s");
  assert.equal(calls[0].body.audience, "//iam.googleapis.com/projects/123456789012/locations/global/workloadIdentityPools/vercel/providers/vercel");
  assert.match(calls[1].url, /nexid-wallet-signer%40nexid-wallet-517911\.iam\.gserviceaccount\.com:signJwt$/);
  assert.equal(calls[1].auth, "Bearer fed-token");
  assert.equal(JSON.parse(calls[1].body.payload).typ, "savetowallet");
  await assert.rejects(() => signJwtWithFederatedServiceAccount(config, "a.b.c", {}, async () => new Response("{}", { status: 403 })), /wallet_federation_exchange_failed/);
});

test("el pase usa el producto de la unidad cuando difiere del genérico del lote", async () => {
  const { walletProductForUnit } = await import("../src/lib/google-wallet.ts");
  const batch = { name: "Gran Reserva Malbec", vintage: "2022", varietal: "Malbec", image: "https://x/y.png" };
  assert.deepEqual(walletProductForUnit(batch, undefined), batch);
  assert.deepEqual(walletProductForUnit(batch, { product_name: "" }), batch);
  assert.deepEqual(walletProductForUnit(batch, { product_name: "Cabernet Franc Reserva 2022", vintage: "2022", grape_varietal: "Cabernet Franc" }), { ...batch, name: "Cabernet Franc Reserva 2022", vintage: "2022", varietal: "Cabernet Franc" });
  assert.equal(walletProductForUnit(batch, { product_name: "Cabernet Franc Reserva 2022" }).varietal, ""); // no hereda "Malbec"
  assert.equal(walletProductForUnit(batch, { product_name: "gran reserva malbec" }).varietal, "Malbec");
});

test("el pase enlaza la historia del producto solo cuando está publicada", async () => {
  const { buildGoogleWalletPass } = await import("../src/lib/google-wallet.ts");
  const base = { tenantSlug: "demobodega", tenantName: "Bodega Balmec", bid: "DEMO-2026-02", uidHex: "0487856A0B1090", productName: "Gran Reserva Malbec", subtitle: "", verifiedAt: "2026-12-17T11:42:00.000Z", authenticityLabel: "Sello NFC auténtico", imageUrl: null, passportUrl: "https://nexid.lat/sun?bid=DEMO-2026-02&qr=1", elabelUrl: null, anchor: null, locale: "es" };
  const ids = (pass) => pass.genericObject.linksModuleData.uris.map((u) => u.id);
  assert.equal(ids(buildGoogleWalletPass("3388000000000000000", base)).includes("journey"), false);
  const withStory = buildGoogleWalletPass("3388000000000000000", { ...base, journeyUrl: "https://nexid.lat/historia/demobodega/DEMO-2026-02" });
  assert.ok(ids(withStory).includes("journey"));
  assert.match(withStory.genericObject.linksModuleData.uris.find((u) => u.id === "journey").description, /Historia del producto/);
});
