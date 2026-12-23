import nodemailer from "nodemailer";
import { metricExcursions, type JourneyExcursion, type ProductJourney } from "./product-journey";

// Aviso por correo cuando un sensor real se sale del rango objetivo de una etapa.
const FRESH_MS = 24 * 3_600_000;
const FUTURE_MS = 3_600_000;
const SEND_TIMEOUT_MS = 10_000;

export type JourneyAlert = { stage: string; metric: string; unit: string; device: string | null; target: { min: number; max: number }; excursion: JourneyExcursion };

/**
 * ¿Las lecturas nuevas abrieron un desvío? Solo cuenta un sensor real, con lecturas posteriores a la última guardada
 * y de las últimas 24 h: cargar historia vieja o seguir en un desvío ya avisado no genera correos.
 */
export function newJourneyAlert(before: unknown, after: ProductJourney, stageKey: string, metricKey: string, now = Date.now()): JourneyAlert | null {
  const stage = after.stages.find((s) => s.key === stageKey), metric = stage?.metrics.find((m) => m.key === metricKey);
  if (!stage || !metric?.target || metric.targetKind === "goal" || stage.source !== "reported") return null;
  const old = (before as ProductJourney | null)?.stages?.find((s) => s.key === stageKey)?.metrics?.find((m) => m.key === metricKey)?.series ?? [];
  const last = old.length ? old[old.length - 1] : null;
  const since = last ? Date.parse(last.t) : -Infinity;
  const fresh = metric.series.filter((p) => Date.parse(p.t) > since);
  const found = metricExcursions({ ...metric, series: last ? [last, ...fresh] : fresh })
    .filter((e) => (!last || e.start !== last.t) && Date.parse(e.end) >= now - FRESH_MS && Date.parse(e.end) <= now + FUTURE_MS);
  const excursion = found[found.length - 1];
  return excursion ? { stage: stage.title, metric: metric.label, unit: metric.unit, device: stage.device, target: metric.target, excursion } : null;
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const line = (v: string) => v.replace(/[\r\n\u0000-\u001f]+/g, " ").trim();
const nf = (v: number) => new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(v);

export function journeyAlertEmail(input: { tenantName: string; bid: string; panelUrl: string; alert: JourneyAlert | null }) {
  const { alert: a } = input, tenant = line(input.tenantName), bid = line(input.bid);
  const rows: Array<[string, string]> = [["Empresa", tenant], ["Lote", bid]];
  let title = "Prueba de alertas de sensores", intro = "Este es un correo de prueba. Si lo recibiste, las alertas de este lote pueden llegar a esta dirección.";
  if (a) {
    const value = `${nf(a.excursion.peak)}${a.unit}`;
    title = `${line(a.metric)} fuera de rango: ${value}`;
    intro = `La lectura quedó ${a.excursion.side === "above" ? `por encima del máximo de ${nf(a.target.max)}${a.unit}` : `por debajo del mínimo de ${nf(a.target.min)}${a.unit}`}.`;
    rows.push(["Etapa", line(a.stage)], ["Rango objetivo", `${nf(a.target.min)}–${nf(a.target.max)}${a.unit}`], ["Desde", new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(a.excursion.start)) + " (hora de Argentina)"]);
    if (a.device) rows.push(["Dispositivo", line(a.device)]);
  }
  const foot = "Se envía como máximo un aviso por métrica por hora. Podés apagarlo en la pestaña Historia del producto. Es un aviso de apoyo: no reemplaza una alarma de seguridad.";
  return {
    subject: line(`${a ? "Alerta" : "Prueba"} nexID · ${a ? `${title} · ` : ""}${tenant} · ${bid}`).slice(0, 180),
    text: `${title}\n\n${intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nVer en el panel: ${input.panelUrl}\n\n${foot}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a"><p style="margin:0 0 16px;font-weight:800;color:#0e7490">nexID</p><h1 style="margin:0 0 8px;font-size:21px">${esc(title)}</h1><p style="margin:0 0 16px;font-size:15px;line-height:1.5">${esc(intro)}</p><table style="width:100%;border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:8px 0;border-top:1px solid #e2e8f0;color:#475569">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #e2e8f0;text-align:right;font-weight:700">${esc(v)}</td></tr>`).join("")}</table><p style="margin:20px 0"><a href="${esc(input.panelUrl)}" style="display:inline-block;background:#0e7490;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:700">Ver en el panel</a></p><p style="font-size:12px;line-height:1.5;color:#64748b">${esc(foot)}</p></div>`,
  };
}

const env = (name: string) => String(process.env[name] || "").trim().replace(/^(['"])(.*)\1$/, "$2").trim();
function mailTransport(): "smtp" | "resend" | null {
  if (env("SMTP_USER") && env("SMTP_PASSWORD")) return "smtp";
  return (env("RESEND_API_KEY") || env("OTP_PROVIDER_API_KEY")) && (env("CONSUMER_AUTH_FROM_EMAIL") || env("OTP_FROM_EMAIL")) ? "resend" : null;
}
export const journeyMailReady = () => mailTransport() !== null;

/** Un correo por destinatario, para que nadie vea las direcciones de los demás. Devuelve cuántos aceptó el proveedor. */
export async function sendJourneyMail(recipients: string[], mail: { subject: string; text: string; html: string }): Promise<number> {
  const kind = mailTransport();
  if (!kind || !recipients.length) return 0;
  let accepted = 0;
  if (kind === "resend") {
    const from = env("CONSUMER_AUTH_FROM_EMAIL") || env("OTP_FROM_EMAIL");
    for (const to of recipients) {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${env("RESEND_API_KEY") || env("OTP_PROVIDER_API_KEY")}`, "content-type": "application/json" }, body: JSON.stringify({ from, to: [to], ...mail }), signal: AbortSignal.timeout(SEND_TIMEOUT_MS) }).catch(() => null);
      if (r?.ok) accepted += 1;
    }
    return accepted;
  }
  const port = Number(env("SMTP_PORT") || "465");
  const transporter = nodemailer.createTransport({
    host: env("SMTP_HOST") || "mail.privateemail.com", port, secure: env("SMTP_SECURE") !== "false" && (port === 465 || env("SMTP_SECURE") === "true"),
    dnsTimeout: SEND_TIMEOUT_MS, connectionTimeout: SEND_TIMEOUT_MS, greetingTimeout: SEND_TIMEOUT_MS, socketTimeout: SEND_TIMEOUT_MS,
    auth: { user: env("SMTP_USER"), pass: env("SMTP_PASSWORD") },
  });
  try {
    for (const to of recipients) {
      const info = await transporter.sendMail({ from: env("SMTP_FROM_EMAIL") || env("CONSUMER_AUTH_FROM_EMAIL") || env("SMTP_USER"), to, ...mail }).catch(() => null);
      if (info && Array.isArray(info.accepted) && info.accepted.length) accepted += 1;
    }
  } finally { transporter.close(); }
  return accepted;
}

export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  return domain ? `${user.slice(0, 2)}***@${domain}` : "***";
}
