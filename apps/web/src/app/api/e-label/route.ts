export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { productUrls } from "@product/config";
import { parseElabelResponse } from "../../../lib/wine-elabel";

const headers = { "cache-control": "public, max-age=300", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
const TENANT_RE = /^[a-z0-9][a-z0-9._-]{0,119}$/;
const BID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/;

// Solo responde si la bodega publicó la etiqueta; no reenvía datos de quien consulta.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const tenant = q.get("tenant") || "", bid = q.get("bid") || "";
  if (!TENANT_RE.test(tenant) || !BID_RE.test(bid)) return Response.json({ ok: false, reason: "scope_required" }, { status: 400, headers });
  try {
    const url = new URL("/public/e-label", productUrls.api);
    url.search = new URLSearchParams({ tenant, bid }).toString();
    const r = await fetch(url, { next: { revalidate: 300 }, redirect: "error", signal: AbortSignal.timeout(6500) });
    const label = r.ok ? parseElabelResponse(await r.json(), tenant, bid) : null;
    return Response.json({ ok: true, published: Boolean(label), path: label ? `/e/${encodeURIComponent(tenant)}/${encodeURIComponent(bid)}` : null }, { headers });
  } catch {
    return Response.json({ ok: false, reason: "unavailable" }, { status: 503, headers: { ...headers, "cache-control": "no-store" } });
  }
}
