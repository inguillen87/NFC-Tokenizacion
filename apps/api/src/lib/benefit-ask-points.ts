import type { SqlExecutor } from "./db";

type Change = { orderId: string; tenant: string; from: readonly string[]; now: string; change: string };

/**
 * «Entregado»: descuenta los puntos, baja el cupo y cierra el pedido en una sola operación. Si algo no alcanza no cambia nada.
 * El costo es el que la persona vio al pedirlo. El pedido queda bloqueado mientras tanto: dos toques a la vez descuentan una vez.
 */
export function spendBenefitAsk(query: SqlExecutor, { orderId, tenant, from, now, change }: Change) {
  return query/*sql*/`
    WITH ask AS MATERIALIZED (
      SELECT o.id, o.tenant_id, o.consumer_id, o.source_context_json #>> '{reward,id}' AS reward_id,
        (o.source_context_json #>> '{reward,points_cost}')::integer AS points
      FROM marketplace_order_requests o JOIN tenants t ON t.id = o.tenant_id
      WHERE o.id = ${orderId}::uuid AND (${tenant} = '' OR t.slug = ${tenant})
        AND LOWER(o.status) = ANY(${[...from]}::text[])
        AND o.source_context_json->>'cancelled_by' IS DISTINCT FROM 'customer'
        AND jsonb_typeof(o.source_context_json #> '{reward,points_cost}') = 'number'
        AND o.source_context_json #>> '{reward,spent_at}' IS NULL
      FOR UPDATE OF o
    ), locked AS MATERIALIZED (
      SELECT ask.*, reward.program_id, member.id AS member_id, member.points_balance AS balance_before
      FROM ask
      JOIN rewards reward ON reward.id = ask.reward_id::uuid AND reward.tenant_id = ask.tenant_id
      JOIN loyalty_members member ON member.consumer_id = ask.consumer_id AND member.tenant_id = ask.tenant_id AND member.program_id = reward.program_id
      WHERE ask.points >= 0 AND member.status IN ('enrolled', 'verified') AND member.points_balance >= ask.points
        AND (reward.stock_remaining IS NULL OR reward.stock_remaining > 0)
        AND (SELECT count(*) FROM loyalty_members own WHERE own.consumer_id = ask.consumer_id AND own.tenant_id = ask.tenant_id AND own.program_id = reward.program_id) = 1
      FOR UPDATE OF reward, member
    ), ledger AS MATERIALIZED (
      INSERT INTO points_ledger (tenant_id, program_id, member_id, tap_event_id, source, delta, balance_after, idempotency_key, reason, metadata_json)
      SELECT tenant_id, program_id, member_id, NULL, 'REWARD_REDEEMED'::points_source, -points, balance_before - points,
        'benefit-ask:' || id::text || ':spend:' || ${now}::text, 'Benefit delivered by the brand', jsonb_build_object('orderRequestId', id, 'rewardId', reward_id)
      FROM locked
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id
    ), updated_member AS MATERIALIZED (
      UPDATE loyalty_members member SET points_balance = locked.balance_before - locked.points, updated_at = now()
      FROM locked, ledger WHERE member.id = locked.member_id
      RETURNING member.points_balance
    ), updated_reward AS MATERIALIZED (
      UPDATE rewards reward SET stock_remaining = reward.stock_remaining - 1, updated_at = now()
      FROM locked, ledger WHERE reward.id = locked.reward_id::uuid
      RETURNING reward.id
    )
    UPDATE marketplace_order_requests o
    SET status = 'completed', updated_at = ${now}::timestamptz,
        source_context_json = o.source_context_json || ${change}::jsonb
          || jsonb_build_object('status_at', COALESCE(NULLIF(o.source_context_json->'status_at', 'null'::jsonb), '{}'::jsonb) || jsonb_build_object('completed', ${now}::text))
          || jsonb_build_object('reward', o.source_context_json->'reward' || jsonb_build_object('spent_at', ${now}::text))
    FROM locked, updated_member, updated_reward
    WHERE o.id = locked.id
    RETURNING o.id, o.status, o.updated_at, o.source_context_json, o.tenant_id, o.consumer_id, updated_member.points_balance
  `;
}

