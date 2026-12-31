import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  GLOSSARY_GROUP_ORDER,
  filterGlossary,
  foldForSearch,
  glossaryDefinitionsByLocale,
  highlightParts,
} from "../src/lib/glossary-definitions.ts";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
const LOCALES = ["es-AR", "pt-BR", "en"];

test("el glosario define los mismos términos en los tres idiomas y ninguno queda vacío", () => {
  const ids = glossaryDefinitionsByLocale["es-AR"].items.map((item) => item.id);
  assert.ok(ids.length >= 16, "cubre lo físico, la lectura, lo digital y las normas");
  assert.equal(new Set(ids).size, ids.length, "sin términos repetidos");
  for (const locale of LOCALES) {
    const copy = glossaryDefinitionsByLocale[locale];
    assert.deepEqual(copy.items.map((item) => item.id), ids, `${locale} tiene los mismos términos en el mismo orden`);
    for (const group of GLOSSARY_GROUP_ORDER) {
      assert.ok(copy.groups[group].length > 2, `${locale} nombra el grupo ${group}`);
      assert.ok(copy.items.some((item) => item.group === group), `${locale} tiene términos en ${group}`);
    }
    for (const item of copy.items) {
      assert.ok(item.term.trim().length >= 2, `${locale}/${item.id} tiene término`);
      assert.ok(item.def.length >= 60 && item.def.length <= 240, `${locale}/${item.id} es una definición breve (${item.def.length})`);
      assert.match(item.def, /[.]$/, `${locale}/${item.id} cierra con punto`);
    }
    assert.match(copy.countMany, /\{n\}/);
  }
});

test("las definiciones dicen hasta dónde llega cada concepto, sin prometer autenticidad física", () => {
  const byId = (locale, id) => glossaryDefinitionsByLocale[locale].items.find((item) => item.id === id).def;
  assert.match(byId("es-AR", "verify"), /por sí sola no prueba autenticidad física, contenido, origen ni custodia/);
  assert.match(byId("pt-BR", "verify"), /sozinha não comprova autenticidade física, conteúdo, origem ou custódia/);
  assert.match(byId("en", "verify"), /by itself it does not prove physical authenticity, contents, origin or custody/);
  assert.match(byId("es-AR", "declared"), /no la certifica/);
  assert.match(byId("pt-BR", "declared"), /não a certifica/);
  assert.match(byId("en", "declared"), /does not certify it/);
  assert.match(byId("es-AR", "tagtamper"), /tal como lo reporta/);
  assert.match(byId("es-AR", "tokenization"), /opcional y viene después de la validación/);

  const all = LOCALES.flatMap((locale) => glossaryDefinitionsByLocale[locale].items.map((item) => `${item.term} ${item.def}`)).join("\n");
  assert.doesNotMatch(all, /imposible de clonar|impossível de clonar|impossible to clone|unclonable|inclonable/i);
  assert.doesNotMatch(all, /garantiza la autenticidad|garante a autenticidade|guarantees authenticity/i);
  assert.doesNotMatch(all, /detectar falsificaciones|detectar falsifica..es|detect counterfeits/i);
  assert.doesNotMatch(all, /certificad[oa] por|certified by/i);
});

test("la búsqueda ignora tildes y mayúsculas, y los filtros se combinan con ella", () => {
  const { items } = glossaryDefinitionsByLocale["es-AR"];
  assert.equal(foldForSearch("  Código QR "), "codigo qr");
  assert.equal(filterGlossary(items, "", "all").length, items.length);
  assert.ok(filterGlossary(items, "codigo", "all").some((item) => item.id === "qr"), "sin tilde encuentra «Código QR»");
  assert.ok(filterGlossary(items, "TAGTAMPER", "all").some((item) => item.id === "tagtamper"));
  assert.deepEqual(filterGlossary(items, "", "standards").map((item) => item.id), ["gs1", "dpp", "elabel"]);
  assert.deepEqual(filterGlossary(items, "qr", "standards").map((item) => item.id), ["elabel"]);
  assert.equal(filterGlossary(items, "zzzz", "all").length, 0);
  const pt = glossaryDefinitionsByLocale["pt-BR"].items;
  assert.ok(filterGlossary(pt, "validacao", "all").some((item) => item.id === "verify"), "sem acento encontra «validação»");
});

test("el resaltado devuelve el texto original intacto y marca solo lo que coincide", () => {
  const parts = highlightParts("Código impreso que se lee con la cámara.", "codigo");
  assert.deepEqual(parts[0], { text: "Código", match: true });
  assert.equal(parts.map((part) => part.text).join(""), "Código impreso que se lee con la cámara.");
  assert.deepEqual(highlightParts("NFC", ""), [{ text: "NFC", match: false }]);
  assert.deepEqual(highlightParts("NFC", "qr"), [{ text: "NFC", match: false }]);
  const twice = highlightParts("tap y tap", "TAP");
  assert.deepEqual(twice.filter((part) => part.match).map((part) => part.text), ["tap", "tap"]);
  assert.equal(twice.map((part) => part.text).join(""), "tap y tap");
  const accent = highlightParts("validação da mensagem", "cao");
  assert.deepEqual(accent.filter((part) => part.match).map((part) => part.text), ["ção"]);
});

