import { createDeferredDrain, type DeferredDrainOptions } from "./deferred-drain";
import { claimIotaEvidenceAnchors, processIotaEvidenceAnchor } from "./iota-evidence-reconciler";

const scheduleDrain = createDeferredDrain("iota_evidence_drain");

/** Comprueba en la red los sellos enviados y reintenta los que no llegaron a salir. Pocos por vez. */
export async function reconcilePendingIotaEvidence(limit = 3) {
  const claimed = await claimIotaEvidenceAnchors(limit) as Array<{ id: string; tenant_id: string }>;
  for (const anchor of claimed) await processIotaEvidenceAnchor(String(anchor.id), String(anchor.tenant_id));
  return claimed.length;
}

const WAITING = new Set(["pending", "submitted", "reconciling"]);

/** ¿Hay en esta lista algún sello de IOTA sin terminar al que ya le toca volver a comprobarse? */
export function hasDueIotaEvidence(rows: Array<Record<string, unknown>>, now = Date.now()) {
  return rows.some((row) => {
    if (row.provider !== "iota" || !WAITING.has(String(row.status || "").toLowerCase())) return false;
    const due = row.next_attempt_at ? Date.parse(String(row.next_attempt_at)) : Number.NaN;
    return Number.isNaN(due) || due <= now;
  });
}

/** Un sello enviado no puede quedar a mitad de camino porque falte un programador: se termina al usar el panel. */
export async function scheduleIotaEvidenceReconciliation(
  rows: Array<Record<string, unknown>>,
  options: DeferredDrainOptions & { drain?: () => Promise<unknown> } = {},
) {
  if (!hasDueIotaEvidence(rows, options.now)) return false;
  const { drain = () => reconcilePendingIotaEvidence(), ...rest } = options;
  return scheduleDrain(drain, rest);
}
