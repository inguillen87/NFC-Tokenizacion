import { askableNeeds, type BenefitNeed } from "@product/core";
import { rewardProgress } from "./consumer-reward-progress";
import { rewardReservationQuote } from "./consumer-reward-reservation";
import type { ConsumerReward } from "./consumer-rewards-model";

/** Lo que falta lo tiene que comprobar alguien de la marca: en vez de un cartel sin salida, se lo puede pedir. */
export function benefitNeeds(item: ConsumerReward): BenefitNeed[] | null {
  if (item.hasClaim || item.reservationNeedsRefresh || item.state !== "reported" || rewardReservationQuote(item) || typeof item.cost !== "number") return null;
  return askableNeeds(item.claimUnavailableReasons);
}

export type RewardReach = { ready: number; next: { title: string; missing: number } | null };
/**
 * Para qué alcanzan los puntos de una marca y cuánto falta para lo siguiente. Sólo con saldo y costo informados, y sólo de
 * programas cuyo saldo es el mismo que se muestra para la marca: con saldos distintos la frase confundiría.
 */
export function rewardReach(items: readonly ConsumerReward[], tenant: string, balance: number | null): RewardReach {
  const own = items.filter((item) => item.tenant === tenant && balance !== null && item.programBalance === balance && (item.state === "reported" || item.state === "locked"))
    .flatMap((item) => { const progress = rewardProgress(item); return progress ? [{ item, missing: progress.missing }] : []; });
  const next = own.filter(({ missing }) => missing > 0).sort((a, b) => a.missing - b.missing)[0];
  return { ready: own.filter(({ item, missing }) => missing === 0 && item.state === "reported").length, next: next ? { title: next.item.title, missing: next.missing } : null };
}

export type BenefitAskResult = { ok: true } | { ok: false; message: string };
/** Un solo envío. Si la respuesta se pierde no se repite: se invita a mirar Mis pedidos. */
export async function askForBenefit(item: Pick<ConsumerReward, "id">, note: string): Promise<BenefitAskResult> {
  let response: Response;
  try {
    response = await fetch(`/api/consumer/rewards/${encodeURIComponent(item.id)}/ask`, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(note.trim() ? { note: note.trim() } : {}), signal: AbortSignal.timeout(15_000) });
  } catch { return { ok: false, message: "No pudimos confirmar si salió. Miralo en Mis pedidos antes de pedirlo otra vez." }; }
  if (response.ok) return { ok: true };
  if (response.status === 401) return { ok: false, message: "Tu sesión venció. Volvé a entrar para pedirlo." };
  if (response.status === 409) return { ok: false, message: "Este beneficio cambió mientras lo mirabas. Actualizá la pantalla." };
  if (response.status === 429) return { ok: false, message: "Hiciste varios pedidos seguidos. Esperá un momento y probá otra vez." };
  return { ok: false, message: "No se pudo enviar. No se descontó ningún punto." };
}
