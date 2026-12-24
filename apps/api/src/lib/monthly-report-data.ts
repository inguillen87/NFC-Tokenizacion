import { sql } from "./db";
import { SUN_AUTOMATED_FETCH_USER_AGENT_PATTERN_SOURCE } from "./sun-automated-fetch";
import { MONTHLY_REPORT_VERSION, fillDays, monthlySensors, type MonthWindow } from "./monthly-report";

const num = (v: unknown) => Number(v || 0);

/** Informe mensual de una empresa. Solo lecturas reales y solo conteos: sin UID, personas ni coordenadas. Null si la empresa no existe. */
export async function loadMonthlyReport(slug: string, w: MonthWindow) {
  const [tenant] = await sql`SELECT id::text AS id, slug, name FROM tenants WHERE slug = ${slug} LIMIT 1`;
  if (!tenant) return null;
  const bots = SUN_AUTOMATED_FETCH_USER_AGENT_PATTERN_SOURCE;
  const [totals, daily, countries, products, prizes, journeys] = await Promise.all([
    sql`SELECT (e.created_at >= ${w.from}::timestamptz) AS current, COUNT(*)::int AS taps, COUNT(DISTINCT UPPER(e.uid_hex))::int AS units,
        COUNT(*) FILTER (WHERE e.verdict = 'valid' OR e.result = 'VALID' OR e.result LIKE 'VALID_%')::int AS valid,
        COUNT(*) FILTER (WHERE e.verdict IN ('replay_suspect', 'blocked_replay') OR e.result IN ('DUPLICATE','REPLAY_SUSPECT'))::int AS duplicates,
        COUNT(*) FILTER (WHERE e.verdict = 'tampered' OR e.result IN ('TAMPER','TAMPER_RISK','TAMPER_UNVERIFIED','TAMPERED'))::int AS tamper
      FROM events e WHERE e.tenant_id = ${tenant.id}::uuid AND e.source::text = 'real'
        AND e.created_at >= ${w.previousFrom}::timestamptz AND e.created_at < ${w.to}::timestamptz AND COALESCE(e.user_agent, '') !~* ${bots}
      GROUP BY 1`,
    sql`SELECT to_char(e.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD') AS d, COUNT(*)::int AS taps
      FROM events e WHERE e.tenant_id = ${tenant.id}::uuid AND e.source::text = 'real'
        AND e.created_at >= ${w.from}::timestamptz AND e.created_at < ${w.to}::timestamptz AND COALESCE(e.user_agent, '') !~* ${bots}
      GROUP BY 1`,
    sql`SELECT COALESCE(NULLIF(e.country_code, ''), NULLIF(e.geo_country, ''), '--') AS code, COUNT(*)::int AS taps
      FROM events e WHERE e.tenant_id = ${tenant.id}::uuid AND e.source::text = 'real'
        AND e.created_at >= ${w.from}::timestamptz AND e.created_at < ${w.to}::timestamptz AND COALESCE(e.user_agent, '') !~* ${bots}
      GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 40`,
    sql`SELECT b.bid, COALESCE(NULLIF(b.sdm_config->'sun'->'product'->>'name', ''), NULLIF(b.sdm_config->>'product_name', '')) AS name, COUNT(*)::int AS taps
      FROM events e JOIN batches b ON b.id = e.batch_id WHERE e.tenant_id = ${tenant.id}::uuid AND b.tenant_id = ${tenant.id}::uuid AND e.source::text = 'real'
        AND e.created_at >= ${w.from}::timestamptz AND e.created_at < ${w.to}::timestamptz AND COALESCE(e.user_agent, '') !~* ${bots}
      GROUP BY 1, 2 ORDER BY 3 DESC, 1 LIMIT 6`,
    sql`SELECT COUNT(*) FILTER (WHERE outcome = 'won' AND created_at >= ${w.from}::timestamptz AND created_at < ${w.to}::timestamptz)::int AS won,
        COUNT(*) FILTER (WHERE status = 'redeemed' AND redeemed_at >= ${w.from}::timestamptz AND redeemed_at < ${w.to}::timestamptz)::int AS redeemed
      FROM unit_prize_claims WHERE tenant_id = ${tenant.id}::uuid`,
    sql`SELECT bid, sdm_config->'sun'->'journey' AS journey FROM batches WHERE tenant_id = ${tenant.id}::uuid AND sdm_config->'sun'->'journey' IS NOT NULL LIMIT 200`,
  ]);
  const pick = (current: boolean) => { const r = totals.find((x) => Boolean(x.current) === current); return { taps: num(r?.taps), units: num(r?.units), valid: num(r?.valid), duplicates: num(r?.duplicates), tamper: num(r?.tamper) }; };
  return {
    ok: true as const, schemaVersion: MONTHLY_REPORT_VERSION, generatedAt: new Date().toISOString(), month: w.month, complete: w.complete,
    tenant: { id: String(tenant.id), slug: String(tenant.slug), name: String(tenant.name) }, current: pick(true), previous: pick(false), daily: fillDays(w, daily),
    countries: countries.map((r) => ({ code: String(r.code), taps: num(r.taps) })),
    products: products.map((r) => ({ bid: String(r.bid), name: r.name ? String(r.name) : null, taps: num(r.taps) })),
    prizes: { won: num(prizes[0]?.won), redeemed: num(prizes[0]?.redeemed) },
    sensors: monthlySensors(journeys as Array<{ bid: unknown; journey: unknown }>, w),
  };
}
export type MonthlyReportData = NonNullable<Awaited<ReturnType<typeof loadMonthlyReport>>>;
