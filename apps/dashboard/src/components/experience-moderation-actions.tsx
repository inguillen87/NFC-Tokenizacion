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
export function ExperienceModerationActions({ id, status, brandResponse = "" }: { id: string; status: string; brandResponse?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [current, setCurrent] = useState(status);
  const [reply, setReply] = useState(brandResponse);
  const [savedReply, setSavedReply] = useState(brandResponse);
  const [replyOpen, setReplyOpen] = useState(false);

  async function decide(decision: Decision) {
    setBusy(decision.moderationStatus);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/consumer-experiences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, moderationStatus: decision.moderationStatus, visibility: decision.visibility, brandResponse: savedReply }),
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

  async function saveReply() {
    const moderationStatus = current === "approved" || current === "rejected" || current === "private" ? current : "approved";
    const visibility = moderationStatus === "approved" ? "public" : "private";
    setBusy("reply");
    setMessage(null);
    try {
      const response = await fetch("/api/admin/consumer-experiences", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, moderationStatus, visibility, brandResponse: reply.trim() }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !data?.ok) {
        setMessage(response.status === 403 ? "Tu usuario no tiene permiso para responder reseñas." : ERROR_LABEL[String(data?.error)] ?? "No se pudo guardar la respuesta.");
        return;
      }
      setCurrent(moderationStatus);
      setSavedReply(reply.trim());
      setReplyOpen(false);
      setMessage(reply.trim() ? (moderationStatus === "approved" ? "Respuesta publicada junto a la reseña." : "Respuesta guardada.") : "Respuesta eliminada.");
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
        <button type="button" disabled={busy !== null} onClick={() => setReplyOpen((open) => !open)} className="rounded-lg border border-cyan-300/40 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-bold text-cyan-100 transition hover:bg-cyan-400/20 disabled:opacity-50">
          {savedReply ? "Editar respuesta" : "Responder como marca"}
        </button>
      </div>
      {savedReply && !replyOpen ? <p className="mt-2 border-l-2 border-cyan-300/50 pl-2 text-[11px] leading-5 text-slate-300"><b className="text-white">Respuesta de la marca:</b> {savedReply}</p> : null}
      {replyOpen ? (
        <div className="mt-2 grid gap-2">
          <label className="grid gap-1 text-[11px] font-bold text-slate-300">
            Respuesta pública de la marca
            <textarea value={reply} onChange={(event) => setReply(event.target.value.slice(0, 1200))} rows={3} maxLength={1200} placeholder="Ej.: ¡Gracias por elegirnos! Te esperamos en la bodega." className="rounded-lg border border-white/15 bg-slate-950/70 px-2.5 py-2 text-xs font-normal text-white placeholder:text-slate-500 focus:border-cyan-300 focus:outline-none" />
          </label>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-500">{reply.length}/1200 · {current === "approved" ? "se muestra en el pasaporte" : "al guardar, la reseña queda aprobada y pública"}</span>
            <button type="button" disabled={busy !== null} onClick={() => void saveReply()} className="rounded-lg border border-emerald-300/40 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-100 hover:bg-emerald-400/20 disabled:opacity-50">{busy === "reply" ? "Guardando…" : "Guardar respuesta"}</button>
          </div>
        </div>
      ) : null}
      {message ? <p className="mt-2 text-[11px] text-slate-400" role="status">{message}</p> : null}
    </div>
  );
}
