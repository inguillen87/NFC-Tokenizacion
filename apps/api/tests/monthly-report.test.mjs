import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fillDays, monthWindow, monthlySensors } from "../src/lib/monthly-report.ts";

const now = new Date("2027-01-01T01:30:00Z"); // en Argentina todavía es 31/12
test("mes calendario argentino, con mes anterior y sin meses futuros", () => {
  const w = monthWindow(null, now);
  assert.deepEqual([w.month, w.from, w.to, w.previousFrom, w.days, w.complete], ["2026-12", "2026-12-01T03:00:00.000Z", "2027-01-01T03:00:00.000Z", "2026-11-01T03:00:00.000Z", 31, false]);
  assert.equal(monthWindow("2026-01", now).previousFrom, "2025-12-01T03:00:00.000Z");
  assert.equal(monthWindow("2024-02", now).days, 29);
  for (const bad of ["2027-01", "2026-13", "x", "2026-1"]) assert.equal(monthWindow(bad, now), null);
  const d = fillDays(w, [{ d: "2026-12-17", taps: 3 }]);
  assert.equal(d.length, 31); assert.equal(d[16].taps, 3); assert.equal(d[0].taps, 0);
});
test("sensores: solo cuenta lo reportado por dispositivos dentro del mes", () => {
  const w = monthWindow("2026-12", now);
  const metric = { key: "t", label: "Temp", unit: "°C", target: { min: 5, max: 20 }, targetKind: "band", series: [{ t: "2026-11-30T12:00:00Z", v: 30 }, { t: "2026-12-02T12:00:00Z", v: 10 }, { t: "2026-12-03T12:00:00Z", v: 25 }] };
  const r = monthlySensors([{ bid: "L1", journey: { stages: [{ title: "Cava", source: "reported", metrics: [metric] }, { title: "Demo", source: "simulated", metrics: [metric] }] } }, { bid: "L2", journey: null }], w);
  assert.deepEqual([r.readings, r.monitored, r.excursionCount, r.excursions[0].peak], [2, 1, 1, 25]);
});
test("el informe filtra por empresa y datos reales, y no expone identificadores", async () => {
  const data = await readFile(new URL("../src/lib/monthly-report-data.ts", import.meta.url), "utf8");
  assert.equal((data.match(/tenant_id = \$\{tenant\.id\}::uuid/g) || []).length, 7);
  assert.equal((data.match(/source::text = 'real'/g) || []).length, 4);
  assert.doesNotMatch(data, /redemption_code|lat\b|lng\b|email|uid_hex(?!\)\)::int AS units)/);
  const route = await readFile(new URL("../src/app/admin/reports/monthly/route.ts", import.meta.url), "utf8");
  assert.equal((route.match(/checkAdminWithPermission\(req, "analytics:read"\)/g) || []).length, 2);
  assert.match(route, /const \{ id: _id, \.\.\.tenant \} = report\.tenant/, "el id interno de la empresa no sale en la respuesta");
});

test("el correo del informe va solo a quien lo pide y a su propia empresa", async () => {
  const route = await readFile(new URL("../src/app/admin/reports/monthly/route.ts", import.meta.url), "utf8");
  const post = route.slice(route.indexOf("export async function POST"));
  assert.match(post, /sendJourneyMail\(\[actor\.email\], monthlyReportEmail\(report\)\)/);
  assert.doesNotMatch(post, /body\?\.(to|email|recipients)/, "no se aceptan direcciones libres");
  assert.match(route, /getAdminTenantAccess\(req, [^)]+\)\.effectiveTenantSlug/);
  assert.ok(post.indexOf("checkAdminWithPermission") < post.indexOf("req.json"));
});

const report = { ok: true, schemaVersion: "nexid.monthly-report.v1", generatedAt: "2026-12-01T03:00:00.000Z", month: "2026-11", complete: true, tenant: { id: "t1", slug: "demobodega", name: "Bodega <Balmec>\r\nBcc: x@y.z" },
  current: { taps: 1240, units: 310, valid: 1200, duplicates: 3, tamper: 0 }, previous: { taps: 1000, units: 200, valid: 990, duplicates: 0, tamper: 0 }, daily: [],
  countries: [{ code: "AR", taps: 1100 }, { code: "--", taps: 140 }], products: [{ bid: "DEMO-2026-02", name: "Gran Reserva", taps: 900 }], prizes: { won: 2, redeemed: 1 }, sensors: { readings: 10, monitored: 1, excursionCount: 0, excursions: [] } };

test("el correo resume el mes con números reales y sin permitir inyección", async () => {
  const { monthlyReportEmail } = await import("../src/lib/monthly-report-email.ts");
  const mail = monthlyReportEmail(report);
  assert.equal(mail.subject, "Informe nexID · Noviembre de 2026 · Bodega <Balmec> Bcc: x@y.z");
  assert.doesNotMatch(mail.subject, /[\r\n]/);
  assert.match(mail.text, /1\.240 lecturas sobre 310 productos \(\+24% contra el mes anterior\)/);
  assert.match(mail.text, /Lecturas repetidas para revisar: 3/); assert.doesNotMatch(mail.text, /precinto/);
  assert.match(mail.text, /Desvíos de sensores: Ninguno/); assert.match(mail.text, /Argentina \(1\.100\), Sin país registrado \(140\)/);
  assert.match(mail.text, /https:\/\/app\.nexid\.lat\/analytics\/monthly\?tenant=demobodega&month=2026-11/);
  assert.doesNotMatch(mail.html, /<Balmec>/); assert.doesNotMatch(mail.text, /parciales/);
});

test("un mes sin lecturas o en curso se dice tal cual", async () => {
  const { monthlyReportEmail } = await import("../src/lib/monthly-report-email.ts");
  const empty = monthlyReportEmail({ ...report, complete: false, current: { taps: 0, units: 0, valid: 0, duplicates: 0, tamper: 0 }, products: [], countries: [], prizes: { won: 0, redeemed: 0 }, sensors: { ...report.sensors, monitored: 0 } });
  assert.match(empty.text, /No hubo lecturas de clientes/); assert.match(empty.text, /todavía no terminó/);
  assert.doesNotMatch(empty.text, /Premios|sensores|más leídos/);
});
