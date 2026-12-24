import type { MonthlyReportData } from "./monthly-report-data";

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const line = (v: string) => v.replace(/[\r\n\u0000-\u001f]+/g, " ").trim();
const n = (v: number) => new Intl.NumberFormat("es-AR").format(v);
const s = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;

export function reportMonthName(month: string) {
  const text = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
/** Con base chica se dice la diferencia y no un porcentaje engañoso. */
function change(current: number, previous: number) {
  if (!previous) return current ? "sin lecturas el mes anterior" : "igual que el mes anterior";
  const diff = current - previous;
  if (!diff) return "igual que el mes anterior";
  if (previous < 20) return `${n(Math.abs(diff))} ${diff > 0 ? "más" : "menos"} que el mes anterior`;
  return `${diff > 0 ? "+" : "−"}${Math.round((Math.abs(diff) / previous) * 100)}% contra el mes anterior`;
}
const country = (code: string) => { if (!/^[A-Z]{2}$/.test(code)) return "Sin país registrado"; try { return new Intl.DisplayNames(["es"], { type: "region" }).of(code) || code; } catch { return code; } };

export const monthlyReportPanelUrl = (slug: string, month: string) => `https://app.nexid.lat/analytics/monthly?tenant=${encodeURIComponent(slug)}&month=${encodeURIComponent(month)}`;

/** Resumen del mes para leer en el correo. Solo afirma lo que está en los datos; el detalle y el PDF quedan en el panel. */
export function monthlyReportEmail(r: MonthlyReportData) {
  const c = r.current, tenant = line(r.tenant.name), month = reportMonthName(r.month), url = monthlyReportPanelUrl(r.tenant.slug, r.month);
  const title = `${tenant}: ${month}`;
  const intro = c.taps
    ? `Tus clientes hicieron ${s(c.taps, "lectura", "lecturas")} sobre ${s(c.units, "producto", "productos")} (${change(c.taps, r.previous.taps)}).`
    : "No hubo lecturas de clientes en este período.";
  const rows: Array<[string, string]> = [["Lecturas", n(c.taps)], ["Productos tocados", n(c.units)], ["Lecturas válidas", n(c.valid)]];
  if (c.duplicates) rows.push(["Lecturas repetidas para revisar", n(c.duplicates)]);
  if (c.tamper) rows.push(["Alertas de precinto", n(c.tamper)]);
  if (r.prizes.won || r.prizes.redeemed) rows.push(["Premios entregados / canjeados", `${n(r.prizes.won)} / ${n(r.prizes.redeemed)}`]);
  if (r.sensors.monitored) rows.push(["Desvíos de sensores", r.sensors.excursionCount ? n(r.sensors.excursionCount) : "Ninguno"]);
  const top = r.products.slice(0, 3).map((p) => `${line(p.name || p.bid)} (${n(p.taps)})`);
  if (top.length) rows.push(["Productos más leídos", top.join(", ")]);
  const places = r.countries.slice(0, 3).map((x) => `${country(x.code)} (${n(x.taps)})`);
  if (places.length) rows.push(["De dónde leyeron", places.join(", ")]);
  const note = r.complete ? "" : "El mes todavía no terminó: los números son parciales. ";
  const foot = `${note}Solo se cuentan lecturas reales de clientes. Recibís este correo porque lo pediste desde el panel de nexID.`;
  return {
    subject: line(`Informe nexID · ${month} · ${tenant}`).slice(0, 180),
    text: `${title}\n\n${intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nInforme completo (se puede guardar como PDF): ${url}\n\n${foot}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a"><p style="margin:0 0 16px;font-weight:800;color:#0e7490">nexID · Informe mensual</p><h1 style="margin:0 0 8px;font-size:21px">${esc(title)}</h1><p style="margin:0 0 16px;font-size:15px;line-height:1.5">${esc(intro)}</p><table style="width:100%;border-collapse:collapse;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:8px 0;border-top:1px solid #e2e8f0;color:#475569">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #e2e8f0;text-align:right;font-weight:700">${esc(v)}</td></tr>`).join("")}</table><p style="margin:20px 0"><a href="${esc(url)}" style="display:inline-block;background:#0e7490;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:700">Ver el informe completo</a></p><p style="font-size:12px;line-height:1.5;color:#64748b">${esc(foot)}</p></div>`,
  };
}