/** Vuelta atrás de una entrega que había descontado: devuelve los mismos puntos y el cupo, y reabre el pedido. */
export function returnBenefitAsk(query: SqlExecutor, { orderId, tenant, from, now, change, status }: Change & { status: string }) {
  return query/*sql*/`
    WITH ask AS MATERIALIZED (
      SELECT o.id, o.tenant_id, o.consumer_id, o.source_context_json #>> '{reward,id}' AS reward_id,
        (o.source_context_json #>> '{reward,points_cost}')::integer AS points
      FROM marketplace_order_requests o JOIN tenants t ON t.id = o.tenant_id
      WHERE o.id = ${orderId}::uuid AND (${tenant} = '' OR t.slug = ${tenant})
        AND LOWER(o.status) = ANY(${[...from]}::text[])
        AND jsonb_typeof(o.source_context_json #> '{reward,points_cost}') = 'number'
        AND o.source_context_json #>> '{reward,spent_at}' IS NOT NULL
      FOR UPDATE OF o
    ), locked AS MATERIALIZED (
      SELECT ask.*, reward.program_id, member.id AS member_id, member.points_balance AS balance_before
      FROM ask
      JOIN rewards reward ON reward.id = ask.reward_id::uuid AND reward.tenant_id = ask.tenant_id
      JOIN loyalty_members member ON member.consumer_id = ask.consumer_id AND member.tenant_id = ask.tenant_id AND member.program_id = reward.program_id
      WHERE (SELECT count(*) FROM loyalty_members own WHERE own.consumer_id = ask.consumer_id AND own.tenant_id = ask.tenant_id AND own.program_id = reward.program_id) = 1
      FOR UPDATE OF reward, member
    ), ledger AS MATERIALIZED (
      INSERT INTO points_ledger (tenant_id, program_id, member_id, tap_event_id, source, delta, balance_after, idempotency_key, reason, metadata_json)
      SELECT tenant_id, program_id, member_id, NULL, 'ADMIN_ADJUSTMENT'::points_source, points, balance_before + points,
        'benefit-ask:' || id::text || ':return:' || ${now}::text, 'Benefit delivery undone by the brand', jsonb_build_object('orderRequestId', id, 'rewardId', reward_id, 'operation', 'refund')
      FROM locked
      ON CONFLICT (idempotency_key) DO NOTHING
      RETURNING id
    ), updated_member AS MATERIALIZED (
      UPDATE loyalty_members member SET points_balance = locked.balance_before + locked.points, updated_at = now()
      FROM locked, ledger WHERE member.id = locked.member_id
      RETURNING member.points_balance
    ), updated_reward AS MATERIALIZED (
      UPDATE rewards reward SET stock_remaining = reward.stock_remaining + 1, updated_at = now()
      FROM locked, ledger WHERE reward.id = locked.reward_id::uuid
      RETURNING reward.id
    )
    UPDATE marketplace_order_requests o
    SET status = ${status}, updated_at = ${now}::timestamptz,
        source_context_json = o.source_context_json || ${change}::jsonb
          || jsonb_build_object('status_at', COALESCE(NULLIF(o.source_context_json->'status_at', 'null'::jsonb), '{}'::jsonb) || jsonb_build_object(${status}::text, ${now}::text))
          || jsonb_build_object('reward', (o.source_context_json->'reward') - 'spent_at')
    FROM locked, updated_member, updated_reward
    WHERE o.id = locked.id
    RETURNING o.id, o.status, o.updated_at, o.source_context_json, o.tenant_id, o.consumer_id, updated_member.points_balance
  `;
}

/** Por qué no se pudo descontar, para decirlo con palabras. Sólo lee. */
export async function benefitAskObstacle(query: SqlExecutor, { orderId, tenant }: Pick<Change, "orderId" | "tenant">): Promise<"benefit_points_short" | "benefit_out_of_stock" | "order_changed"> {
  const rows = await query/*sql*/`
    SELECT (reward.stock_remaining IS NOT NULL AND reward.stock_remaining <= 0) AS no_stock,
      member.points_balance < (o.source_context_json #>> '{reward,points_cost}')::integer AS short
    FROM marketplace_order_requests o
    JOIN tenants t ON t.id = o.tenant_id
    JOIN rewards reward ON reward.id::text = LOWER(o.source_context_json #>> '{reward,id}') AND reward.tenant_id = o.tenant_id
    JOIN loyalty_members member ON member.consumer_id = o.consumer_id AND member.tenant_id = o.tenant_id AND member.program_id = reward.program_id
    WHERE o.id = ${orderId}::uuid AND (${tenant} = '' OR t.slug = ${tenant}) AND LOWER(o.status) IN ('requested', 'new', 'pending', 'open', 'contacted', 'qualified')
      AND jsonb_typeof(o.source_context_json #> '{reward,points_cost}') = 'number'
    LIMIT 1
  `;
  return rows[0]?.short === true ? "benefit_points_short" : rows[0]?.no_stock === true ? "benefit_out_of_stock" : "order_changed";
}
