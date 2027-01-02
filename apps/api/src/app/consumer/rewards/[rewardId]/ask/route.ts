export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { askableNeeds, cleanBrandReply, storedOrderStatuses } from "@product/core";
import { readBoundedJsonBody, RequestBodyTooLargeError } from "../../../../../lib/bounded-request-body";
import { ensureConsumerPortalSchema } from "../../../../../lib/commercial-runtime-schema";
import { getConsumerFromRequest } from "../../../../../lib/consumer-auth";
import { enforceConsumerMutationOrigin } from "../../../../../lib/consumer-mutation-origin";
import { getPrivateConsumerRewardsSnapshot } from "../../../../../lib/consumer-rewards-read-model";
import { enforceCriticalRateLimit } from "../../../../../lib/critical-rate-limit";
import { sql } from "../../../../../lib/db";
import { json } from "../../../../../lib/http";

const PRIVATE = { "cache-control": "private, no-store" };

/**
 * La persona le pide a la marca un beneficio que el sistema no puede habilitar solo. No reserva, no descuenta puntos y no
 * baja el cupo: eso pasa cuando la marca lo marca como entregado.
 */
export async function POST(req: Request, { params }: { params: Promise<{ rewardId: string }> }) {
  const crossSite = enforceConsumerMutationOrigin(req);
  if (crossSite) return crossSite;
  const consumer = await getConsumerFromRequest(req);
  if (!consumer) return json({ ok: false, error: "unauthorized" }, 401, PRIVATE);
  const limited = await enforceCriticalRateLimit(req, { rateClass: "public_write", tenantId: "consumer", subjectId: `consumer:${consumer.id}:reward-ask` });
  if (limited) return limited;
  const rewardId = String((await params).rewardId ?? "").toLowerCase();
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(rewardId)) return json({ ok: false, error: "invalid_reward_id" }, 400, PRIVATE);
  let body: { note?: unknown } | null;
  try { body = await readBoundedJsonBody<{ note?: unknown }>(req, 4 * 1024); }
  catch (error) { const big = error instanceof RequestBodyTooLargeError; return json({ ok: false, error: big ? "request_body_too_large" : "invalid_json" }, big ? 413 : 400, PRIVATE); }

  await ensureConsumerPortalSchema();
  const { items } = await getPrivateConsumerRewardsSnapshot(String(consumer.id));
  const item = items.find((reward) => !reward.claim_id && reward.id.toLowerCase() === rewardId);
  const needs = item && item.catalog_state === "reported" && !item.can_claim ? askableNeeds(item.claim_unavailable_reasons) : null;
  if (!item || !needs || item.points_cost === null) return json({ ok: false, error: "reward_not_askable" }, 409, PRIVATE);

  const open = [...storedOrderStatuses("requested"), ...storedOrderStatuses("contacted")];
  const context = JSON.stringify({ source: "reward_request", reward: { id: rewardId, title: item.title, points_cost: item.points_cost, needs } });
  const note = cleanBrandReply(body?.note);
  const created = await sql/*sql*/`
    INSERT INTO marketplace_order_requests (consumer_id, tenant_id, quantity, consumer_message, contact_json, source_context_json)
    SELECT ${consumer.id}::uuid, reward.tenant_id, 1, ${note}, ${JSON.stringify({ email: consumer.email ?? null, phone: consumer.phone ?? null })}::jsonb, ${context}::jsonb
    FROM rewards reward JOIN tenants tenant ON tenant.id = reward.tenant_id
    WHERE reward.id = ${rewardId}::uuid AND tenant.slug = ${item.tenant_slug}
      AND NOT EXISTS (
        SELECT 1 FROM marketplace_order_requests prior
        WHERE prior.consumer_id = ${consumer.id}::uuid AND prior.tenant_id = reward.tenant_id
          AND prior.source_context_json #>> '{reward,id}' = ${rewardId} AND LOWER(prior.status) = ANY(${open}::text[])
      )
    RETURNING id, created_at
  `;
  if (created[0]) return json({ ok: true, id: created[0].id, created_at: created[0].created_at, duplicate: false }, 201, PRIVATE);
  const prior = await sql/*sql*/`
    SELECT id, created_at FROM marketplace_order_requests
    WHERE consumer_id = ${consumer.id}::uuid AND source_context_json #>> '{reward,id}' = ${rewardId} AND LOWER(status) = ANY(${open}::text[])
    ORDER BY created_at DESC LIMIT 1
  `;
  if (!prior[0]) return json({ ok: false, error: "reward_not_askable" }, 409, PRIVATE);
  return json({ ok: true, id: prior[0].id, created_at: prior[0].created_at, duplicate: true }, 200, PRIVATE);
}
