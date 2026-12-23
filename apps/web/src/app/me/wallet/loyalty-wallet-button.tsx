"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./loyalty-wallet-button.module.css";

const PATH = "/api/consumer/wallet/google/loyalty";
const MESSAGES = {
  idle: "Llevá tu saldo en el celular. Se actualiza solo cuando sumás o canjeás.",
  busy: "Un segundo, estamos armando tu tarjeta.",
  session: "Tu sesión venció. Volvé a ingresar para guardar la tarjeta.",
  club: "Esta marca no tiene un club activo en este momento.",
  error: "No pudimos crear la tarjeta. Tus puntos están a salvo; probá de nuevo en un rato.",
} as const;

/** Tarjeta de puntos de una marca en Google Wallet. No aparece si el servicio no está disponible. */
export function LoyaltyWalletButton({ tenant, brand }: { tenant: string; brand: string }) {
  const [available, setAvailable] = useState(false);
  const [state, setState] = useState<keyof typeof MESSAGES>("idle");
  const busy = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(PATH, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => setAvailable(body?.ok === true && body.available === true))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  if (!available) return null;

  async function save() {
    if (busy.current) return;
    busy.current = true; setState("busy");
    try {
      const r = await fetch(PATH, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tenant }), signal: AbortSignal.timeout(20000) });
      const body = await r.json().catch(() => null);
      if (r.ok && body?.ok === true && typeof body.saveUrl === "string" && body.saveUrl.startsWith("https://pay.google.com/gp/v/save/")) {
        window.location.assign(body.saveUrl);
        return;
      }
      setState(r.status === 401 ? "session" : body?.error === "club_not_available" ? "club" : "error");
    } catch {
      setState("error");
    } finally {
      busy.current = false;
    }
  }

  const failed = state === "session" || state === "club" || state === "error";
  return (
    <div className={styles.wrap} data-testid="loyalty-wallet-button">
      <button type="button" className={styles.button} onClick={() => void save()} disabled={state === "busy"} aria-busy={state === "busy"} aria-label={`Agregar la tarjeta de puntos de ${brand} a Google Wallet`}>
        <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="3" fill="#fff" />
          <path d="M2 8h20v3H2z" fill="#4285F4" /><path d="M2 11h20v3H2z" fill="#34A853" /><path d="M2 14h20v3H2z" fill="#FBBC04" /><path d="M2 5h20v3H2z" fill="#EA4335" />
        </svg>
        {state === "busy" ? "Preparando tu tarjeta…" : "Agregar a Google Wallet"}
      </button>
      <p className={`${styles.note} ${failed ? styles.error : ""}`} role="status" aria-live="polite">{MESSAGES[state]}</p>
    </div>
  );
}
