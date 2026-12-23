export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

import { ensureSdkSchema } from "../../../../../../../../lib/commercial-runtime-schema";
import { sql } from "../../../../../../../../lib/db";
import { json } from "../../../../../../../../lib/http";
import { authenticateSdkRequest, logSdkUsage } from "../../../../../../../../lib/sdk-auth";
import { enforceSdkAuthenticationRateLimit, enforceSdkRateLimit } from "../../../../../../../../lib/critical-rate-limit";
import { after } from "next/server";
import { notifyJourneyAlert } from "../../../../../../../../lib/journey-alert-notify";
import { JourneyError, appendJourneyReadings } from "../../../../../../../../lib/product-journey";

const ENDPOINT = "sdk.products.journey.readings";

// Ingesta de sensores con clave de API de la empresa (scope sdk:logistics): un gateway IoT suma lecturas a una métrica
// de una etapa ya creada en la historia del producto. La empresa sale de la clave: nunca se acepta un tenant en el cuerpo.
export async function POST(req: Request, { params }: { params: Promise<{ bid: string }> }) {
  const startedAt = Date.now();
  const authRateLimited = await enforceSdkAuthenticationRateLimit(req);
  if (authRateLimited) return authRateLimited;
  const auth = await authenticateSdkRequest(req, "sdk:logistics");
  if (!auth.ok) {
    await logSdkUsage({ req, endpoint: ENDPOINT, statusCode: auth.response.status, startedAt, reason: "auth_failed" });
    return auth.response;
  }
  const rateLimited = await enforceSdkRateLimit(req, auth.context);
  if (rateLimited) return rateLimited;
  const trace_id = auth.context.traceId;
  const fail = async (status: number, reason: string, meta: Record<string, unknown> = {}) => {
    await logSdkUsage({ req, context: auth.context, endpoint: ENDPOINT, statusCode: status, startedAt, reason, meta });
    return json({ ok: false, reason, trace_id }, status);
  };

  await ensureSdkSchema();
  const bid = decodeURIComponent((await params).bid || "").trim();
  if (!bid) return fail(400, "bid_required");
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > 200_000) return fail(413, "body_too_large");
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "invalid_body", { bid });

  // Dos envíos simultáneos: el segundo reintenta sobre la versión ya actualizada en vez de pisarla.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const [batch] = await sql/*sql*/`
      SELECT b.id::text AS id, b.sdm_config->'sun'->'journey' AS journey
      FROM batches b WHERE b.tenant_id = ${auth.context.tenantId} AND b.bid = ${bid} LIMIT 1`;
    if (!batch) return fail(404, "batch_not_found_for_tenant", { bid });
    let result;
    try {
      result = appendJourneyReadings(batch.journey, body);
    } catch (error) {
      if (error instanceof JourneyError) return fail(error.status, error.reason, { bid });
      throw error;
    }
    const serialized = JSON.stringify(result.journey);
    if (serialized.length > 400_000) return fail(413, "journey_too_large", { bid });
    const stored = batch.journey as Record<string, unknown> | null;
    const previous = typeof stored?.updatedAt === "string" ? stored.updatedAt : null;
    const updated = await sql/*sql*/`
      UPDATE batches SET sdm_config = jsonb_set(sdm_config, '{sun,journey}', ${serialized}::jsonb, true)
      WHERE id = ${batch.id} AND tenant_id = ${auth.context.tenantId}
        AND (sdm_config->'sun'->'journey'->>'updatedAt') IS NOT DISTINCT FROM ${previous}
      RETURNING id`;
    if (!updated.length) continue;
    // El aviso sale después de responder: un correo lento no frena al gateway.
    after(() => notifyJourneyAlert({ batchId: String(batch.id), tenantId: auth.context.tenantId, tenantSlug: auth.context.tenantSlug, tenantName: auth.context.tenantName, bid, before: batch.journey, after: result.journey, stage: result.stage, metric: result.metric }));
    const summary = { stage: result.stage, metric: result.metric, received: result.received, added: result.added, total: result.total, created: result.created };
    await logSdkUsage({ req, context: auth.context, endpoint: ENDPOINT, statusCode: 200, startedAt, meta: { bid, ...summary } });
    return json({ ok: true, bid, ...summary, published: result.journey.published, trace_id });
  }
  return fail(409, "journey_busy", { bid });
}
