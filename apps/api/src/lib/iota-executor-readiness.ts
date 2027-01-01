/** ¿El emisor de IOTA está en condiciones de registrar? Sólo lectura: consulta /ready, nunca publica. */
export type IotaIssuerReadiness = { live: boolean; reason: string };

const MAX_BYTES = 64 * 1024;

export async function probeIotaExecutorReadiness(config: { executorUrl: string; executorSecret: string }, options: {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
} = {}): Promise<IotaIssuerReadiness> {
  let url: URL;
  try {
    url = new URL(config.executorUrl);
    url.pathname = "/ready";
    url.search = "?capability=iota";
    url.hash = "";
  } catch {
    return { live: false, reason: "executor_readiness_url_invalid" };
  }
  try {
    const response = await (options.fetchImpl || fetch)(url, {
      method: "GET",
      headers: { "x-iota-proof-secret": config.executorSecret },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(options.timeoutMs || 3_000),
    });
    if (!response.ok) return { live: false, reason: `executor_readiness_http_${response.status}` };
    const text = await response.text();
    if (text.length > MAX_BYTES) return { live: false, reason: "executor_readiness_response_too_large" };
    const payload = JSON.parse(text) as { ok?: unknown };
    return payload?.ok === true ? { live: true, reason: "live_verified" } : { live: false, reason: "executor_readiness_unverified" };
  } catch {
    return { live: false, reason: "executor_readiness_unavailable" };
  }
}
