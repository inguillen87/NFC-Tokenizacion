import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { statusLabelEs } from "../src/lib/status-label.ts";

test("los estados que llegan en inglés se muestran en castellano y lo desconocido no se inventa", () => {
  assert.equal(statusLabelEs("active"), "Activo");
  assert.equal(statusLabelEs("INACTIVE"), "Inactivo");
  assert.equal(statusLabelEs(" closed "), "Cerrado");
  assert.equal(statusLabelEs("en_revision_interna"), "en_revision_interna");
  assert.equal(statusLabelEs(""), "Estado no informado");
  assert.equal(statusLabelEs(null, "Sin estado"), "Sin estado");
});

test("el panel de actividad no muestra la nota de la API en inglés", async () => {
  const panel = await readFile(new URL("../src/components/tenant-engagement-panel.tsx", import.meta.url), "utf8");
  assert.match(panel, /function actorBoundaryCopy\(value: string \| null \| undefined\)/);
  assert.match(panel, /\{actorBoundaryCopy\(data\.boundaries\.actor\)\} Cero acciones en esta vista no significa cero taps\./);
  // Un texto distinto que mande la API se respeta: sólo se reemplaza la frase conocida.
  assert.match(panel, /\/\^A UID, tag or tap is never treated as a person\\b\/\.test\(text\) \? ACTOR_BOUNDARY_ES : text/);
});

test("un guardado rechazado explica el motivo real en vez de un código o de culpar a los permisos", async () => {
  const { productConfigSaveFailureMessage: msg } = await import("../src/lib/product-config-errors.ts");
  assert.match(msg(409, "product_configuration_changed"), /cambió mientras la editabas/);
  assert.match(msg(409, "editorial_managed_use_studio"), /Passport Studio/);
  assert.match(msg(403, undefined), /no tiene permiso/);
  assert.match(msg(404, "batch not found"), /No encontramos este lote/);
  assert.match(msg(500, "cualquier_cosa"), /No se confirmó el guardado/);
  assert.doesNotMatch(msg(409, "product_configuration_changed"), /permisos/);
  for (const file of ["../src/components/roll-product-identity.tsx", "../src/app/(app)/batches/[bid]/batch-config-form-client.tsx"]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /productConfigSaveFailureMessage\(response\.status,\s*result\?\.reason\)/);
  }
});

test("tema oscuro: el texto secundario chico y el botón cian llegan a contraste AA", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");
  const lum = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const muted = css.match(/html\[data-theme="dark"\] \.text-slate-500 \{ color: (#[0-9a-f]{6}); \}/)[1];
  // Fondos reales del panel oscuro: base y tarjeta.
  for (const background of ["#050c18", "#0f172a", "#111c33"]) assert.ok(ratio(muted, background) >= 4.5, `${muted} sobre ${background}`);
  assert.ok(lum(muted) < lum("#94a3b8"), "sigue siendo más tenue que text-slate-400");
  const button = css.match(/html\[data-theme="dark"\] \.bg-cyan-600:is\(\.text-white, \[class\*="!text-white"\]\) \{ background-color: (#[0-9a-f]{6}); \}/)[1];
  const hover = css.match(/\):hover \{ background-color: (#[0-9a-f]{6}); \}/)[1];
  assert.ok(ratio("#ffffff", button) >= 4.5);
  assert.ok(ratio("#ffffff", hover) >= 4.5);
  assert.notEqual(button, hover);
});

test("ofertas del marketplace: segmento, tipo y estado en castellano, con el código original a mano", async () => {
  const { offerVisibilityLabelEs, offerTypeLabelEs } = await import("../src/lib/status-label.ts");
  assert.equal(offerVisibilityLabelEs("verified_tappers"), "Personas con tap verificado");
  assert.equal(offerVisibilityLabelEs("TENANT_MEMBERS_ONLY"), "Solo miembros del club");
  assert.equal(offerVisibilityLabelEs(""), "Toda la red");
  assert.equal(offerVisibilityLabelEs(undefined), "Toda la red");
  assert.equal(offerTypeLabelEs("POINTS_BOOST"), "Puntos extra");
  assert.equal(offerTypeLabelEs("request_to_buy"), "Pedido de compra");
  assert.equal(offerTypeLabelEs(null), "Descuento");
  // Un código que todavía no conocemos se muestra legible, nunca en crudo.
  assert.equal(offerTypeLabelEs("flash_sale_2027"), "Flash sale 2027");
  const { readFile } = await import("node:fs/promises");
  const page = await readFile(new URL("../src/app/(app)/consumer-network/offers/page.tsx", import.meta.url), "utf8");
  const board = await readFile(new URL("../src/components/offer-board.tsx", import.meta.url), "utf8");
  assert.match(page, /audience: offerVisibilityLabelEs\(offer\.visibility\)/);
  assert.match(page, /kind: offerTypeLabelEs\(offer\.type\)/);
  assert.match(page, /statusLabel: statusLabelEs\(offer\.status \|\| "active"\)/);
  assert.match(page, /audienceCode: offer\.visibility \|\| "global_network"/);
  assert.match(board, /title=\{current\.audienceCode\}>\{current\.audience\}/);
  assert.match(board, /title=\{offer\.kindCode\}>\{offer\.kind\}/);
  // El código original sólo va en el título, nunca como texto visible.
  assert.doesNotMatch(board, />\{(offer|current)\.(audienceCode|kindCode|status)\}/);
});

test("los ejes de los gráficos se leen en los dos temas y una reseña rechazada sigue siendo legible", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");
  const panel = await readFile(new URL("../src/components/verified-experiences-panel.tsx", import.meta.url), "utf8");
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const dark = css.match(/html\[data-theme="dark"\] \.recharts-cartesian-axis-tick-value \{ fill: (#[0-9a-f]{6}); \}/);
  const light = css.match(/:where\(html\.theme-light, html\[data-theme="light"\]\) \.recharts-cartesian-axis-tick-value \{ fill: (#[0-9a-f]{6}); \}/);
  assert.ok(dark && light, "hay un color de eje por tema");
  assert.ok(ratio(dark[1], "#101c2e") >= 4.5, `eje en oscuro: ${ratio(dark[1], "#101c2e").toFixed(2)}`);
  assert.ok(ratio(light[1], "#ffffff") >= 4.5, `eje en claro: ${ratio(light[1], "#ffffff").toFixed(2)}`);
  // Antes la tarjeta rechazada bajaba todo su texto al 60 % y la ubicación quedaba en 3,4 de contraste.
  assert.match(panel, /experience\.rawStatus === "rejected" \? "border-dashed opacity-80" : ""/);
  assert.doesNotMatch(panel, /rawStatus === "rejected" \? "opacity-60"/);
});
