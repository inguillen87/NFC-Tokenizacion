"use client";
import { useEffect, useRef, useState } from "react";
import { useSunLocale } from "./sun-locale-provider";
import styles from "./prize-card.module.css";

type Prize = { title: string; description: string | null; kind: string; mode: "batch_all" | "golden"; legalTermsUrl: string | null; freeEntryChannel: string | null; redeemUntil: string | null };
type Result = { status: "none" } | { status: "no_prize"; prize: Prize } | { status: "won"; prize: Prize; code: string; redeemed: boolean };

const copy = {
  "es-AR": { won: "¡Esta botella tiene premio!", show: "Mostrá este código o el QR en la bodega o el evento.", wallet: "Guardar cupón en Google Wallet", used: "Este premio ya fue canjeado.", none: "Esta botella no trae premio esta vez.", terms: "Bases y condiciones", free: "Participación sin obligación de compra", until: "Válido hasta" },
  en: { won: "This bottle has a prize!", show: "Show this code or QR at the winery or event.", wallet: "Save coupon to Google Wallet", used: "This prize was already redeemed.", none: "No prize in this bottle this time.", terms: "Terms and conditions", free: "No purchase necessary", until: "Valid until" },
  "pt-BR": { won: "Esta garrafa tem prêmio!", show: "Mostre este código ou o QR na vinícola ou no evento.", wallet: "Salvar cupom na Carteira do Google", used: "Este prêmio já foi resgatado.", none: "Esta garrafa não traz prêmio desta vez.", terms: "Regulamento", free: "Participação sem obrigação de compra", until: "Válido até" },
} as const;

/** Tras un tap auténtico: muestra si esta unidad trae premio. Nada aparece si el lote no tiene campaña. */
export function PrizeCard({ eventId, tenant, bid, freshToken, enabled }: { eventId: string; tenant: string; bid: string; freshToken: string; enabled: boolean }) {
  const { locale } = useSunLocale();
  const c = copy[locale] ?? copy["es-AR"];
  const [data, setData] = useState<{ result: Result; walletSaveUrl: string | null; qrSvg: string | null } | null>(null);
  const asked = useRef(false);

  useEffect(() => {
    if (!enabled || !eventId || !freshToken || asked.current) return;
    asked.current = true;
    fetch(`/api/mobile/passport/${encodeURIComponent(eventId)}/prize`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ tenant, bid, freshToken, locale: locale === "en" ? "en" : locale === "pt-BR" ? "pt" : "es" }),
      signal: AbortSignal.timeout(15000),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => { if (body?.ok === true && body.result?.status) setData({ result: body.result, walletSaveUrl: typeof body.walletSaveUrl === "string" && body.walletSaveUrl.startsWith("https://pay.google.com/gp/v/save/") ? body.walletSaveUrl : null, qrSvg: typeof body.qrSvg === "string" && body.qrSvg.trim().startsWith("<svg") ? body.qrSvg : null }); })
      .catch(() => undefined);
  }, [enabled, eventId, freshToken, tenant, bid, locale]);

  if (!data || data.result.status === "none") return null;
  const r = data.result;
  const legal = r.prize.mode === "golden" ? (
    <>
      {r.prize.legalTermsUrl ? <a href={r.prize.legalTermsUrl} target="_blank" rel="noreferrer">{c.terms}</a> : null}
      {r.prize.freeEntryChannel ? <span> · {c.free}: {r.prize.freeEntryChannel}</span> : null}
    </>
  ) : null;

  if (r.status === "no_prize") return <p className={styles.quiet} data-testid="prize-card-none">{c.none} {legal}</p>;

  const until = r.prize.redeemUntil ? new Date(r.prize.redeemUntil).toLocaleDateString(locale) : null;
  return (
    <section className={styles.card} data-testid="prize-card-won" aria-live="polite">
      <span className={styles.shine} aria-hidden="true" />
      <div className={styles.inner}>
        <p className={styles.eyebrow}>🎁 {c.won}</p>
        <h2 className={styles.title}>{r.prize.title}</h2>
        {r.prize.description ? <p className={styles.desc}>{r.prize.description}</p> : null}
        {r.redeemed ? <p className={styles.used}>{c.used}</p> : (
          <>
            <div className={styles.codeRow}>
              {data.qrSvg ? <img className={styles.qr} alt={r.code} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.qrSvg)}`} /> : null}
              <div>
                <p className={styles.code}>{r.code}</p>
                <p className={styles.hint}>{c.show}{until ? ` ${c.until} ${until}.` : ""}</p>
              </div>
            </div>
            {data.walletSaveUrl ? <a className={styles.wallet} href={data.walletSaveUrl} data-testid="prize-wallet-link">{c.wallet}</a> : null}
          </>
        )}
        {legal ? <p className={styles.hint}>{legal}</p> : null}
      </div>
    </section>
  );
}
