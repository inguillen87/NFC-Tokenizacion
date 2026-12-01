export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getConsumerFromRequest } from "../../../lib/consumer-auth";
import { enforceCriticalRateLimit } from "../../../lib/critical-rate-limit";
import { sql } from "../../../lib/db";
import { json } from "../../../lib/http";
import { RequestBodyTooLargeError, readBoundedJsonBody } from "../../../lib/bounded-request-body";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Marca (o desmarca) una opinión pública como útil. Requiere sesión de consumidor: un voto por persona.
 * Sólo opiniones aprobadas, públicas y escritas por el titular registrado; no se puede votar la propia.
 */
export async function POST(req: Request) {
  const consumer = (await getConsumerFromRequest(req)) as { id: string } | null;
  if (!consumer) return json({ ok: false, error: "unauthorized" }, 401);
  const limited = await enforceCriticalRateLimit(req, {
    rateClass: "public_write",
    tenantId: "consumer",
    subjectId: `consumer:${consumer.id}:review-helpful`,
  });
  if (limited) return limited;
  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonBody<Record<string, unknown>>(req, 2_048);
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) return json({ ok: false, error: "payload_too_large" }, 413);
    return json({ ok: false, error: "invalid_json" }, 400);
  }
  const experienceId = typeof body.experienceId === "string" ? body.experienceId.trim() : "";
  if (!UUID.test(experienceId)) return json({ ok: false, error: "experience_id_required" }, 400);
  const helpful = body.helpful !== false;

  const review = (await sql/*sql*/`
    SELECT e.id::text AS id, e.consumer_id::text AS consumer_id
    FROM consumer_product_experiences e
    JOIN consumer_product_ownerships o ON o.id = e.ownership_id AND o.consumer_id = e.consumer_id AND o.status = 'claimed'
    WHERE e.id = ${experienceId} AND e.moderation_status = 'approved' AND e.visibility = 'public'
    LIMIT 1
  `)[0] as { id: string; consumer_id: string } | undefined;
  if (!review) return json({ ok: false, error: "review_not_found" }, 404);
  if (review.consumer_id === String(consumer.id)) return json({ ok: false, error: "own_review" }, 403);

  if (helpful) {
    await sql/*sql*/`
      INSERT INTO consumer_review_helpful_votes (experience_id, consumer_id)
      VALUES (${experienceId}, ${consumer.id})
      ON CONFLICT (experience_id, consumer_id) DO NOTHING
    `;
  } else {
    await sql/*sql*/`
      DELETE FROM consumer_review_helpful_votes WHERE experience_id = ${experienceId} AND consumer_id = ${consumer.id}
    `;
  }
  const count = (await sql/*sql*/`
    SELECT count(*)::int AS n FROM consumer_review_helpful_votes WHERE experience_id = ${experienceId}
  `)[0] as { n: number } | undefined;
  return json({ ok: true, experienceId, voted: helpful, helpfulCount: Number(count?.n) || 0 });
}
