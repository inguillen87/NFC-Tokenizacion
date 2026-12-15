import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("unified release preserves the approved clean home composition", async () => {
  const [home, layout, sections] = await Promise.all([
    readFile(new URL("../src/app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/home-hero.tsx", import.meta.url), "utf8").then(async (hero) => `${hero}\n${await readFile(new URL("../src/components/home-sections.tsx", import.meta.url), "utf8")}`),
  ]);

  assert.match(layout, /nexID \| Pasaporte digital de producto y trazabilidad/);
  assert.match(home, /<header className=\{headerStyles\.header\}/);
  assert.match(home, /<HeroSection content=\{content\} locale=\{locale\} \/>/);
  assert.match(readFileSync(new URL("../src/app/platform/page.tsx", import.meta.url), "utf8"), /<SimpleTrustFlowSection locale=\{locale\} \/>/);
  assert.match(readFileSync(new URL("../src/app/platform/page.tsx", import.meta.url), "utf8"), /<CommercialValueSection locale=\{locale\} \/>/);
  assert.match(home, /<CommercialContactModal initialLocale=\{locale\} \/>/);
  assert.match(sections, /<DppRoleExplorer locale=\{locale\} \/>/);
  assert.match(sections, /Del producto a su pasaporte, en tres momentos\./);

  assert.doesNotMatch(home, /mobile-optimized-header/);
  assert.doesNotMatch(home, /landing-brand-synergy-band/);
  assert.doesNotMatch(home, /landing-mobile-action-dock/);
  assert.doesNotMatch(
    home,
    /EnterpriseTrustLayers|OfflineCapabilities|BrandSynergy|DemoRequest|SalesChat|QuickHub/,
  );
});

test("clean footer keeps verified Inmovar links and routes nexID context through About", async () => {
  const [home, styles] = await Promise.all([
    readFile(new URL("../src/app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/app/globals.css", import.meta.url), "utf8"),
  ]);

  for (const href of [
    "https://www.inmov.ar/",
    "https://www.instagram.com/inmov.ar/",
    "https://www.linkedin.com/company/inmovar/",
    "https://www.facebook.com/inmovar.oficial/",
  ]) {
    assert.match(home, new RegExp(href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(home, /Ecosistema nexID/);
  assert.match(home, /<strong>nexID<\/strong>/);
  assert.match(home, /<Link href="\/about"><Building2 aria-hidden="true" \/>\{footerCopy\.about\}<\/Link>/);
  assert.doesNotMatch(home, /Inguillen · Marcelo Guillén/);
  assert.doesNotMatch(home, /inguillen\.ar|instagram\.com\/inguillen|linkedin\.com\/in\/marcelo-guill/i);
  assert.match(styles, /\.site-footer-ecosystem-grid a \{[\s\S]{0,180}min-height:\s*2\.75rem/);
});

test("unified release keeps depth in the clean mega navigation", async () => {
  const nav = await readFile(
    new URL("../src/components/marketing-mega-nav.tsx", import.meta.url),
    "utf8",
  );

  for (const label of ["Soluciones", "Industrias", "Plataforma", "Recursos"]) {
    assert.match(nav, new RegExp(`label: "${label}"`));
  }
  assert.match(nav, /className=\{styles\.mobileDialog\}/);
  assert.match(nav, /aria-expanded=\{mobileOpen\}/);
});

test("clean home keeps its CTA group semantic and readable light footer copy", async () => {
  const [sections, styles] = await Promise.all([
    readFile(new URL("../src/components/home-hero.tsx", import.meta.url), "utf8").then(async (hero) => `${hero}\n${await readFile(new URL("../src/components/home-sections.tsx", import.meta.url), "utf8")}`),
    readFile(new URL("../src/app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(sections, /className=\{styles\.actions\} role="group" aria-label=/);
  assert.match(
    styles,
    /html\.theme-light \.site-footer-meta,[\s\S]*?html\[data-theme="light"\] \.site-footer-meta \{[\s\S]*?color: #5b6d82;/,
  );
  assert.doesNotMatch(
    styles,
    /html\.theme-light \.site-footer-meta,[\s\S]*?html\[data-theme="light"\] \.site-footer-meta \{[\s\S]*?color: #718096;/,
  );
});
