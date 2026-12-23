import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { newJourneyAlert, journeyAlertEmail, maskEmail, sendJourneyMail, journeyMailReady } from "../src/lib/journey-alert.ts";
import { appendJourneyReadings, normalizeJourney } from "../src/lib/product-journey.ts";

const NOW = Date.parse("2026-12-23T22:00:00Z");
const at = (h) => new Date(NOW - h * 3_600_000).toISOString();
const base = (series = [{ t: at(5), v: 14 }, { t: at(4), v: 14.2 }]) => normalizeJourney({ stages: [{ key: "cava", title: "Cava", metrics: [{ key: "temp", label: "Temperatura", unit: "°C", target: { min: 12, max: 16 }, series }] }] });
const run = (before, points, extra = {}) => newJourneyAlert(before, appendJourneyReadings(before, { stage: "cava", metric: "temp", points, ...extra }).journey, "cava", "temp", NOW);

test("avisa al abrir un desvío y no repite mientras sigue abierto", () => {
  const a = run(base(), [{ t: at(2), v: 19 }, { t: at(1), v: 21.5 }]);
  assert.equal(a.excursion.peak, 21.5);
  assert.equal(a.excursion.side, "above");
  assert.equal(run(base(), [{ t: at(1), v: 15 }]), null);
  const open = base([{ t: at(5), v: 14 }, { t: at(3), v: 20 }]);
  assert.equal(run(open, [{ t: at(1), v: 22 }]), null);
  assert.equal(run(open, [{ t: at(2), v: 14 }, { t: at(1), v: 10 }]).excursion.side, "below");
});

test("no avisa por datos simulados, historia vieja, fechas futuras ni metas", () => {
  assert.equal(run(base(), [{ t: at(1), v: 30 }], { source: "simulated" }), null);
  assert.equal(run(base([{ t: at(900), v: 14 }, { t: at(899), v: 14 }]), [{ t: at(800), v: 30 }]), null);
  assert.equal(run(base(), [{ t: at(-48), v: 30 }]), null);
  const goal = base(); goal.stages[0].metrics[0].targetKind = "goal";
  assert.equal(run(goal, [{ t: at(1), v: 30 }]), null);
});

test("el correo escapa HTML, no permite inyectar encabezados y la prueba se identifica como tal", () => {
  const alert = run(base(), [{ t: at(1), v: 21.5 }]);
  alert.device = "<img src=x>";
  const m = journeyAlertEmail({ tenantName: "Bodega\r\nBcc: x@y.z", bid: "L-1", panelUrl: "https://app.nexid.lat/x?a=1&b=2", alert });
  assert.match(m.subject, /^Alerta nexID · Temperatura fuera de rango: 21,5°C/);
  assert.doesNotMatch(m.subject, /[\r\n]/);
  assert.doesNotMatch(m.html, /<img/);
  assert.match(m.text, /máximo de 16°C/);
  assert.match(journeyAlertEmail({ tenantName: "B", bid: "L", panelUrl: "https://x", alert: null }).subject, /^Prueba/);
  assert.equal(maskEmail("marcelo@nexid.lat"), "ma***@nexid.lat");
});

test("sin proveedor no envía; los avisos nacen apagados y van solo a administradores activos", async () => {
  const saved = { ...process.env };
  for (const k of ["SMTP_USER", "SMTP_PASSWORD", "RESEND_API_KEY", "OTP_PROVIDER_API_KEY"]) delete process.env[k];
  try { assert.equal(journeyMailReady(), false); assert.equal(await sendJourneyMail(["a@b.co"], { subject: "", text: "", html: "" }), 0); } finally { Object.assign(process.env, saved); }
  const src = await readFile(new URL("../src/lib/journey-alert-notify.ts", import.meta.url), "utf8");
  assert.match(src, /'tenant_admin'/); assert.match(src, /admin_status::text = 'active'/); assert.match(src, /->>'enabled'\) = 'true'/);
});
