import test from "node:test";
import assert from "node:assert/strict";
import { change, countryName, monthHeadlines, monthName, parseMonthlyReport, shiftMonth } from "../src/lib/monthly-report.ts";

const zero = { taps: 0, units: 0, valid: 0, duplicates: 0, tamper: 0 };
const base = { month: "2026-12", complete: false, current: zero, previous: zero, daily: [{ d: "2026-12-01", taps: 0 }, { d: "2026-12-17", taps: 0 }], countries: [], products: [], prizes: { won: 0, redeemed: 0 }, sensors: { readings: 0, monitored: 0, excursionCount: 0, excursions: [] } };

test("frases del mes: solo afirman lo que hay en los datos", () => {
  assert.deepEqual(monthHeadlines(base), ["No hubo lecturas de clientes en este período."]);
  const h = monthHeadlines({ ...base, current: { taps: 12, units: 1, valid: 10, duplicates: 1, tamper: 0 }, daily: [{ d: "2026-12-01", taps: 3 }, { d: "2026-12-17", taps: 9 }], countries: [{ code: "AR", taps: 10 }, { code: "--", taps: 2 }], prizes: { won: 1, redeemed: 0 } });
  assert.equal(h[0], "Se tocaron 1 producto en 12 lecturas, desde 1 país.".replace("tocaron 1 producto", "tocó 1 producto"));
  assert.match(h[1], /el 17, con 9 lecturas/);
  assert.match(h[2], /1 lectura repetida para revisar.*no fraudes confirmados/);
  assert.match(h[3], /entregó 1 premio/);
});
test("comparación: sin porcentajes engañosos con pocos datos", () => {
  assert.equal(change(6, 3), "3 más que el mes anterior");
  assert.equal(change(150, 100), "+50% contra el mes anterior");
  assert.equal(change(5, 0), "Sin lecturas el mes anterior");
  assert.equal(change(4, 4), "Igual que el mes anterior");
});
test("meses, países y contrato", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01"); assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.match(monthName("2026-12"), /^Diciembre/); assert.equal(countryName("AR"), "Argentina"); assert.equal(countryName("--"), "Sin país registrado");
  assert.equal(parseMonthlyReport({ ok: true }), null);
});

test("el mostrador distingue vouchers de cupones y nunca canjea un voucher sin mostrarlo antes", async () => {
  const { readFile } = await import("node:fs/promises");
  const desk = await readFile(new URL("../src/components/prize-redeem-desk.tsx", import.meta.url), "utf8");
  const isVoucher = new Function(`return ${desk.match(/export const isVoucherCode = ([^\n]+);/)[1].replace(": string", "")}`)();
  assert.deepEqual(["NXR-FB72C1AC", " nxr fb72c1ac", "NX-ABCDE-FGHJK", "NXP:NX-ABCDE-FGHJK", ""].map(isVoucher), [true, true, false, false, false]);
  assert.match(desk, /if \(isVoucherCode\(value\)\) return voucherStep\(value, "lookup"\)/);
  assert.equal((desk.match(/voucherStep\([\w.]+, "redeem"\)/g) || []).length, 1, "solo el botón Confirmar entrega canjea");
  assert.match(desk, /onClick=\{\(\) => void voucherStep\(voucher\.code, "redeem"\)\}/);
});
