// Premios por unidad (botella, bidón): la bodega o la marca define una campaña por lote.
//  - batch_all: toda unidad auténtica del lote trae el premio (sin azar).
//  - golden: solo algunas unidades lo traen. La asignación es determinística por unidad
//    (HMAC del secreto de la campaña sobre el UID), con cupo máximo y compromiso publicado
//    (sha256 del secreto) para que, al cerrar, cualquiera pueda auditar que nadie eligió ganadores a mano.
//    Exige bases y condiciones y un canal de participación gratuita antes de activarse.
import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";

export const PRIZE_KINDS = ["tasting", "event", "discount", "gift", "points"] as const;
export type PrizeKind = (typeof PRIZE_KINDS)[number];
export type PrizeMode = "batch_all" | "golden";

export type CampaignInput = {
  mode: PrizeMode;
  prizeKind: PrizeKind;
  prizeTitle: string;
  prizeDescription: string | null;
  pointsValue: number | null;
  winRateBps: number | null;
  winnersTotal: number | null;
  legalTermsUrl: string | null;
  freeEntryChannel: string | null;
  redeemUntil: string | null;
  endsAt: string | null;
};

export class UnitPrizeError extends Error {
  constructor(public reason: string, public status = 400) { super(reason); }
}

const text = (value: unknown, max: number) => {
  if (typeof value !== "string") return null;
  const clean = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return clean ? clean.slice(0, max) : null;
};
const int = (value: unknown, min: number, max: number) => {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};
const isoDate = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) return null;
  const t = Date.parse(value);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

export function normalizeCampaignInput(raw: unknown): CampaignInput {
  const body = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const mode: PrizeMode = body.mode === "golden" ? "golden" : body.mode === "batch_all" ? "batch_all" : (() => { throw new UnitPrizeError("prize_mode_required"); })();
  const prizeKind = PRIZE_KINDS.includes(body.prizeKind as PrizeKind) ? (body.prizeKind as PrizeKind) : null;
  if (!prizeKind) throw new UnitPrizeError("prize_kind_required");
  const prizeTitle = text(body.prizeTitle, 80);
  if (!prizeTitle) throw new UnitPrizeError("prize_title_required");
  const pointsValue = prizeKind === "points" ? int(body.pointsValue, 1, 100000) : null;
  if (prizeKind === "points" && pointsValue === null) throw new UnitPrizeError("points_value_required");
  const legalTermsUrl = text(body.legalTermsUrl, 500);
  if (legalTermsUrl && !/^https:\/\/[^\s]+$/.test(legalTermsUrl)) throw new UnitPrizeError("legal_terms_url_invalid");
  const freeEntryChannel = text(body.freeEntryChannel, 300);
  const winRateBps = mode === "golden" ? int(body.winRateBps, 1, 10000) : null;
  const winnersTotal = mode === "golden" ? int(body.winnersTotal, 1, 1_000_000) : null;
  if (mode === "golden") {
    if (winRateBps === null) throw new UnitPrizeError("win_rate_required");
    if (winnersTotal === null) throw new UnitPrizeError("winners_total_required");
    // Lealtad Comercial (DNU 274/2019 art. 14): premios sujetos al azar por compra requieren
    // participación sin obligación de compra y bases publicadas.
    if (!legalTermsUrl) throw new UnitPrizeError("legal_terms_required_for_golden");
    if (!freeEntryChannel) throw new UnitPrizeError("free_entry_channel_required_for_golden");
  }
  return {
    mode, prizeKind, prizeTitle,
    prizeDescription: text(body.prizeDescription, 400),
    pointsValue, winRateBps, winnersTotal, legalTermsUrl, freeEntryChannel,
    redeemUntil: isoDate(body.redeemUntil),
    endsAt: isoDate(body.endsAt),
  };
}

export function newDrawSecret() {
  const secret = randomBytes(32).toString("hex");
  return { secret, commitment: drawCommitment(secret) };
}

export function drawCommitment(secret: string) {
  return createHash("sha256").update(`nexid.unit-prize.v1:${secret}`).digest("hex");
}

