import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { AbiCoder, Interface } from "ethers";
import { certificateLocation, checkCertificateOnChain, checkCertificatesOnChain } from "../src/lib/polygon-chain-check.ts";
import { buildChipUidHash } from "../src/lib/tokenization-hash.ts";

const CONTRACT = "0x673cae3d79f825bba9cfb2096184c295a5c9eb4c";
const CUSTODY = "0x644c5d77a34182db01257bc4c469b01850bc6b2d";
const SALT = "s".repeat(40);
const source = { POLYGON_CONTRACT_ADDRESS: CONTRACT, TOKENIZATION_UID_SALT: SALT, POLYGON_RPC_URL: "https://propio.example/v2/clave", POLYGON_DEFAULT_RECIPIENT: CUSTODY };
const abi = AbiCoder.defaultAbiCoder();
const multicall = new Interface(["function aggregate3((address target, bool allowFailure, bytes callData)[] calls) view returns ((bool success, bytes returnData)[] returnData)"]);
const row = (id, uid, token) => ({ id, bid: "DEMO-2026-02", uid_hex: uid, token_id: token, tx_hash: `0x${token.padStart(64, "0")}`, external_ref: `polygon-amoy:${CONTRACT}:${token}` });
const reference = (uid) => `DEMO-2026-02:nx-${buildChipUidHash(uid, SALT).slice(7, 31)}`;

/** Red simulada: token → etiqueta a la que pertenece. */
function network(tokens, { down = [], chain = "0x13882", failedTx = [] } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const { method, params } = JSON.parse(init.body);
    calls.push({ url, method, body: init.body });
    if (down.some((host) => url.includes(host))) return new Response("no", { status: 503 });
    const answer = (result) => new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result }));
    if (method === "eth_chainId") return answer(chain);
    if (method === "eth_getTransactionReceipt") return answer({ status: failedTx.includes(Number(params[0].slice(2))) ? "0x0" : "0x1", to: CONTRACT });
    const [asked] = multicall.decodeFunctionData("aggregate3", params[0].data);
    return answer(multicall.encodeFunctionResult("aggregate3", [asked.map(({ callData }, index) => {
      const uid = tokens[Number(`0x${callData.slice(10)}`)];
      if (!uid) return [index % 3 !== 0, index % 3 ? abi.encode(["string"], [""]) : "0x"];
      return [true, index % 3 === 0 ? abi.encode(["address"], [CUSTODY]) : abi.encode(["string"], [index % 3 === 1 ? buildChipUidHash(uid, SALT) : reference(uid)])];
    })]));
  };
  return { fetchImpl, calls };
}

test("a certificate is only linked when the fingerprint on chain is the one of that exact tag", async () => {
  const { fetchImpl, calls } = network({ 17: "04AAAAAAAAAAAA", 18: "04BBBBBBBBBBBB" });
  const { checks, node } = await checkCertificatesOnChain([row("a", "04AAAAAAAAAAAA", "17"), row("b", "04CCCCCCCCCCCC", "18"), row("c", "04DDDDDDDDDDDD", "99")], { source, fetchImpl });
  assert.equal(node, "own");
  assert.deepEqual(checks.map((check) => [check.request_id, check.state, check.receipt]), [["a", "linked", "confirmed"], ["b", "unlinked", "confirmed"], ["c", "missing", "confirmed"]]);
  assert.equal(checks[0].custody, "nexid");
  // Nada de la etiqueta sale del servidor: ni a la red ni en la respuesta.
  const sent = calls.map((call) => call.body).join("");
  for (const secret of ["04AAAAAAAAAAAA", buildChipUidHash("04AAAAAAAAAAAA", SALT).slice(7), SALT]) {
    assert.equal(sent.includes(secret), false);
    assert.equal(JSON.stringify(checks).includes(secret), false);
  }
});

