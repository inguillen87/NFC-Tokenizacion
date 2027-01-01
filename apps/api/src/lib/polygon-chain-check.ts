import { Interface } from "ethers";
import { buildChipUidHash } from "./tokenization-hash";

/**
 * Comprobación de certificados ya emitidos, sólo lectura: no firma, no gasta comisiones y no necesita el emisor.
 * El número de la etiqueta nunca sale del servidor: se compara su huella con la que está escrita en la red.
 */
const AMOY_CHAIN_ID = 80002;
const MULTICALL3 = "0xcA11bde05977b3631167028862bE2a173976CA11";
// Nodos públicos de lectura: se usan si el propio no responde. No reciben datos de la empresa.
const PUBLIC_READ_NODES = ["https://polygon-amoy-bor-rpc.publicnode.com", "https://polygon-amoy.drpc.org"];
const MAX_RESPONSE_BYTES = 1_000_000;

export type ChainCheckRow = {
  id: string;
  bid?: string | null;
  uid_hex?: string | null;
  token_id?: string | null;
  tx_hash?: string | null;
  external_ref?: string | null;
};

/** linked: está en la red y es de esta etiqueta. unlinked: está, pero la huella es otra. missing: no está. unavailable: no se pudo leer. */
export type ChainCheckState = "linked" | "unlinked" | "missing" | "unavailable";
export type ChainCheck = {
  request_id: string;
  state: ChainCheckState;
  token_id: string | null;
  contract: string | null;
  owner: string | null;
  custody: "nexid" | "external" | null;
  receipt: "confirmed" | "failed" | "not_read" | null;
};

const TOKEN = new Interface([
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function chipUidHashByTokenId(uint256 tokenId) view returns (string)",
  "function assetRefByTokenId(uint256 tokenId) view returns (string)",
]);
const MULTICALL = new Interface([
  "function aggregate3((address target, bool allowFailure, bytes callData)[] calls) view returns ((bool success, bytes returnData)[] returnData)",
]);
const READS = ["ownerOf", "chipUidHashByTokenId", "assetRefByTokenId"] as const;

const address = (value: unknown) => {
  const text = String(value || "").trim().toLowerCase();
  return /^0x[0-9a-f]{40}$/.test(text) ? text : null;
};

/** "polygon-amoy:0xCONTRATO:18" → dónde quedó emitido. Sólo se acepta el contrato propio, nunca uno que venga en los datos. */
export function certificateLocation(row: ChainCheckRow, configuredContract: string | null) {
  const tokenId = String(row.token_id || "").trim();
  if (!/^[1-9][0-9]{0,77}$/.test(tokenId) || !configuredContract) return null;
  const recorded = /^polygon-amoy:(0x[0-9a-f]{40}):([0-9]+)$/i.exec(String(row.external_ref || "").trim());
  if (recorded && (recorded[1].toLowerCase() !== configuredContract || recorded[2] !== tokenId)) return null;
  return { contract: configuredContract, tokenId };
}

type Fetch = typeof fetch;

function reader(url: string, fetchImpl: Fetch, timeoutMs: number) {
  let sequence = 0;
  return async (method: string, params: unknown[]) => {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: (sequence += 1), method, params }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error("polygon_read_http");
    const text = await response.text();
    if (text.length > MAX_RESPONSE_BYTES) throw new Error("polygon_read_too_large");
    const payload = JSON.parse(text) as { result?: unknown; error?: unknown };
    if (payload.error || payload.result === undefined) throw new Error("polygon_read_failed");
    return payload.result;
  };
}