/** Número en [0, 10000) fijo para esa unidad en esa campaña: nadie lo elige a mano ni cambia con reintentos. */
export function unitDrawScore(secret: string, uidHex: string) {
  const digest = createHmac("sha256", secret).update(`unit:${uidHex.trim().toUpperCase()}`).digest();
  return digest.readUInt32BE(0) % 10000;
}

export function unitWinsByDraw(secret: string, uidHex: string, winRateBps: number) {
  return unitDrawScore(secret, uidHex) < winRateBps;
}

// Sin letras ambiguas (0/O, 1/I/L): se lee y se dicta fácil en un mostrador.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newRedemptionCode() {
  let code = "";
  for (let i = 0; i < 10; i += 1) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `NX-${code.slice(0, 5)}-${code.slice(5)}`;
}

export function normalizeRedemptionCode(value: unknown) {
  const raw = String(value ?? "").toUpperCase().replace(/^NXP?:/, "").replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("NX") ? raw.slice(2) : raw;
  if (body.length !== 10 || [...body].some((c) => !CODE_ALPHABET.includes(c))) return null;
  return `NX-${body.slice(0, 5)}-${body.slice(5)}`;
}

export function isMissingRelationError(error: unknown) {
  return Boolean(error && typeof error === "object" && (error as { code?: string }).code === "42P01");
}

export type PublicPrize = {
  campaignId: string;
  kind: PrizeKind;
  title: string;
  description: string | null;
  pointsValue: number | null;
  mode: PrizeMode;
  legalTermsUrl: string | null;
  freeEntryChannel: string | null;
  redeemUntil: string | null;
};

export type PrizeClaimResult =
  | { status: "none" }
  | { status: "no_prize"; prize: PublicPrize }
  | { status: "won"; prize: PublicPrize; code: string; redeemed: boolean };

function publicPrize(row: Record<string, any>): PublicPrize {
  return {
    campaignId: String(row.id),
    kind: row.prize_kind,
    title: String(row.prize_title),
    description: row.prize_description ?? null,
    pointsValue: row.points_value ?? null,
    mode: row.mode,
    legalTermsUrl: row.legal_terms_url ?? null,
    freeEntryChannel: row.free_entry_channel ?? null,
    redeemUntil: row.redeem_until ? new Date(row.redeem_until).toISOString() : null,
  };
}

type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Array<Record<string, any>>>;

/**
 * Reclama (una sola vez por unidad y campaña) el resultado de la campaña activa del lote.
 * Repetir el tap devuelve el mismo resultado. El cupo de ganadores se descuenta de forma atómica.
 */
/**
 * La columna event_id es uuid, pero los taps (events.id) son numéricos: un id numérico ahí hacía fallar el INSERT
 * y el premio no aparecía. Solo se guarda cuando realmente es un uuid; la unidad y la fecha identifican el reclamo.
 */
export function claimEventUuid(eventId: unknown): string | null {
  const v = String(eventId ?? "").trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v) ? v : null;
}

