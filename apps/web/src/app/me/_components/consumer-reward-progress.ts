import { rewardReservationQuote } from "./consumer-reward-reservation";
import type { ConsumerReward } from "./consumer-rewards-model";

/** Vouchers que ya no se pueden usar. Se conservan, plegados, al final. */
export function isSpentReward(item: ConsumerReward): boolean {
  return item.hasClaim && (item.state === "redeemed" || item.state === "cancelled" || item.state === "expired");
}

/** Primero lo que se puede usar hoy; lo canjeado o vencido queda al final, sin ocultarse. */
export function usefulnessRank(item: ConsumerReward): number {
  if (item.state === "claimed") return 0;
  if (item.state === "redeemed" || item.state === "cancelled" || item.state === "expired") return 5;
  if (rewardReservationQuote(item)) return 1;
  return item.state === "out_of_stock" || item.state === "inactive" || item.state === "upcoming" ? 4 : item.state === "locked" ? 3 : 2;
}

/** Avance hacia el costo publicado, sólo con saldo y costo informados. Reunir los puntos no implica poder reservar. */
export function rewardProgress(item: ConsumerReward): { percent: number; missing: number } | null {
  if (item.hasClaim || typeof item.cost !== "number" || item.cost <= 0 || typeof item.programBalance !== "number") return null;
  if (item.state === "expired" || item.state === "inactive") return null;
  return { percent: Math.max(0, Math.min(100, Math.floor((item.programBalance / item.cost) * 100))), missing: Math.max(0, item.cost - item.programBalance) };
}
