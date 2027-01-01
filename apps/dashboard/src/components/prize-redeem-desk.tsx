"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, XCircle, ScanLine } from "lucide-react";

type Outcome = { tone: "ok" | "error"; title: string; detail: string };
type Voucher = { code: string; title: string; who: string; expires: string };
const VOUCHER_ERRORS: Record<string, string> = {
  redemption_not_found: "No encontramos ese voucher en tu empresa.",
  redemption_expired: "El voucher venció. No entregues el beneficio.",
  redemption_not_claimed: "Este voucher ya fue usado o cancelado. No entregues el beneficio de nuevo.",
  redemption_already_processed: "Este voucher ya fue usado o cancelado. No entregues el beneficio de nuevo.",
  redemption_code_required: "Falta el código.",
};
/** Los vouchers de beneficios por puntos empiezan con NXR; los cupones de premio, con NX. */
export const isVoucherCode = (value: string) => /^NXR[-\s]?[A-Z0-9]/i.test(value.trim());
const when = (iso: unknown) => { const t = Date.parse(String(iso || "")); return Number.isFinite(t) ? new Date(t).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }) : "sin fecha"; };
const ERRORS: Record<string, string> = {
  redemption_code_invalid: "El código no tiene el formato de nexID (NX-XXXXX-XXXXX).",
  redemption_code_not_found: "No encontramos ese cupón en tu empresa.",
  redemption_code_already_used: "Este cupón ya fue canjeado. No entregues el premio de nuevo.",
  redemption_code_expired: "El cupón venció.",
  redemption_code_void: "El cupón fue anulado.",
};

type Detector = { detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>> };

