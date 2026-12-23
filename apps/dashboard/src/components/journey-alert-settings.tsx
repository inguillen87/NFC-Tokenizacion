"use client";
import { useEffect, useState } from "react";
import { Bell, BellOff, Mail } from "lucide-react";

type State = { enabled: boolean; mailReady: boolean; recipients: string[] };
const ERRORS: Record<string, string> = {
  mail_not_configured: "El envío de correos no está configurado en el servidor.", mail_rejected: "El proveedor de correo rechazó el envío.",
  test_too_soon: "Ya se envió una prueba. Esperá dos minutos.", journey_not_found: "Primero guardá la historia de este lote.",
};
const btn = "inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-bold text-slate-100 hover:bg-white/10 disabled:opacity-40";

/** Avisos por correo cuando un sensor real se sale de rango. Van solo a los administradores de la empresa. */
export function JourneyAlertSettings({ bid }: { bid: string }) {
  const url = `/api/admin/batches/${encodeURIComponent(bid)}/journey/alerts`;
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    fetch(url, { cache: "no-store", signal: abort.signal }).then(async (r) => {
      const b = await r.json().catch(() => null);
      if (r.ok && b?.ok) setState({ enabled: b.enabled === true, mailReady: b.mailReady === true, recipients: Array.isArray(b.recipients) ? b.recipients.map(String) : [] });
      else setMessage("No se pudo leer la configuración de avisos.");
    }).catch(() => { if (!abort.signal.aborted) setMessage("No se pudo leer la configuración de avisos."); });
    return () => abort.abort();
  }, [url]);

  async function post(body: { enabled: boolean } | { test: true }) {
    setBusy(true); setMessage("");
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
      const b = await r.json().catch(() => null);
      if (!r.ok || b?.ok !== true) setMessage(ERRORS[b?.reason] ?? "No se pudo completar. Probá de nuevo.");
      else if ("enabled" in body) { setState((s) => s && { ...s, enabled: b.enabled === true }); setMessage(b.enabled ? "Avisos activados." : "Avisos apagados."); }
      else setMessage(`Prueba enviada a ${b.sentTo}. Revisá también el correo no deseado.`);
    } catch { setMessage("No se pudo completar. Probá de nuevo."); } finally { setBusy(false); }
  }

  const canEnable = Boolean(state?.mailReady && state.recipients.length);
  return (
    <section className="rounded-3xl border border-white/10 bg-slate-900/60 p-5" data-testid="journey-alert-settings">
      <h2 className="flex items-center gap-2 text-base font-black text-white">{state?.enabled ? <Bell className="h-4 w-4 text-emerald-300" aria-hidden /> : <BellOff className="h-4 w-4 text-slate-400" aria-hidden />}Avisos por correo {state ? (state.enabled ? "activados" : "apagados") : ""}</h2>
      <p className="mt-1 text-sm text-slate-300">Cuando un sensor conectado se sale del rango objetivo, avisamos a los administradores de la empresa. Máximo un correo por métrica por hora. Los datos de demostración y las cargas viejas no avisan.</p>
      {state ? <p className="mt-2 text-xs text-slate-400">{!state.mailReady ? "El envío de correos no está configurado en el servidor." : state.recipients.length ? `Reciben: ${state.recipients.join(", ")}` : "La empresa no tiene administradores activos con correo."}</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={btn} disabled={busy || !state || (!state.enabled && !canEnable)} onClick={() => post({ enabled: !state?.enabled })}>{state?.enabled ? "Apagar avisos" : "Activar avisos"}</button>
        <button type="button" className={btn} disabled={busy || !state?.mailReady} onClick={() => post({ test: true })}><Mail className="h-4 w-4" aria-hidden />Enviarme una prueba</button>
        <span className="text-sm text-slate-300" role="status">{message}</span>
      </div>
    </section>
  );
}