export async function checkCertificatesOnChain(rows: readonly ChainCheckRow[], options: {
  source?: Record<string, string | undefined>;
  fetchImpl?: Fetch;
  timeoutMs?: number;
} = {}): Promise<{ observedAt: string; node: "own" | "public" | null; checks: ChainCheck[] }> {
  const source = options.source || process.env;
  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = options.timeoutMs || 4_500;
  const contract = address(source.POLYGON_CONTRACT_ADDRESS);
  const custodians = new Set([source.POLYGON_DEFAULT_RECIPIENT, source.POLYGON_DEPLOY_OWNER, source.POLYGON_MINTER_ADDRESS, source.POLYGON_KMS_PUBLISHER_ADDRESS].map(address).filter(Boolean));
  const blank = (row: ChainCheckRow): ChainCheck => ({ request_id: String(row.id), state: "unavailable", token_id: String(row.token_id || "") || null, contract: null, owner: null, custody: null, receipt: null });
  const located = rows.map((row) => ({ row, at: certificateLocation(row, contract) }));
  const readable = located.filter((item) => item.at);
  const result = (node: "own" | "public" | null, checks: ChainCheck[]) => ({ observedAt: new Date().toISOString(), node, checks });
  if (!readable.length) return result(null, rows.map(blank));

  const calls = readable.flatMap(({ at }) => READS.map((name) => ({ target: at!.contract, allowFailure: true, callData: TOKEN.encodeFunctionData(name, [at!.tokenId]) })));
  const ownNode = String(source.POLYGON_RPC_URL || "").trim();
  const nodes = [...(/^https:\/\//i.test(ownNode) ? [ownNode] : []), ...PUBLIC_READ_NODES];
  for (const url of nodes) {
    try {
      const read = reader(url, fetchImpl, timeoutMs);
      if (Number(await read("eth_chainId", [])) !== AMOY_CHAIN_ID) continue;
      const raw = await read("eth_call", [{ to: MULTICALL3, data: MULTICALL.encodeFunctionData("aggregate3", [calls]) }, "latest"]);
      const [answers] = MULTICALL.decodeFunctionResult("aggregate3", String(raw)) as unknown as [Array<{ success: boolean; returnData: string }>];
      if (answers.length !== calls.length) throw new Error("polygon_read_incomplete");
      const value = (index: number, name: (typeof READS)[number]) => {
        const answer = answers[index];
        return answer.success && answer.returnData !== "0x" ? String(TOKEN.decodeFunctionResult(name, answer.returnData)[0]) : null;
      };
      const receipts = await Promise.all(readable.map(async ({ row, at }) => {
        const hash = String(row.tx_hash || "").trim();
        if (!/^0x[0-9a-f]{64}$/i.test(hash)) return null;
        try {
          const receipt = await read("eth_getTransactionReceipt", [hash]) as { status?: string; to?: string } | null;
          if (!receipt) return "not_read" as const;
          return Number(receipt.status) === 1 && address(receipt.to) === at!.contract ? "confirmed" as const : "failed" as const;
        } catch { return "not_read" as const; }
      }));
      const found = new Map(readable.map(({ row, at }, index) => {
        const owner = address(value(index * 3, "ownerOf"));
        const chipHash = value(index * 3 + 1, "chipUidHashByTokenId");
        const assetRef = value(index * 3 + 2, "assetRefByTokenId");
        const expectedHash = buildChipUidHash(String(row.uid_hex || ""), source.TOKENIZATION_UID_SALT);
        const expectedRef = `${row.bid}:nx-${expectedHash.slice("sha256:".length, "sha256:".length + 24)}`;
        const linked = Boolean(row.uid_hex && source.TOKENIZATION_UID_SALT) && chipHash === expectedHash && assetRef === expectedRef && receipts[index] !== "failed";
        const check: ChainCheck = {
          request_id: String(row.id),
          state: !owner ? "missing" : linked ? "linked" : "unlinked",
          token_id: at!.tokenId,
          contract: at!.contract,
          owner,
          custody: owner ? (custodians.has(owner) ? "nexid" : "external") : null,
          receipt: receipts[index],
        };
        return [check.request_id, check] as const;
      }));
      return result(url === ownNode ? "own" : "public", rows.map((row) => found.get(String(row.id)) || blank(row)));
    } catch { /* se prueba el siguiente nodo */ }
  }
  return result(null, rows.map(blank));
}

const recent = new Map<string, { until: number; check: ChainCheck; observedAt: string }>();
const RECENT_LIMIT = 500;

/** Un solo certificado, con memoria breve por proceso. null cuando no hay nada emitido que comprobar. */
export async function checkCertificateOnChain(row: ChainCheckRow & { network?: string | null }, options: Parameters<typeof checkCertificatesOnChain>[1] & { now?: number } = {}) {
  if (!row.token_id || !row.tx_hash || String(row.network || "").trim().toLowerCase() !== "polygon-amoy") return null;
  const now = options.now ?? Date.now();
  const key = [row.id, row.token_id, row.tx_hash, row.external_ref].join("|");
  const known = recent.get(key);
  if (known && known.until > now) return { state: known.check.state, receipt: known.check.receipt, observedAt: known.observedAt };
  const { checks, observedAt } = await checkCertificatesOnChain([row], options);
  const check = checks[0];
  if (recent.size >= RECENT_LIMIT) recent.clear();
  recent.set(key, { until: now + (check.state === "unavailable" ? 20_000 : 5 * 60_000), check, observedAt });
  return { state: check.state, receipt: check.receipt, observedAt };
}
