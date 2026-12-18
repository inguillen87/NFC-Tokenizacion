export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { productUrls } from "@product/config";
import { journeyTotals, parseJourneyResponse } from "../../../lib/product-journey";

const headers = { "cache-control": "public, max-age=300", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };

// ¿El lote tiene historia publicada? Devuelve solo la ruta y un resumen; no reenvía datos de quien consulta.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const tenant = q.get("tenant") || "", bid = q.get("bid") || "";
  if (!/^[a-z0-9][a-z0-9._-]{0,119}$/.test(tenant) || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(bid)) return Response.json({ ok: false }, { status: 400, headers });
  try {
    const url = new URL("/public/journey", productUrls.api);
    url.search = new URLSearchParams({ tenant, bid }).toString();
    const r = await fetch(url, { next: { revalidate: 300 }, redirect: "error", signal: AbortSignal.timeout(6500) });
    const data = r.ok ? parseJourneyResponse(await r.json(), tenant, bid) : null;
    return Response.json({
      ok: true, published: Boolean(data),
      path: data ? `/historia/${encodeURIComponent(tenant)}/${encodeURIComponent(bid)}` : null,
      stages: data ? data.journey.stages.slice(0, 8).map((s) => ({ icon: s.icon, title: s.title })) : [],
      sensors: data ? data.journey.stages.reduce((n, s) => n + s.metrics.length, 0) : 0,
      totals: data ? journeyTotals(data.journey.stages) : null,
      title: data?.journey.title ?? null, lang: data?.journey.lang ?? null, tasting: Boolean(data?.journey.tasting),
    }, { headers });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { ...headers, "cache-control": "no-store" } });
  }
}
