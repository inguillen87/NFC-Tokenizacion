export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { sql } from "../../../lib/db";
import { readReviewPhotoBonusPolicy, readReviewPointsPolicy } from "../../../lib/review-points";

const HEADERS = { "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" };
const TENANT_PATTERN = /^[a-z0-9][a-z0-9._-]{0,119}$/;
const BID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;

type ReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  country: string | null;
  original_locale: string | null;
  brand_response: string | null;
  created_at: string;
  product: string;
  helpful_count: number | null;
};

/**
 * Opiniones públicas de un lote. Sólo devuelve reseñas aprobadas y públicas escritas por el dueño
 * registrado (titularidad 'claimed') de una unidad del lote. Nunca expone identidad del consumidor, UID, ciudad ni evento.
 */
export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const tenant = String(query.get("tenant") || "").trim().toLowerCase();
  const bid = String(query.get("bid") || "").trim();
  const product = String(query.get("product") || "").trim().slice(0, 160);
  if (!TENANT_PATTERN.test(tenant) || !BID_PATTERN.test(bid)) {
    return Response.json({ ok: false, reason: "invalid_scope" }, { status: 400, headers: HEADERS });
  }
  try {
    const rows = await sql/*sql*/`
      SELECT
        e.id::text AS id,
        e.rating,
        e.title,
        e.body,
        e.country,
        e.original_locale,
        e.brand_response,
        to_char(e.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at,
        COALESCE(NULLIF(tp.product_name, ''), e.product_name) AS product,
        (SELECT count(*)::int FROM consumer_review_helpful_votes v WHERE v.experience_id = e.id) AS helpful_count
      FROM consumer_product_experiences e
      JOIN tenants t ON t.id = e.tenant_id
      JOIN batches b ON b.tenant_id = t.id AND upper(b.bid) = upper(${bid})
      JOIN consumer_product_ownerships o ON o.id = e.ownership_id AND o.consumer_id = e.consumer_id AND o.status = 'claimed'
      JOIN tags tg ON upper(tg.uid_hex) = upper(e.uid_hex) AND tg.batch_id = b.id
      LEFT JOIN tag_profiles tp ON tp.tag_id = tg.id
      WHERE t.slug = ${tenant}
        AND e.moderation_status = 'approved'
        AND e.visibility = 'public'
        AND (${product} = '' OR lower(COALESCE(NULLIF(tp.product_name, ''), e.product_name)) = lower(${product}))
      ORDER BY helpful_count DESC, e.created_at DESC
      LIMIT 6
    ` as ReviewRow[];
    const reviews = rows.map((row) => ({
      id: row.id,
      rating: Math.max(1, Math.min(5, Number(row.rating) || 0)),
      title: row.title ? String(row.title).slice(0, 160) : null,
      body: String(row.body || "").slice(0, 1200),
      country: row.country && /^[A-Za-z]{2}$/.test(row.country) ? row.country.toUpperCase() : null,
      locale: row.original_locale ? String(row.original_locale).slice(0, 12) : null,
      brandResponse: row.brand_response ? String(row.brand_response).slice(0, 1200) : null,
      createdAt: row.created_at,
      product: String(row.product || "").slice(0, 160),
      helpfulCount: Math.max(0, Number(row.helpful_count) || 0),
    }));
    let incentive: { pointsPerReview: number; photoBonus: number | null; pointsName: string | null; programName: string | null } | null = null;
    try {
      const program = (await sql/*sql*/`
        SELECT p.name, p.points_name, p.rules_json
        FROM loyalty_programs p
        JOIN tenants t ON t.id = p.tenant_id
        WHERE t.slug = ${tenant}
          AND p.status = 'active'
          AND p.start_at <= now()
          AND (p.end_at IS NULL OR p.end_at >= now())
        ORDER BY p.start_at DESC
        LIMIT 1
      `)[0] as { name: string | null; points_name: string | null; rules_json: unknown } | undefined;
      const pointsPerReview = readReviewPointsPolicy(program);
      if (program && pointsPerReview) {
        incentive = {
          pointsPerReview,
          photoBonus: readReviewPhotoBonusPolicy(program),
          pointsName: program.points_name ? String(program.points_name).slice(0, 40) : null,
          programName: program.name ? String(program.name).slice(0, 80) : null,
        };
      }
    } catch {
      incentive = null;
    }
    const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null;
    return Response.json({
      ok: true,
      protocol: "nexid.product-reviews.v1",
      scope: { tenant, bid, product: product || null },
      summary: { count: reviews.length, average: average === null ? null : Math.round(average * 10) / 10 },
      reviews,
      incentive,
      moderatedByBrand: true,
    }, { headers: HEADERS });
  } catch {
    return Response.json({ ok: false, reason: "product_reviews_unavailable" }, { status: 503, headers: { ...HEADERS, "cache-control": "no-store" } });
  }
}
