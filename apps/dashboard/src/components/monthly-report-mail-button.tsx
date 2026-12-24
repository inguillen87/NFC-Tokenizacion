"use client";
import { useState } from "react";

const ERRORS: Record<string, string> = {
  mail_not_configured: "El envío de correos no está configurado en el servidor.", mail_rejected: "El proveedor de correo rechazó el envío.",
  sent_too_soon: "Ya te lo enviamos recién. Esperá un minuto.", actor_email_missing: "Tu usuario no tiene un correo cargado.",
};

/** Envía el resumen del informe al correo de quien está mirando el panel. */
export function MonthlyReportMailButton({ tenant, month }: { tenant: string; month: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function send() {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/admin/reports/monthly", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tenant, month }), signal: AbortSignal.timeout(45000) });
      const b = await r.json().catch(() => null);
      setMessage(r.ok && b?.ok === true ? `Enviado a ${b.sentTo}. Revisá también el correo no deseado.` : ERRORS[b?.reason] ?? "No se pudo enviar. Probá de nuevo.");
    } catch { setMessage("No se pudo enviar. Probá de nuevo."); } finally { setBusy(false); }
  }
  return (
    <>
      <button type="button" disabled={busy} aria-busy={busy} onClick={() => void send()} data-testid="monthly-report-mail">{busy ? "Enviando…" : "Enviármelo por correo"}</button>
      {message ? <span role="status">{message}</span> : null}
    </>
  );
}
