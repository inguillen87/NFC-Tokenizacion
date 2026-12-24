import { sql } from "./db";
import { loyaltyCardState, loyaltyObjectId, type LoyaltyCardInput, type LoyaltyLocale } from "./google-wallet-loyalty";
import { patchWalletObject, readGoogleWalletFederationConfig, vercelOidcToken } from "./google-wallet-signer";

/** Saldo y próximo beneficio del socio en una marca. Null si no es socio activo o el programa no está vigente. */
export async function readLoyaltyCard(input: { consumerId: string; tenantId?: string | null; tenantSlug?: string | null }): Promise<(LoyaltyCardInput & { tenantId: string }) | null> {
  const [row] = await sql/*sql*/`
    SELECT m.id::text AS membership_id, m.tenant_id::text AS tenant_id, COALESCE(lm.points_balance, m.points_balance) AS points_balance, COALESCE(lm.lifetime_points, m.lifetime_points) AS lifetime_points, t.slug, t.name AS tenant_name, p.id::text AS program_id, p.name AS program_name, p.points_name, c.preferred_locale
    FROM tenant_consumer_memberships m
    JOIN tenants t ON t.id = m.tenant_id
    JOIN consumers c ON c.id = m.consumer_id
    JOIN LATERAL (
      SELECT id, name, points_name FROM loyalty_programs
      WHERE tenant_id = m.tenant_id AND status = 'active' AND start_at <= now() AND (end_at IS NULL OR end_at >= now())
      ORDER BY created_at DESC LIMIT 1
    ) p ON true
    LEFT JOIN loyalty_members lm ON lm.program_id = p.id AND lm.consumer_id = m.consumer_id AND lm.tenant_id = m.tenant_id
    WHERE m.consumer_id = ${input.consumerId}::uuid AND m.status = 'active'
      AND (${input.tenantId || null}::uuid IS NULL OR m.tenant_id = ${input.tenantId || null}::uuid)
      AND (${input.tenantSlug || null}::text IS NULL OR t.slug = ${input.tenantSlug || null}::text)
    LIMIT 1`;
  if (!row) return null;
  const rewards = await sql/*sql*/`
    SELECT title, points_cost, (requires_age_gate = false AND eligibility_json = '{}'::jsonb) AS open_to_all FROM rewards
    WHERE program_id = ${row.program_id}::uuid AND status = 'active'
      AND NOT EXISTS (SELECT 1 FROM consumer_reward_claims c WHERE c.reward_id = rewards.id AND c.consumer_id = ${input.consumerId}::uuid) AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())
      AND (stock_remaining IS NULL OR stock_remaining > 0) AND points_cost > 0
    ORDER BY points_cost ASC, title ASC LIMIT 50`;
  // Vouchers ya reservados y todavía sin usar. Sin vencimiento explícito duran 48 horas, igual que en el portal.
  const [held] = await sql/*sql*/`
    SELECT count(*)::int AS vouchers FROM consumer_reward_claims c
    WHERE c.consumer_id = ${input.consumerId}::uuid AND c.tenant_id = ${row.tenant_id}::uuid AND c.status = 'claimed'
      AND NOT (c.metadata_json ? 'expires_at') AND c.created_at > now() - interval '48 hours'`;
  const balance = Number(row.points_balance || 0);
  // Los que piden requisitos (mayoría de edad, por ejemplo) no se prometen como canjeables: se avisan aparte.
  const list = rewards.filter((r) => r.open_to_all === true).map((r) => ({ title: String(r.title || ""), cost: Number(r.points_cost) })).filter((r) => r.title);
  // El idioma sale de la cuenta: así no cambia entre guardar la tarjeta y actualizarla.
  const lang = String(row.preferred_locale || "").slice(0, 2).toLowerCase();
  const locale: LoyaltyLocale = lang === "en" || lang === "pt" ? lang : "es";
  return {
    tenantId: String(row.tenant_id), tenantSlug: String(row.slug), tenantName: String(row.tenant_name || row.slug), programName: String(row.program_name || "Club"), pointsName: String(row.points_name || "Puntos"),
    membershipId: String(row.membership_id), balance, lifetime: Number(row.lifetime_points || 0),
    available: list.filter((r) => r.cost <= balance).at(-1) ?? null, next: list.find((r) => r.cost > balance) ?? null, restricted: rewards.length - list.length, vouchers: Number(held?.vouchers || 0), locale,
  };
}

/** Actualiza la tarjeta guardada, si existe. Nunca lanza: los puntos ya están registrados en nexID. */
export async function refreshLoyaltyCard(req: Request, input: { consumerId: string; tenantId: string; notify?: boolean }) {
  try {
    const config = readGoogleWalletFederationConfig(), oidc = config && vercelOidcToken(req);
    if (!config || !oidc) return "not_configured";
    const card = await readLoyaltyCard({ consumerId: input.consumerId, tenantId: input.tenantId });
    if (!card) return "not_member";
    const result = await patchWalletObject(config, oidc, "loyaltyObject", loyaltyObjectId(config.issuerId, card.membershipId), { ...loyaltyCardState(card), ...(input.notify === false ? {} : { notifyPreference: "NOTIFY_ON_UPDATE" }) });
    console.log("[wallet_loyalty_refresh]", JSON.stringify({ result }));
    return result;
  } catch (error) {
    console.error("[wallet_loyalty_refresh_failed]", error instanceof Error ? error.message.slice(0, 80) : "unknown");
    return "failed";
  }
}

/** Programa la actualización para después de responder. Fuera de una solicitud de Next (pruebas) no hace nada. */
export async function scheduleLoyaltyCardRefresh(req: Request, input: { consumerId: string; tenantId: unknown; notify?: boolean }) {
  if (!input.tenantId || !readGoogleWalletFederationConfig()) return;
  try {
    const { after } = await import("next/server");
    after(() => refreshLoyaltyCard(req, { consumerId: input.consumerId, tenantId: String(input.tenantId), notify: input.notify }));
  } catch { /* sin contexto de solicitud */ }
}
