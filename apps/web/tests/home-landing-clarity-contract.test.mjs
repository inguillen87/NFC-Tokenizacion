import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

function sliceBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.ok(start > -1, `missing ${startMarker}`);
  assert.ok(end > start, `missing ${endMarker} after ${startMarker}`);
  return source.slice(start, end);
}

test("home hero is large, friendly and truthful without becoming a technical dashboard", async () => {
  const [sections, content, css] = await Promise.all([
    readFile(new URL("../src/components/home-hero.tsx", import.meta.url), "utf8").then(async (hero) => `${hero}\n${await readFile(new URL("../src/components/home-sections.tsx", import.meta.url), "utf8")}`),
    readFile(new URL("../src/lib/landing-content.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/components/home-sections.module.css", import.meta.url), "utf8"),
  ]);
  const hero = sliceBetween(sections, "export function HeroSection", "export function SimpleTrustFlowSection");
  assert.match(hero, /<h1 id="home-title" className=\{styles\.title\}/);
  const titleRule = css.match(/\.title\s*\{([^}]+)\}/)?.[1];
  assert.ok(titleRule, "hero H1 must keep an explicit responsive type scale");
  const remSizes = [...titleRule.matchAll(/(\d+(?:\.\d+)?)rem/g)].map((match) => Number(match[1]));
  assert.ok(remSizes.length > 0, "hero H1 must expose auditable rem-based responsive sizes");
  assert.ok(Math.max(...remSizes) >= 4, "desktop hero H1 must reach at least 4rem");
  assert.match(css, /\.title\s*\{[^}]*font-size:\s*clamp\(/);
  assert.match(css, /\.body\s*\{[^}]*line-height:\s*1\.8/);
  assert.match(sections, /import nexIdDppHero from "\.\.\/\.\.\/public\/landing\/nexid-dpp-hero-v3\.webp"/);
  assert.match(hero, /src=\{nexIdDppHero\}/);
  assert.doesNotMatch(hero, /InstitutionalVideoPanel/);
  assert.doesNotMatch(hero, /HeroScene|heroStats|nexid-hero-atlas|nexid-hero-board/);

  const heroBodies = [...content.matchAll(/hero:\s*\{[\s\S]*?\bbody:\s*"([^"]+)"/g)].map((match) => match[1]);
  assert.equal(heroBodies.length, 3, "Spanish, Portuguese and English need friendly hero copy");
  for (const body of heroBodies) {
    assert.ok(body.trim().split(/\s+/).length <= 36, "hero body must stay scannable");
    assert.doesNotMatch(body, /SUN|tenant|replay|hash-only|TagTamper|custod|\bTT\b/i);
    assert.doesNotMatch(body, /physical product|producto físico|produto físico/i);
  }
  assert.match(heroBodies[0], /identidad, historia y trazabilidad declaradas según cada rol/i);
  assert.match(heroBodies[1], /identidade, história e rastreabilidade declaradas conforme cada papel/i);
  assert.match(heroBodies[2], /identity, history and declared traceability according to each role/i);
  for (const body of heroBodies) assert.doesNotMatch(body, /cumple|compliant|certified|certificado/i);
  for (const body of heroBodies) assert.doesNotMatch(body, /piloto|pilot/i);
});

test("SimpleTrustFlow keeps one progressive industry journey and one clear action", async () => {
  const [sections, journey] = await Promise.all([
    readFile(new URL("../src/components/home-hero.tsx", import.meta.url), "utf8").then(async (hero) => `${hero}\n${await readFile(new URL("../src/components/home-sections.tsx", import.meta.url), "utf8")}`),
    readFile(new URL("../src/components/simple-trust-industry-journey.tsx", import.meta.url), "utf8"),
  ]);
  const flow = sliceBetween(sections, "export function SimpleTrustFlowSection", "export function CommercialValueSection");

  assert.equal((journey.match(/className="simple-trust-flow-cta"/g) ?? []).length, 1, "the compact flow must have one primary action");
  assert.match(journey, /href=\{`\/demo-lab\?profile=\$\{DEMO_PROFILE_BY_INDUSTRY\[activeIndustry\]\}`\}/);
  assert.doesNotMatch(flow, /href="\/sun"|audiences:|rubros:|claimTitle:|claimBody:|NFT|tenant|replay|SUN|\bTT\b|custod/i);
  assert.doesNotMatch(flow, /md:grid-cols-4/);
  assert.match(flow, /<SimpleTrustIndustryJourney locale=\{locale\} ctaLabel=\{copy\.primary\} \/>/);
  assert.match(journey, /\["discover", "signal", "aftercare"\]/);
  assert.match(journey, /<SimpleTrustFlowMotion/);
  assert.match(journey, /<HorizontalRailControls/);
  assert.match(flow, /Del producto a su pasaporte, en tres momentos/);
  assert.match(flow, /Do produto ao seu passaporte, em três momentos/);
  assert.match(flow, /From the product to its passport, in three moments/);
  assert.doesNotMatch(flow, /Botella, paquete o bolsa|Garrafa, pacote ou bolsa|Bottle, parcel or pouch/);
  assert.doesNotMatch(flow, /simple-trust-flow-continuity|continuityStages/);

  assert.doesNotMatch(flow, /respuesta viene de la etiqueta|controles específicos|separate checks/i);
  assert.doesNotMatch(flow, /copy\.note|<p>\{copy\.note\}<\/p>/);
  assert.match(flow, /id="como-funciona"/);
});

test("CommercialValue adds a white-first role-based DPP view instead of repeating the three-step journey", async () => {
  const [sections, explorer, styles, css] = await Promise.all([
    readFile(new URL("../src/components/home-hero.tsx", import.meta.url), "utf8").then(async (hero) => `${hero}\n${await readFile(new URL("../src/components/home-sections.tsx", import.meta.url), "utf8")}`),
    readFile(new URL("../src/components/dpp-role-explorer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/dpp-role-explorer.module.css", import.meta.url), "utf8"),
    readFile(new URL("../src/app/globals.css", import.meta.url), "utf8"),
  ]);
  const value = sections.slice(sections.indexOf("export function CommercialValueSection"));

  assert.match(value, /<DppRoleExplorer locale=\{locale\} \/>/);
  assert.doesNotMatch(value, /BrandControlCenterPreview|Configurá la experiencia/);
  assert.match(explorer, /Un pasaporte\. La información justa para cada rol/);
  assert.match(explorer, /Persona/);
  assert.match(explorer, /Marca/);
  assert.match(explorer, /Servicio \/ canal/);
  assert.match(explorer, /Circularidad \/ autoridad/);
  assert.match(explorer, /role="tablist"/);
  assert.match(explorer, /role="tabpanel"/);
  assert.match(explorer, /Cómo explorar el pasaporte/);
  assert.match(explorer, /Elegí quién consulta/);
  assert.match(explorer, /Revisá fuente, responsable y estado/);
  assert.match(explorer, /Quién está mirando/);
  assert.match(explorer, /Qué recibe/);
  assert.match(explorer, /Qué queda protegido/);
  assert.match(explorer, /Qué vuelve a la empresa/);
  assert.match(explorer, /Ver fuentes, responsables y evidencia/);
  assert.match(explorer, /className=\{styles\.journeyGrid\}/);
  assert.match(explorer, /className=\{styles\.technicalDetails\}/);
  assert.match(explorer, /source: string/);
  assert.match(explorer, /responsible: string/);
  assert.match(explorer, /granularity: string/);
  assert.match(explorer, /updated: string/);
  assert.match(explorer, /visibility: string/);
  assert.match(explorer, /Escenario ilustrativo · Sin datos productivos/);
  assert.match(explorer, /no implica cumplimiento normativo automático/);
  assert.match(explorer, /no certifica por sí sola la autenticidad física/);
  assert.match(styles, /linear-gradient\(145deg, #ffffff 0%, #f7fcfd 54%, #eff9fb 100%\)/);
  assert.match(styles, /@container \(max-width: 48rem\)/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(styles, /@media \(forced-colors: active\)/);
  assert.match(styles, /@keyframes dataFlow/);
  assert.match(styles, /@keyframes panelEnter/);
  assert.match(styles, /@keyframes guideEnter/);
  assert.match(styles, /@keyframes journeyEnter/);
  assert.match(css, /@media \(max-width: 560px\)[\s\S]{0,3400}object-fit: contain !important/);
  assert.match(css, /@media \(min-width: 761px\) and \(max-width: 1180px\)[\s\S]{0,850}grid-auto-columns: minmax\(19rem, calc\(\(100% - 1\.4rem\) \/ 2\.18\)\)/);
  assert.match(css, /\.simple-trust-industry-panel__controls \{[\s\S]{0,150}order: 1/);
  assert.match(styles, /:focus-visible/);
  assert.doesNotMatch(explorer, /\b(?:%|KPI|ROI|conversi[oó]n)\b/i);
  assert.doesNotMatch(value, /SUN|tenant|replay|hash-only|TagTamper|custod|\bTT\b/i);
});
