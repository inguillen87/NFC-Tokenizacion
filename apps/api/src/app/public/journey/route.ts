export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { sql } from "../../../lib/db";
import { JOURNEY_PROTOCOL, publicJourneyView } from "../../../lib/product-journey";

// Historia pública del lote: sin registro de visitas, sin cookies, solo si la empresa la publicó.
const headers = { "cache-control": "public, max-age=300, s-maxage=300", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" };
const TENANT_RE = /^[a-z0-9][a-z0-9._-]{0,119}$/;
const BID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const tenant = q.get("tenant") || "", bid = q.get("bid") || "";
  if (!TENANT_RE.test(tenant) || !BID_RE.test(bid)) return Response.json({ ok: false, reason: "journey_scope_required" }, { status: 400, headers });
  try {
    const rows = await sql`
      SELECT b.sdm_config->'sun'->'journey' AS journey,
        -- La ficha que edita la empresa en el panel (product_name, vintage, grape_varietal) manda sobre la
        -- copia anidada en sun.product: si no, al renombrar el producto la historia pública seguía con el nombre viejo.
        jsonb_build_object(
          'name', COALESCE(NULLIF(b.sdm_config->>'product_name', ''), NULLIF(b.sdm_config #>> '{sun,product,name}', '')),
          'vintage', COALESCE(NULLIF(b.sdm_config->>'vintage', ''), NULLIF(b.sdm_config #>> '{sun,product,vintage}', '')),
          'varietal', COALESCE(NULLIF(b.sdm_config->>'grape_varietal', ''), NULLIF(b.sdm_config->>'varietal', ''), NULLIF(b.sdm_config #>> '{sun,product,varietal}', ''))
        ) AS product,
        t.name AS tenant_name
      FROM batches b JOIN tenants t ON t.id = b.tenant_id WHERE b.bid = ${bid} AND t.slug = ${tenant} LIMIT 2`;
    if (rows.length !== 1) return Response.json({ ok: false, reason: "journey_not_found" }, { status: 404, headers: { ...headers, "cache-control": "no-store" } });
    const journey = publicJourneyView(rows[0].journey);
    if (!journey) return Response.json({ ok: false, reason: "journey_not_published" }, { status: 404, headers: { ...headers, "cache-control": "no-store" } });
    const product = (rows[0].product && typeof rows[0].product === "object" ? rows[0].product : {}) as Record<string, unknown>;
    return Response.json({
      ok: true, protocol: JOURNEY_PROTOCOL, scope: { tenant, bid }, recordsVisits: false,
      tenantName: String(rows[0].tenant_name || tenant),
      product: { name: typeof product.name === "string" ? product.name : null, vintage: product.vintage ?? null, varietal: typeof product.varietal === "string" ? product.varietal : null },
      journey,
    }, { headers });
  } catch {
    return Response.json({ ok: false, reason: "journey_unavailable" }, { status: 503, headers: { ...headers, "cache-control": "no-store" } });
  }
}
