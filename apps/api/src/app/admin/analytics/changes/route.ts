export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { effectiveTenantFilter } from "../../../../lib/admin-tenant-filter";
import { checkAdminPermission, checkAdminWithPermission, getAdminTenantScope } from "../../../../lib/auth";
import { sql } from "../../../../lib/db";
import { json } from "../../../../lib/http";

const PERIODS = [1, 7, 30];
/** «Por primera vez» se afirma mirando hasta un año atrás. */
const HISTORY_DAYS = 365;

/**
 * Qué cambió entre este período y el anterior del mismo largo.
 * Cuenta sólo toques físicos con firma válida, la misma regla del mercado de destino. Devuelve cantidades por lugar y por
 * producto: ninguna etiqueta, persona ni coordenada.
 */
export async function GET(req: Request) {
  const auth = await checkAdminWithPermission(req, "analytics:read");
  if (auth) return auth;
  const { searchParams } = new URL(req.url);
  const requested = Number(searchParams.get("days"));
  const days = PERIODS.includes(requested) ? requested : 30;
  const { forcedTenantSlug } = getAdminTenantScope(req);
  const tenant = effectiveTenantFilter({ forcedTenantSlug, requestedTenantSlug: searchParams.get("tenant") });
  const people = checkAdminPermission(req, "crm:read") === null;

  const [row] = await sql/*sql*/`
    WITH limits AS MATERIALIZED (
      SELECT now() - make_interval(days => ${days}::int) AS since, now() - make_interval(days => ${days * 2}::int) AS before_since
    ), valid AS MATERIALIZED (
      SELECT e.batch_id, UPPER(e.uid_hex) AS uid, NULLIF(BTRIM(e.city), '') AS city,
        UPPER(COALESCE(NULLIF(BTRIM(e.country_code), ''), NULLIF(BTRIM(e.geo_country), ''))) AS country,
        CASE WHEN e.created_at >= limits.since THEN 'now' WHEN e.created_at >= limits.before_since THEN 'before' ELSE 'earlier' END AS period
      FROM events e
      JOIN batches b ON b.id = e.batch_id
      JOIN tenants t ON t.id = b.tenant_id
      CROSS JOIN limits
      WHERE (${tenant} = '' OR t.slug = ${tenant})
        AND e.source::text = 'real' AND e.cmac_ok IS TRUE AND e.allowlisted IS TRUE
        AND LOWER(e.verdict::text) IN ('valid', 'tampered') AND e.event_type::text <> 'REPLAY_SUSPECT'
        AND e.created_at >= now() - make_interval(days => ${HISTORY_DAYS}::int)
    ), places AS (
      SELECT country, city, count(*) FILTER (WHERE period = 'now')::int AS now, count(*) FILTER (WHERE period = 'before')::int AS before,
        count(*) FILTER (WHERE period <> 'now')::int AS ever
      FROM valid WHERE country ~ '^[A-Z]{2}$' GROUP BY country, city
      HAVING count(*) FILTER (WHERE period <> 'earlier') > 0
      ORDER BY 3 DESC, 4 DESC LIMIT 60
    ), countries AS (
      SELECT country, count(*) FILTER (WHERE period = 'now')::int AS now, count(*) FILTER (WHERE period = 'before')::int AS before,
        count(*) FILTER (WHERE period <> 'now')::int AS ever
      FROM valid WHERE country ~ '^[A-Z]{2}$' GROUP BY country
      HAVING count(*) FILTER (WHERE period <> 'earlier') > 0
      ORDER BY 2 DESC, 3 DESC LIMIT 60
    ), products AS (
      SELECT b.bid, COALESCE(NULLIF(b.sdm_config->>'product_name', ''), NULLIF(b.sdm_config #>> '{sun,product,name}', ''), NULLIF(b.sdm_config->>'sku', '')) AS name,
        count(*) FILTER (WHERE v.period = 'now')::int AS now, count(*) FILTER (WHERE v.period = 'before')::int AS before
      FROM valid v JOIN batches b ON b.id = v.batch_id
      WHERE v.period <> 'earlier' GROUP BY b.id, b.bid, 2
      ORDER BY 3 DESC, 4 DESC LIMIT 60
    ), members AS (
      SELECT count(*) FILTER (WHERE m.joined_at >= limits.since)::int AS now, count(*) FILTER (WHERE m.joined_at < limits.since)::int AS before
      FROM tenant_consumer_memberships m JOIN tenants t ON t.id = m.tenant_id CROSS JOIN limits
      WHERE ${people}::boolean AND (${tenant} = '' OR t.slug = ${tenant}) AND m.joined_at >= limits.before_since
    )
    SELECT
      (SELECT count(*)::int FROM valid WHERE period = 'now') AS touches_now,
      (SELECT count(*)::int FROM valid WHERE period = 'before') AS touches_before,
      (SELECT count(DISTINCT uid)::int FROM valid WHERE period = 'now') AS units_now,
      (SELECT count(DISTINCT uid)::int FROM valid WHERE period = 'before') AS units_before,
      (SELECT COALESCE(jsonb_agg(to_jsonb(places)), '[]'::jsonb) FROM places) AS places,
      (SELECT COALESCE(jsonb_agg(to_jsonb(countries)), '[]'::jsonb) FROM countries) AS countries,
      (SELECT COALESCE(jsonb_agg(to_jsonb(products)), '[]'::jsonb) FROM products) AS products,
      (SELECT to_jsonb(members) FROM members) AS members
  `;
  return json({
    ok: true, days, historyDays: HISTORY_DAYS,
    touches: { now: row.touches_now, before: row.touches_before },
    units: { now: row.units_now, before: row.units_before },
    places: row.places, countries: row.countries, products: row.products,
    members: people ? row.members : null,
  }, 200, { "cache-control": "private, no-store" });
}
