import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isMissingDataLabel, translateSunUiText } from "../src/app/sun/sun-locale.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("quien compra no lee jerga técnica cuando el enlace ya se usó", () => {
  const page = read("../src/app/sun/page.tsx");
  for (const jargon of [/"Replay bloqueado"/, /Replay detectado:/, /La URL\/SUN ya fue usada/, /mintear/, /CMAC pasan la política/, /"TT (?:cerrado|abierto) reportado"/, /"TT no informado"/]) assert.doesNotMatch(page, jargon);
});

test("los avisos del pasaporte tienen versión en portugués y en inglés", () => {
  const phrases = ["¿Querés avisar sobre esta lectura?", "Ayuda con esta lectura", "Enlace ya usado", "Este enlace ya se usó", "Este enlace ya se usó antes. Garantía, beneficios y registro digital se habilitan con un nuevo toque de la etiqueta.", "Tu producto, tu cuenta", "Elegí una opción", "Necesito una nueva lectura NFC", "Sello cerrado, según el chip"];
  const sources = [read("../src/app/sun/page.tsx"), read("../src/app/sun/cta-actions.tsx"), read("../src/app/sun/post-tap-next-step.tsx"), read("../src/app/sun/report-problem-copy.ts")].join("\n");
  for (const phrase of phrases) {
    assert.ok(sources.includes(phrase), `la frase sigue en uso: ${phrase}`);
    for (const locale of ["pt-BR", "en"]) assert.notEqual(translateSunUiText(phrase, locale), phrase, `${locale}: ${phrase}`);
    assert.equal(translateSunUiText(phrase, "es-AR"), phrase);
  }
});

test("dentro de los datos de la marca sólo se traduce el rótulo de un dato que falta", () => {
  assert.equal(isMissingDataLabel(" No informado "), true);
  assert.equal(translateSunUiText("No informado", "en"), "Not provided");
  assert.equal(isMissingDataLabel("Origen pendiente · N/A"), true);
  assert.equal(translateSunUiText("Origen pendiente · N/A", "pt-BR"), "Origem pendente · N/D");
  assert.equal(isMissingDataLabel("Mendoza · N/A"), false, "un dato real de la marca no se toca");
  for (const value of ["Gran Reserva Malbec", "Regalo", "Fiesta", "Vino y bebidas premium"]) assert.equal(isMissingDataLabel(value), false);
  assert.match(read("../src/app/sun/sun-locale-provider.tsx"), /&& !isMissingDataLabel\(/);
});