test("la página del glosario abre con las definiciones y conserva la guía de lenguaje", async () => {
  const page = await read("app/glossary/page.tsx");
  assert.match(page, /import \{ GlossaryDefinitions \} from "\.\.\/\.\.\/components\/glossary-definitions";/);
  const intro = page.indexOf("<MarketingPageIntro");
  const definitions = page.indexOf("<GlossaryDefinitions copy={glossaryDefinitionsByLocale[locale]} />");
  const guide = page.indexOf("{copy.guideTitle}");
  assert.ok(intro > 0 && definitions > intro && guide > definitions, "intro → definiciones → guía");
  // Nada de la guía se quitó: siguen todas sus secciones.
  for (const anchor of ['id="approved"', 'id="avoid"', 'id="usage"', 'id="replacements"', "copy.canonical.map", "copy.rules.map", "copy.helperBullets.map"]) {
    assert.ok(page.includes(anchor), `la guía conserva ${anchor}`);
  }
  assert.match(page, /title: "Glosario nexID: cada concepto, explicado claro"/);
  assert.match(page, /title: "Glossário nexID: cada conceito, explicado com clareza"/);
  assert.match(page, /title: "nexID glossary: every concept, explained plainly"/);
  assert.match(page, /\{ label: "Definiciones", href: "#definiciones", tone: "neutral" \}/);
  assert.match(page, /\{ label: "Definições", href: "#definiciones", tone: "neutral" \}/);
  assert.match(page, /\{ label: "Definitions", href: "#definiciones", tone: "neutral" \}/);
  // Las etiquetas de la guía ya no quedan en inglés dentro del castellano ni del portugués.
  const es = page.slice(page.indexOf('"es-AR": {'), page.indexOf('"pt-BR": {'));
  const pt = page.slice(page.indexOf('"pt-BR": {'), page.indexOf("  en: {"));
  for (const block of [es, pt]) {
    assert.doesNotMatch(block, /"Approved"|"Avoid \/ Restricted"|"Say it like this"|"Source of truth"|"Usage"|"Replacements"|Language guide/);
  }
  assert.match(pt, /jumpTitle: "Como ler este guia"/);
});

test("el componente es accesible: lista de definiciones, búsqueda rotulada, filtros con estado y anuncio del resultado", async () => {
  const [component, css] = await Promise.all([
    read("components/glossary-definitions.tsx"),
    read("components/glossary-definitions.module.css"),
  ]);
  assert.match(component, /^"use client";/);
  assert.match(component, /<section id="definiciones" className=\{styles\.root\} aria-labelledby=\{titleId\}>/);
  assert.match(component, /<label htmlFor=\{searchId\}/);
  assert.match(component, /type="search"/);
  assert.match(component, /aria-label=\{copy\.clearLabel\}/);
  assert.match(component, /role="group" aria-label=\{copy\.filterLabel\}/);
  assert.match(component, /aria-pressed=\{group === filter\.id\}/);
  assert.match(component, /role="status" aria-live="polite"/);
  assert.match(component, /<dl className=\{styles\.grid\}>/);
  assert.match(component, /<dt className=\{styles\.term\}>/);
  assert.match(component, /id=\{`def-\$\{item\.id\}`\}/);
  assert.match(component, /href="\/normas"/);

  // Objetivos táctiles de 44 px o más y foco visible en cada control.
  const block = (selector) => {
    const start = css.indexOf(`\n${selector} {`);
    assert.ok(start >= 0, `existe ${selector}`);
    return css.slice(start, css.indexOf("}", start));
  };
  assert.match(block(".searchInput"), /min-height: 3rem/);
  assert.match(block(".chip"), /min-height: 2\.75rem/);
  assert.match(block(".clear"), /width: 2\.75rem;\s*height: 2\.75rem/);
  assert.match(block(".link"), /min-height: 2\.75rem/);
  for (const selector of [".searchInput:focus-visible", ".clear:focus-visible", ".chip:focus-visible", ".link:focus-visible"]) {
    assert.match(block(selector), /outline: 3px solid/, selector);
  }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(forced-colors: active\)/);
  assert.match(css, /:global\(html\[data-theme="dark"\]\) \.root \{/);
});

test("el aviso de instalación se apoya sobre el botón del asistente y sigue el tema oscuro", async () => {
  const css = (await read("app/interaction-polish.css")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(css, /body:has\(\.helpbot-trigger\) \.pwa-install-card \{ margin-bottom: 3\.75rem; \}/);
  assert.match(css, /html\[data-theme="dark"\] \.pwa-install-card \{[^}]*background-color: rgb\(10 22 38 \/ 95%\)/);
  assert.match(css, /html\[data-theme="dark"\] \.pwa-install-card \.text-slate-600 \{ color: #b4c2d3; \}/);
});
