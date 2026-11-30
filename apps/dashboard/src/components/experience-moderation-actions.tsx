"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Decision = { label: string; moderationStatus: "approved" | "rejected" | "private"; visibility: "public" | "tenant" | "private"; tone: string };

const DECISIONS: readonly Decision[] = [
  { label: "Aprobar y publicar", moderationStatus: "approved", visibility: "public", tone: "border-emerald-300/40 bg-emerald-400/10 text-emerald-100 hover:bg-emerald-400/20" },
  { label: "Rechazar", moderationStatus: "rejected", visibility: "private", tone: "border-rose-300/40 bg-rose-400/10 text-rose-100 hover:bg-rose-400/20" },
  { label: "Guardar como privada", moderationStatus: "private", visibility: "private", tone: "border-white/15 bg-white/5 text-slate-200 hover:bg-white/10" },
];

const STATUS_LABEL: Record<Decision["moderationStatus"], string> = { approved: "aprobada y publicada", rejected: "rechazada", private: "guardada como privada" };

const ERROR_LABEL: Record<string, string> = {
  experience_not_found: "La reseña ya no existe.",
  public_requires_approved_status: "Solo se publica una reseña aprobada.",
  invalid_moderation_status: "Estado de moderación inválido.",
};

/** Decisión de moderación sobre una reseña real: llama al endpoint existente y recarga los datos del servidor. */
export function ExperienceModerationActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [current, setCurrent] = useState(status);

  async function decide(decision: Decision) {
    setBusy(decision.moderationStatus);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/consumer-experiences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, moderationStatus: decision.moderationStatus, visibility: decision.visibility }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !data?.ok) {
        setMessage(response.status === 403 ? "Tu usuario no tiene permiso para moderar reseñas." : ERROR_LABEL[String(data?.error)] ?? "No se pudo guardar la decisión.");
        return;
      }
      setCurrent(decision.moderationStatus);
      setMessage(`Decisión guardada: ${STATUS_LABEL[decision.moderationStatus]}.`);
      router.refresh();
    } catch {
      setMessage("No se pudo conectar. Probá de nuevo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-3 border-t border-white/10 pt-3" data-testid="experience-moderation-actions">
      <div className="flex flex-wrap gap-2">
        {DECISIONS.filter((decision) => decision.moderationStatus !== current).map((decision) => (
          <button
            key={decision.moderationStatus}
            type="button"
            disabled={busy !== null}
            onClick={() => void decide(decision)}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition disabled:opacity-50 ${decision.tone}`}
          >
            {busy === decision.moderationStatus ? "Guardando…" : decision.label}
          </button>
        ))}
      </div>
      {message ? <p className="mt-2 text-[11px] text-slate-400" role="status">{message}</p> : null}
    </div>
  );
}
