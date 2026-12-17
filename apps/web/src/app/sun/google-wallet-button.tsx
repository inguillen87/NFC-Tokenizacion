"use client";
import { useEffect, useRef, useState } from "react";
import { useSunLocale } from "./sun-locale-provider";
import styles from "./google-wallet-button.module.css";

const copy = {
  "es-AR": { add: "Agregar a Google Wallet", busy: "Preparando tu pase…", note: "Guardás el pasaporte de esta botella en tu celular. Su QR lo abre de nuevo cuando quieras; no es un cupón.", fresh: "Volvé a tocar la etiqueta NFC para generar el pase.", error: "No pudimos generar el pase. Probá de nuevo." },
  en: { add: "Add to Google Wallet", busy: "Preparing your pass…", note: "Keep this bottle's passport on your phone. Its QR reopens it any time; it is not a coupon.", fresh: "Tap the NFC tag again to create the pass.", error: "We couldn't create the pass. Try again." },
  "pt-BR": { add: "Adicionar à Carteira do Google", busy: "Preparando seu passe…", note: "Guarde o passaporte desta garrafa no seu celular. O QR o reabre quando quiser; não é um cupom.", fresh: "Toque a etiqueta NFC de novo para gerar o passe.", error: "Não conseguimos gerar o passe. Tente de novo." },
} as const;

/** Solo aparece tras un tap NFC fresco y cuando nexID tiene Google Wallet configurado. */
export function GoogleWalletButton({ eventId, tenant, bid, freshToken, enabled }: { eventId: string; tenant: string; bid: string; freshToken: string; enabled: boolean }) {
  const { locale } = useSunLocale();
  const c = copy[locale] ?? copy["es-AR"];
  const [available, setAvailable] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "fresh" | "error">("idle");
  const busy = useRef(false);

  useEffect(() => {
    if (!enabled || !eventId || !freshToken) return;
    const controller = new AbortController();
    fetch(`/api/mobile/passport/${encodeURIComponent(eventId)}/wallet/google`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => setAvailable(body?.ok === true && body.available === true))
      .catch(() => undefined);
    return () => controller.abort();
  }, [enabled, eventId, freshToken]);

  if (!enabled || !available || !freshToken) return null;

  async function save() {
    if (busy.current) return;
    busy.current = true; setState("busy");
    try {
      const r = await fetch(`/api/mobile/passport/${encodeURIComponent(eventId)}/wallet/google`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ tenant, bid, freshToken, locale: locale === "en" ? "en" : locale === "pt-BR" ? "pt" : "es" }),
        signal: AbortSignal.timeout(15000),
      });
      const body = await r.json().catch(() => null);
      if (r.ok && body?.ok === true && typeof body.saveUrl === "string" && body.saveUrl.startsWith("https://pay.google.com/gp/v/save/")) {
        window.location.assign(body.saveUrl);
        return;
      }
      setState(body?.error === "fresh_tap_capability_required" ? "fresh" : "error");
    } catch {
      setState("error");
    } finally {
      busy.current = false;
    }
  }

  return (
    <div className={styles.wrap} data-testid="google-wallet-button">
      <button type="button" className={styles.button} onClick={() => void save()} disabled={state === "busy"} aria-busy={state === "busy"}>
        <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="3" fill="#fff" />
          <path d="M2 8h20v3H2z" fill="#4285F4" /><path d="M2 11h20v3H2z" fill="#34A853" /><path d="M2 14h20v3H2z" fill="#FBBC04" /><path d="M2 5h20v3H2z" fill="#EA4335" />
        </svg>
        {state === "busy" ? c.busy : c.add}
      </button>
      <p className={`${styles.note} ${state === "error" || state === "fresh" ? styles.error : ""}`} role="status" aria-live="polite">
        {state === "fresh" ? c.fresh : state === "error" ? c.error : c.note}
      </p>
    </div>
  );
}