test("a failed receipt never counts as linked", async () => {
  const { fetchImpl } = network({ 17: "04AAAAAAAAAAAA" }, { failedTx: [17] });
  const { checks } = await checkCertificatesOnChain([row("a", "04AAAAAAAAAAAA", "17")], { source, fetchImpl });
  assert.equal(checks[0].receipt, "failed");
  assert.equal(checks[0].state, "unlinked");
});

test("the public node is a fallback and a wrong or unreachable network is never read as missing", async () => {
  const own = network({ 17: "04AAAAAAAAAAAA" }, { down: ["propio.example"] });
  const viaPublic = await checkCertificatesOnChain([row("a", "04AAAAAAAAAAAA", "17")], { source, fetchImpl: own.fetchImpl });
  assert.equal(viaPublic.node, "public");
  assert.equal(viaPublic.checks[0].state, "linked");
  assert.equal(own.calls.some((call) => call.url.includes("propio.example") && call.method === "eth_call"), false);
  for (const options of [{ down: ["http"] }, { chain: "0x89" }]) {
    const { checks, node } = await checkCertificatesOnChain([row("a", "04AAAAAAAAAAAA", "17")], { source, fetchImpl: network({}, options).fetchImpl });
    assert.equal(node, null);
    assert.equal(checks[0].state, "unavailable");
  }
});

test("another contract recorded in the data is not followed", () => {
  const other = { ...row("a", "04AAAAAAAAAAAA", "17"), external_ref: `polygon-amoy:0x${"1".repeat(40)}:17` };
  assert.equal(certificateLocation(other, CONTRACT), null);
  assert.equal(certificateLocation({ ...other, external_ref: `polygon-amoy:${CONTRACT}:18` }, CONTRACT), null);
  assert.equal(certificateLocation(row("a", "04", "17"), null), null);
  assert.deepEqual(certificateLocation(row("a", "04", "17"), CONTRACT), { contract: CONTRACT, tokenId: "17" });
});

test("the route stays inside the company and never writes", async () => {
  const source = await readFile(new URL("../src/app/admin/tokenization/chain-check/route.ts", import.meta.url), "utf8");
  assert.ok(source.indexOf("checkAdminPermission(req, \"tokenization:read\")") < source.indexOf("await sql"));
  assert.match(source, /forcedTenantSlug: getAdminTenantScope\(req\)\.forcedTenantSlug/);
  assert.doesNotMatch(source, /\b(?:UPDATE|INSERT|DELETE)\b|anchorTokenizationRequest/);
});

test("a public page reads the network once every few minutes and retries soon when it did not answer", async () => {
  const one = { ...row("publico", "04AAAAAAAAAAAA", "17"), network: "polygon-amoy" };
  const good = network({ 17: "04AAAAAAAAAAAA" });
  const first = await checkCertificateOnChain(one, { source, fetchImpl: good.fetchImpl, now: 1_000 });
  assert.equal(first.state, "linked");
  assert.deepEqual(Object.keys(first).sort(), ["observedAt", "receipt", "state"]);
  const asked = good.calls.length;
  await checkCertificateOnChain(one, { source, fetchImpl: good.fetchImpl, now: 2_000 });
  assert.equal(good.calls.length, asked);
  await checkCertificateOnChain(one, { source, fetchImpl: good.fetchImpl, now: 1_000 + 6 * 60_000 });
  assert.ok(good.calls.length > asked);
  const other = { ...one, id: "otro" };
  assert.equal((await checkCertificateOnChain(other, { source, fetchImpl: network({}, { down: ["http"] }).fetchImpl, now: 1_000 })).state, "unavailable");
  assert.equal((await checkCertificateOnChain(other, { source, fetchImpl: good.fetchImpl, now: 30_000 })).state, "linked");
  assert.equal(await checkCertificateOnChain({ ...one, token_id: null }, { source, fetchImpl: good.fetchImpl }), null);
  assert.equal(await checkCertificateOnChain({ ...one, network: "polygon" }, { source, fetchImpl: good.fetchImpl }), null);
});