/** Mostrador de canje: escanear el QR del cupón con la cámara o tipear el código. */
export function PrizeRedeemDesk() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [voucher, setVoucher] = useState<Voucher | null>(null);
  const [scanning, setScanning] = useState(false);
  const [canScan, setCanScan] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);

  useEffect(() => { setCanScan(typeof window !== "undefined" && "BarcodeDetector" in window && Boolean(navigator.mediaDevices?.getUserMedia)); }, []);
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  // Voucher de beneficio: primero se consulta (qué es y de quién) y recién después se confirma la entrega.
  async function voucherStep(value: string, action: "lookup" | "redeem") {
    busyRef.current = true; setBusy(true); setOutcome(null);
    if (action === "lookup") setVoucher(null);
    try {
      const r = await fetch("/api/admin/rewards/redemptions/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: value.trim(), action }), signal: AbortSignal.timeout(15000) });
      const body = await r.json().catch(() => null);
      const title = String(body?.redemption?.reward?.title || "el beneficio");
      if (r.ok && body?.ok && action === "redeem") {
        setVoucher(null); setCode("");
        setOutcome({ tone: "ok", title: "¡Canje confirmado!", detail: `Entregá: ${title}.` });
      } else if (r.ok && body?.ok && body.redemption?.status === "claimed") {
        setVoucher({ code: String(body.redemption.redemption_code || value.trim()), title, who: [body.redemption.consumer?.name, body.redemption.consumer?.phone_masked].filter(Boolean).join(" · "), expires: when(body.redemption.expires_at) });
      } else {
        setVoucher(null);
        const reason = r.ok && body?.ok ? "redemption_not_claimed" : String(body?.reason || "");
        setOutcome({ tone: "error", title: "No se puede canjear", detail: VOUCHER_ERRORS[reason] || (r.status === 403 ? "Tu usuario no tiene permiso para canjear." : "No se confirmó el canje. Revisá la conexión antes de repetir.") });
      }
    } catch {
      setOutcome({ tone: "error", title: "Sin confirmación", detail: "La conexión se cortó. Consultá el voucher de nuevo antes de entregar el beneficio." });
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function redeem(value: string) {
    if (busyRef.current || !value.trim()) return;
    if (isVoucherCode(value)) return voucherStep(value, "lookup");
    setVoucher(null);
    busyRef.current = true; setBusy(true); setOutcome(null);
    try {
      const r = await fetch("/api/admin/prizes/redeem", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: value }), signal: AbortSignal.timeout(15000) });
      const body = await r.json().catch(() => null);
      if (r.ok && body?.ok) {
        setOutcome({ tone: "ok", title: "¡Canje confirmado!", detail: `Entregá: ${body.prize?.title || "el premio"}.` });
        setCode("");
      } else {
        setOutcome({ tone: "error", title: "No se puede canjear", detail: ERRORS[body?.error] || (r.status === 403 ? "Tu usuario no tiene permiso para canjear premios." : "No se confirmó el canje. Revisá la conexión antes de repetir.") });
      }
    } catch {
      setOutcome({ tone: "error", title: "Sin confirmación", detail: "La conexión se cortó. Consultá el cupón de nuevo antes de entregar el premio." });
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function startScan() {
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      stream.current = media; setScanning(true);
      if (video.current) { video.current.srcObject = media; await video.current.play(); }
      const Ctor = (window as unknown as { BarcodeDetector: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
      const detector = new Ctor({ formats: ["qr_code"] });
      const tick = async () => {
        if (!stream.current || !video.current) return;
        const found = await detector.detect(video.current).catch(() => []);
        const value = found[0]?.rawValue;
        if (value) { stopScan(); setCode(value); void redeem(value); return; }
        requestAnimationFrame(() => void tick());
      };
      void tick();
    } catch {
      setOutcome({ tone: "error", title: "Cámara no disponible", detail: "Permití el acceso a la cámara o tipeá el código." });
      stopScan();
    }
  }
  function stopScan() { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setScanning(false); }

  return (
    <section className="mx-auto mt-6 max-w-xl space-y-5" data-testid="prize-redeem-desk">
      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-amber-950/50 to-slate-900/70 p-5">
        <p className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-amber-200"><ScanLine className="h-4 w-4" aria-hidden="true" /> Canje en mostrador</p>
        <h1 className="mt-2 text-2xl font-black text-white">Escaneá o tipeá el código del cliente</h1>
        <p className="mt-2 text-sm text-slate-300">Sirve para cupones de premio (NX-…) y vouchers de beneficios por puntos (NXR-…). Cada código se canjea una sola vez: si aparece "ya usado", no entregues nada.</p>
      </header>
      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-5">
        {canScan ? (
          scanning ? (
            <div className="space-y-3">
              <video ref={video} className="aspect-square w-full rounded-2xl bg-black object-cover" muted playsInline />
              <button type="button" onClick={stopScan} className="w-full rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white">Cancelar</button>
            </div>
          ) : (
            <button type="button" onClick={() => void startScan()} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-4 text-base font-black text-slate-950 transition hover:bg-amber-300 disabled:opacity-50 motion-safe:active:scale-[.98]"><Camera className="h-5 w-5" aria-hidden="true" />Escanear QR con la cámara</button>
          )
        ) : null}
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); void redeem(code); }}>
          <label className="sr-only" htmlFor="prize-code">Código del cupón o voucher</label>
          <input id="prize-code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setVoucher(null); }} placeholder="NX-XXXXX-XXXXX o NXR-XXXXXXXX" autoComplete="off" spellCheck={false}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 font-mono text-base tracking-wider text-white outline-none focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20" />
          <button type="submit" disabled={busy || !code.trim()} className="rounded-xl bg-white px-4 py-2.5 text-sm font-black text-slate-950 disabled:opacity-50">{busy ? "…" : isVoucherCode(code) ? "Consultar" : "Canjear"}</button>
        </form>
        {voucher ? (
          <div className="mt-4 rounded-2xl bg-cyan-400/10 p-4 text-cyan-50 ring-1 ring-cyan-300/30" data-testid="voucher-preview">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-cyan-200">Voucher válido, todavía sin usar</p>
            <p className="mt-1 text-lg font-black text-white">{voucher.title}</p>
            <p className="mt-1 text-sm">{voucher.who || "Cliente nexID"} · vence {voucher.expires}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => void voucherStep(voucher.code, "redeem")} className="min-h-11 flex-1 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-black text-slate-950 disabled:opacity-50">{busy ? "Confirmando…" : "Confirmar entrega"}</button>
              <button type="button" disabled={busy} onClick={() => setVoucher(null)} className="min-h-11 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white">Todavía no</button>
            </div>
          </div>
        ) : null}
        {outcome ? (
          <div role="status" aria-live="assertive" className={`mt-4 flex items-start gap-3 rounded-2xl p-4 ${outcome.tone === "ok" ? "bg-emerald-400/15 text-emerald-100 ring-1 ring-emerald-300/30" : "bg-rose-500/15 text-rose-100 ring-1 ring-rose-300/30"}`}>
            {outcome.tone === "ok" ? <CheckCircle2 className="h-6 w-6 flex-none" aria-hidden="true" /> : <XCircle className="h-6 w-6 flex-none" aria-hidden="true" />}
            <div><p className="font-black">{outcome.title}</p><p className="text-sm">{outcome.detail}</p></div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
