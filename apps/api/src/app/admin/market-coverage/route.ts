export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { effectiveTenantFilter } from "../../../lib/admin-tenant-filter";
import { checkAdminWithPermission, getAdminTenantScope } from "../../../lib/auth";
import { sql } from "../../../lib/db";
import { json } from "../../../lib/http";
import { projectMarketCoverage } from "../../../lib/market-coverage";

const MAX_BATCHES = 300;

export async function GET(req: Request) {
  const auth = await checkAdminWithPermission(req, "events.read_sensitive");
  if (auth) return auth;
  const { searchParams } = new URL(req.url);
  const { forcedTenantSlug } = getAdminTenantScope(req);
  const tenant = effectiveTenantFilter({ forcedTenantSlug, requestedTenantSlug: searchParams.get("tenant") });
  const bid = String(searchParams.get("bid") || "").trim().slice(0, 160);
  const requestedDays = Number(searchParams.get("days") || 90);
  const days = Number.isFinite(requestedDays) ? Math.min(Math.max(Math.trunc(requestedDays), 1), 365) : 90;

  const rows = await sql/*sql*/`
    WITH scoped AS (
      SELECT
        b.id, b.bid, b.created_at, t.slug AS tenant_slug,
        COALESCE(NULLIF(b.sdm_config->>'product_name', ''), NULLIF(b.sdm_config #>> '{sun,product,name}', ''), NULLIF(b.sdm_config->>'sku', '')) AS product_name,
        b.sdm_config->'target_countries' AS target_countries,
        COALESCE(NULLIF(b.sdm_config->>'target_country', ''), NULLIF(b.sdm_config->>'target_market', ''), NULLIF(b.sdm_config->>'export_market', '')) AS target_country
      FROM batches b
      JOIN tenants t ON t.id = b.tenant_id
      WHERE (${tenant} = '' OR t.slug = ${tenant}) AND (${bid} = '' OR b.bid = ${bid})
      ORDER BY b.created_at DESC
      LIMIT ${MAX_BATCHES}
    ), observed AS (
      SELECT
        e.id, e.batch_id, e.created_at, UPPER(e.uid_hex) AS uid, NULLIF(e.city, '') AS city, e.country_code, e.geo_country,
        CASE WHEN (to_jsonb(e) #>> '{post_tap_location_observation,consent}') = 'true'
          THEN NULLIF(to_jsonb(e) #>> '{post_tap_location_observation,countryCode}', '') END AS phone_country
      FROM events e
      JOIN scoped s ON s.id = e.batch_id
      WHERE e.source::text = 'real'
        AND e.cmac_ok IS TRUE AND e.allowlisted IS TRUE
        AND LOWER(e.verdict::text) IN ('valid', 'tampered')
        AND e.event_type::text <> 'REPLAY_SUSPECT'
        AND e.created_at >= now() - (${days}::int * INTERVAL '1 day')
    ), spread AS (
      SELECT
        batch_id,
        UPPER(BTRIM(COALESCE(phone_country, NULLIF(country_code, ''), NULLIF(geo_country, ''), ''))) AS country,
        COUNT(*)::int AS touches,
        COUNT(DISTINCT uid)::int AS units,
        COUNT(phone_country)::int AS confirmed,
        MIN(created_at) AS first_at,
        MAX(created_at) AS last_at,
        (ARRAY_AGG(id::text ORDER BY created_at DESC, id DESC))[1:50] AS event_ids,
        (ARRAY_AGG(DISTINCT uid))[1:500] AS uids,
        (ARRAY_AGG(DISTINCT city) FILTER (WHERE city IS NOT NULL))[1:3] AS cities
      FROM observed
      GROUP BY 1, 2
    )
    SELECT s.bid, s.tenant_slug, s.product_name, s.target_countries, s.target_country,
      COALESCE(jsonb_agg(to_jsonb(p) - 'batch_id') FILTER (WHERE p.batch_id IS NOT NULL), '[]'::jsonb) AS countries
    FROM scoped s
    LEFT JOIN spread p ON p.batch_id = s.id
    GROUP BY s.id, s.bid, s.created_at, s.tenant_slug, s.product_name, s.target_countries, s.target_country
    ORDER BY s.created_at DESC
  `;
  return json({
    ok: true, days, limitReached: rows.length >= MAX_BATCHES,
    batches: rows.map((row) => projectMarketCoverage(row as Record<string, unknown>)),
  }, 200, { "cache-control": "no-store" });
}