export async function claimUnitPrize(sql: Sql, input: { tenantId: string; batchId: string; uidHex: string; eventId: string }): Promise<PrizeClaimResult> {
  const uid = input.uidHex.trim().toUpperCase();
  let campaigns: Array<Record<string, any>>;
  try {
    campaigns = await sql`
      SELECT * FROM unit_prize_campaigns
      WHERE batch_id = ${input.batchId} AND tenant_id = ${input.tenantId} AND status = 'active'
        AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())
      ORDER BY created_at DESC LIMIT 1`;
  } catch (error) {
    if (isMissingRelationError(error)) return { status: "none" };
    throw error;
  }
  const campaign = campaigns[0];
  if (!campaign) return { status: "none" };
  const prize = publicPrize(campaign);

  const existing = await sql`SELECT outcome, redemption_code, status FROM unit_prize_claims WHERE campaign_id = ${campaign.id} AND uid_hex = ${uid} LIMIT 1`;
  if (existing[0]) {
    return existing[0].outcome === "won"
      ? { status: "won", prize, code: String(existing[0].redemption_code), redeemed: existing[0].status === "redeemed" }
      : { status: "no_prize", prize };
  }

  let wins = campaign.mode === "batch_all";
  let reservedSlot = false;
  if (campaign.mode === "golden" && unitWinsByDraw(String(campaign.draw_secret), uid, Number(campaign.win_rate_bps))) {
    const slot = await sql`
      UPDATE unit_prize_campaigns SET winners_remaining = winners_remaining - 1, updated_at = now()
      WHERE id = ${campaign.id} AND winners_remaining > 0 RETURNING winners_remaining`;
    wins = slot.length === 1;
    reservedSlot = wins;
  }
  const code = wins ? newRedemptionCode() : null;
  const inserted = await sql`
    INSERT INTO unit_prize_claims (campaign_id, tenant_id, batch_id, uid_hex, event_id, outcome, redemption_code)
    VALUES (${campaign.id}, ${input.tenantId}, ${input.batchId}, ${uid}, ${claimEventUuid(input.eventId)}, ${wins ? "won" : "no_prize"}, ${code})
    ON CONFLICT (campaign_id, uid_hex) DO NOTHING
    RETURNING outcome, redemption_code`;
  if (inserted.length === 0) {
    // Otro tap simultáneo de la misma unidad ganó la carrera: devolvemos el cupo y leemos su resultado.
    if (reservedSlot) await sql`UPDATE unit_prize_campaigns SET winners_remaining = winners_remaining + 1 WHERE id = ${campaign.id}`;
    const row = (await sql`SELECT outcome, redemption_code, status FROM unit_prize_claims WHERE campaign_id = ${campaign.id} AND uid_hex = ${uid} LIMIT 1`)[0];
    if (!row) return { status: "none" };
    return row.outcome === "won" ? { status: "won", prize, code: String(row.redemption_code), redeemed: row.status === "redeemed" } : { status: "no_prize", prize };
  }
  return wins ? { status: "won", prize, code: String(code), redeemed: false } : { status: "no_prize", prize };
}

/** Canje en mostrador: un código vale una sola vez y solo dentro de la empresa del operador. */
export async function redeemUnitPrize(sql: Sql, input: { tenantSlug: string | null; code: string; actor: string }) {
  const code = normalizeRedemptionCode(input.code);
  if (!code) throw new UnitPrizeError("redemption_code_invalid");
  const rows = await sql`
    UPDATE unit_prize_claims c SET status = 'redeemed', redeemed_at = now(), redeemed_by = ${input.actor}
    FROM unit_prize_campaigns p, tenants t
    WHERE c.redemption_code = ${code} AND c.campaign_id = p.id AND t.id = c.tenant_id
      AND (${input.tenantSlug}::text IS NULL OR t.slug = ${input.tenantSlug})
      AND c.status = 'issued' AND (p.redeem_until IS NULL OR p.redeem_until > now())
    RETURNING c.redemption_code, c.redeemed_at, p.prize_title, p.prize_kind, p.points_value, t.slug AS tenant_slug`;
  if (rows[0]) return { ok: true as const, redeemed: rows[0] };
  const current = await sql`
    SELECT c.status, c.redeemed_at, p.redeem_until, t.slug AS tenant_slug FROM unit_prize_claims c
    JOIN unit_prize_campaigns p ON p.id = c.campaign_id JOIN tenants t ON t.id = c.tenant_id
    WHERE c.redemption_code = ${code} LIMIT 1`;
  const row = current[0];
  if (!row || (input.tenantSlug && row.tenant_slug !== input.tenantSlug)) throw new UnitPrizeError("redemption_code_not_found", 404);
  if (row.status === "redeemed") throw new UnitPrizeError("redemption_code_already_used", 409);
  if (row.status === "void") throw new UnitPrizeError("redemption_code_void", 409);
  throw new UnitPrizeError("redemption_code_expired", 409);
}
