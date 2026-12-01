import { sql } from "./db";
import { awardPoints, getActiveProgram } from "./loyalty-service";

/** Puntos por reseña publicada. Se configura por programa con rules_json.pointsPerPublishedReview (entero 1..10000). */
function readRules(program: { rules_json?: unknown } | null | undefined): Record<string, unknown> | null {
  try {
    const raw = program?.rules_json;
    return typeof raw === "string" ? JSON.parse(raw) : (raw as Record<string, unknown> | null);
  } catch {
    return null;
  }
}

function boundedPoints(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= 10_000 ? value : null;
}

/** Bonus por reseña con foto (rules_json.pointsPerReviewPhotoBonus). Sólo aplica si la reseña base también da puntos. */
export function readReviewPhotoBonusPolicy(program: { rules_json?: unknown } | null | undefined) {
  return boundedPoints(readRules(program)?.pointsPerReviewPhotoBonus);
}

export function readReviewPointsPolicy(program: { rules_json?: unknown } | null | undefined) {
  let rules: Record<string, unknown> | null = null;
  try {
    const raw = program?.rules_json;
    rules = typeof raw === "string" ? JSON.parse(raw) : (raw as Record<string, unknown> | null);
  } catch {
    return null;
  }
  const points = rules?.pointsPerPublishedReview;
  return typeof points === "number" && Number.isSafeInteger(points) && points >= 1 && points <= 10_000 ? points : null;
}

/**
 * Otorga puntos una sola vez por reseña publicada (idempotencia por id de reseña).
 * Sólo si la reseña está aprobada y pública, tiene titularidad reclamada y el consumidor es miembro del programa.
 * Nunca lanza: si algo no aplica devuelve el motivo y la reseña sigue publicada igual.
 */
export async function awardPublishedReviewPoints(experienceId: string) {
  try {
    const review = (await sql/*sql*/`
      SELECT e.id::text AS id, e.tenant_id, e.consumer_id, e.uid_hex,
        (jsonb_typeof(e.photo_urls_json) = 'array' AND jsonb_array_length(e.photo_urls_json) > 0) AS has_photo
      FROM consumer_product_experiences e
      JOIN consumer_product_ownerships o ON o.id = e.ownership_id AND o.consumer_id = e.consumer_id AND o.status = 'claimed'
      WHERE e.id = ${experienceId}
        AND e.moderation_status = 'approved'
        AND e.visibility = 'public'
      LIMIT 1
    `)[0] as { id: string; tenant_id: string; consumer_id: string; uid_hex: string | null; has_photo: boolean | null } | undefined;
    if (!review) return { awarded: false, points: 0, reason: "review_not_eligible" as const };
    const program = await getActiveProgram(review.tenant_id);
    if (!program) return { awarded: false, points: 0, reason: "program_not_found" as const };
    const points = readReviewPointsPolicy(program);
    if (!points) return { awarded: false, points: 0, reason: "review_points_not_configured" as const };
    const member = (await sql/*sql*/`
      SELECT id FROM loyalty_members
      WHERE tenant_id = ${review.tenant_id}
        AND program_id = ${program.id}
        AND consumer_id = ${review.consumer_id}
        AND status IN ('anonymous', 'enrolled', 'verified')
      ORDER BY updated_at DESC
      LIMIT 1
    `)[0] as { id: string } | undefined;
    if (!member) return { awarded: false, points: 0, reason: "not_a_member" as const };
    const result = await awardPoints({
      tenantId: review.tenant_id,
      programId: String(program.id),
      memberId: member.id,
      delta: points,
      source: "REVIEW_PUBLISHED",
      idempotencyKey: `review:${review.id}`,
      reason: "Published verified review",
      metadata: { experienceId: review.id, uid: review.uid_hex || null },
    });
    const bonus = review.has_photo ? readReviewPhotoBonusPolicy(program) : null;
    let bonusAwarded = 0;
    if (bonus && (result.awarded || result.duplicate)) {
      const bonusResult = await awardPoints({
        tenantId: review.tenant_id,
        programId: String(program.id),
        memberId: member.id,
        delta: bonus,
        source: "REVIEW_PUBLISHED",
        idempotencyKey: `review-photo:${review.id}`,
        reason: "Published verified review with photo",
        metadata: { experienceId: review.id, uid: review.uid_hex || null, photoBonus: true },
      });
      if (bonusResult.awarded) bonusAwarded = bonus;
    }
    if (result.awarded) return { awarded: true, points: points + bonusAwarded, reason: "awarded" as const };
    if (bonusAwarded) return { awarded: true, points: bonusAwarded, reason: "awarded" as const };
    if (result.duplicate) return { awarded: false, points: 0, reason: "already_awarded" as const };
    return { awarded: false, points: 0, reason: "award_failed" as const };
  } catch {
    return { awarded: false, points: 0, reason: "award_failed" as const };
  }
}
