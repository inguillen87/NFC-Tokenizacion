import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { demoLabHrefForVertical, platformVerticals } from "../src/lib/platform-verticals.ts";

const journeyUrl = new URL("../src/app/(public)/demo-lab/demo-lab-featured-journey.tsx", import.meta.url);
const journeyCssUrl = new URL("../src/app/(public)/demo-lab/demo-lab-featured-journey.module.css", import.meta.url);
const hubUrl = new URL("../src/app/(public)/demo-lab/page.tsx", import.meta.url);
const advancedJourneyUrl = new URL("../src/app/(public)/demo-lab/demo-lab-client.tsx", import.meta.url);
const motionPackUrl = new URL("../src/app/(public)/demo-lab/motion-pack/page.tsx", import.meta.url);
const mobileJourneyUrl = new URL("../src/components/mobile-demo-client.tsx", import.meta.url);
const landingSectionsUrl = new URL("../src/components/landing-sections.tsx", import.meta.url);
const investorSnapshotUrl = new URL("../src/app/investor-snapshot/investor-snapshot-client.tsx", import.meta.url);
const sdkUrl = new URL("../src/app/sdk/page.tsx", import.meta.url);
const sunUrl = new URL("../src/app/sun/page.tsx", import.meta.url);
const profilesUrl = new URL("../src/lib/demo-product-profiles.ts", import.meta.url);

test("Demo Lab leads with one guided product journey and progressively discloses technical scenarios", async () => {
  const [journey, hub] = await Promise.all([
    readFile(journeyUrl, "utf8"),
    readFile(hubUrl, "utf8"),
  ]);

  assert.match(journey, /^"use client";/);
  assert.match(journey, /import \{ DemoLabScene \} from "\.\/demo-lab-scene"/);
  assert.match(journey, /data-demo-featured-journey/);
  assert.match(journey, /role="progressbar"/);
  assert.match(journey, /aria-current=\{isCurrent \? "step"/);
  assert.match(journey, /type DemoProductProfileKey/);
  assert.match(journey, /initialProfile\?: DemoProductProfileKey/);
  assert.match(journey, /useState<DemoProductProfileKey>\(initialProfile\)/);
  assert.match(journey, /Probá cómo un producto abre una relación/);
  assert.match(journey, /Elegí un ejemplo\. Al final vas a ver la experiencia exacta que se abre en el celular/);
  assert.match(journey, /Demo ilustrativa · sin tap físico/);
  assert.match(journey, /No certifica por sí sola el producto, su contenido ni su autenticidad física/);
  assert.match(journey, /data-sun-preview-handoff/);
  assert.match(journey, /const sunPreviewHref = buildSunPreviewHref\(productKey, selectedAction, locale\)/);
  assert.equal((journey.match(/data-sun-preview-handoff/g) ?? []).length, 1);
  assert.match(journey, /Premium bottle/);
  assert.match(journey, /Garrafa premium/);
  assert.match(journey, /demo: "1"/);
  assert.match(journey, /source: "demo-lab"/);
  assert.match(journey, /profile,/);
  assert.match(journey, /action: intent/);
  assert.match(journey, /locale,/);
  const handoffBuilder = journey.match(/function buildSunPreviewHref[\s\S]*?\n\}/)?.[0] ?? "";
  assert.doesNotMatch(handoffBuilder, /product:|brand:|region:|origin:|demo_lot|bid:|uid:|picc_data|enc:|cmac:|snapshot|access:|fresh|qr:/);

  const featuredPosition = hub.indexOf("<DemoLabFeaturedJourney");
  const advancedPosition = hub.indexOf("<details className=\"demo-lab-hub-advanced");
  assert.ok(featuredPosition > 0, "featured journey must render on the hub");
  assert.ok(advancedPosition > featuredPosition, "technical catalog must follow the guided journey");
  assert.doesNotMatch(hub.slice(advancedPosition, advancedPosition + 100), /\sopen(?:=|\s|>)/);
  assert.match(hub, /Explorar otros escenarios y capas técnicas/);
  assert.match(hub, /Evidence verifier/);
  assert.match(hub, /Voltar à nexID/);
  assert.match(hub, /const DEMO_LAB_VERTICAL_PROFILE_MAP/);
  assert.match(hub, /wine: "wine"/);
  assert.match(hub, /packaging: "perfume"/);
  assert.match(hub, /perfume: "perfume"/);
  assert.match(hub, /seeds: "agro"/);
  assert.match(hub, /const DEMO_LAB_PROFILE_ALIAS_MAP/);
  assert.match(hub, /const aliasedProfile = DEMO_LAB_PROFILE_ALIAS_MAP\[requestedProfile\]/);
  assert.match(hub, /if \(aliasedProfile\) return aliasedProfile/);
  assert.match(hub, /if \(isDemoProductProfileKey\(requestedProfile\)\) return requestedProfile/);
  assert.match(hub, /resolveFeaturedProfile\(params\.profile, requestedVertical\)/);
  assert.match(hub, /initialProfile=\{initialProfile\}/);
});

test("Packaging is the public Demo Lab taxonomy while the legacy perfume key remains compatible", async () => {
  const [journey, hub, advancedJourney, motionPack, mobileJourney, landingSections, investorSnapshot, sdk] = await Promise.all([
    readFile(journeyUrl, "utf8"),
    readFile(hubUrl, "utf8"),
    readFile(advancedJourneyUrl, "utf8"),
    readFile(motionPackUrl, "utf8"),
    readFile(mobileJourneyUrl, "utf8"),
    readFile(landingSectionsUrl, "utf8"),
    readFile(investorSnapshotUrl, "utf8"),
    readFile(sdkUrl, "utf8"),
  ]);

  assert.match(journey, /perfume: "Packaging premium"/);
  assert.match(journey, /perfume: "Premium packaging"/);
  assert.match(hub, /title: "Packaging conectado"/);
  assert.match(hub, /label: "Packaging"/);
  assert.match(hub, /vertical: "packaging"/);
  assert.equal(advancedJourney.match(/perfume: \{ label: "Packaging", profile: "NTAG 424 DNA", product: "Estuche Aurora"/g)?.length, 3);
  assert.doesNotMatch(advancedJourney, /perfume: \{ label: "Perfume"/);
  assert.equal(motionPack.match(/perfume: "Packaging"/g)?.length, 3);
  assert.equal(motionPack.match(/perfume: \{ title: "Estuche Aurora"/g)?.length, 3);
  assert.match(mobileJourney, /title: "Packaging passport"/);
  assert.match(mobileJourney, /Estuche Aurora/);
  assert.match(mobileJourney, /PACKAGING_DEMO_PROFILE = DEMO_PRODUCT_PROFILES\.perfume/);
  assert.match(mobileJourney, /Vista del packaging conectado/);
  assert.doesNotMatch(mobileJourney, /Fragrance family|label: "Launch"/);
  assert.equal(demoLabHrefForVertical("perfume"), "/demo-lab?profile=packaging");
  assert.equal(demoLabHrefForVertical("wine"), "/demo-lab?vertical=wine");
  const packagingVertical = platformVerticals.find((vertical) => vertical.id === "cosmetics");
  assert.equal(packagingVertical?.demoVertical, "perfume");
  assert.equal(packagingVertical?.shortTitle, "Packaging");
  assert.match(packagingVertical?.body ?? "", /Estuche Aurora/);
  for (const surface of [landingSections, investorSnapshot, sdk]) {
    assert.match(surface, /demoLabHrefForVertical\(/);
    assert.doesNotMatch(surface, /`\/demo-lab\?vertical=\$\{(?:item|activeVertical)\.demoVertical\}`/);
  }
});

test("the guided journey is keyboard-visible, responsive and motion-safe", async () => {
  const [css, journey] = await Promise.all([
    readFile(journeyCssUrl, "utf8"),
    readFile(journeyUrl, "utf8"),
  ]);

  assert.match(css, /\.journey button:focus-visible,[\s\S]*\.journey a:focus-visible/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(journey, /<label className=\{styles\.productSelect\}>[\s\S]*<select value=\{productKey\}/);
  assert.match(journey, /isDemoProductProfileKey\(event\.target\.value\)\) chooseProduct\(event\.target\.value\)/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*\.productChoices\s*\{\s*display: none/);
  assert.match(css, /\.productSelect select\s*\{[^}]*min-height:\s*3rem;[^}]*font-size:\s*1rem/);
  assert.match(css, /\.journey select:focus-visible/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /animation-duration:\s*0\.01ms !important/);
  assert.match(css, /:global\(\.demo-lab-hub-root--light\) \.journey/);
});

test("the final step explains the enterprise signal without inventing identity, location or outcomes", async () => {
  const [journey, css] = await Promise.all([
    readFile(journeyUrl, "utf8"),
    readFile(journeyCssUrl, "utf8"),
  ]);

  assert.match(journey, /data-demo-business-signal/);
  assert.match(journey, /Qué volvería al dashboard de la empresa/);
  assert.match(journey, /What would return to the company dashboard/);
  assert.match(journey, /O que voltaria ao dashboard da empresa/);
  assert.match(journey, /Persona[\s\S]*Pasaporte[\s\S]*Servicio[\s\S]*Dashboard/);
  assert.match(journey, /WARRANTY_STARTED/);
  assert.match(journey, /LOYALTY_OFFER_VIEWED/);
  assert.match(journey, /SUPPORT_STARTED/);
  assert.doesNotMatch(journey, /(?:WARRANTY|LOYALTY|SUPPORT)_CONFIRMED/);
  assert.match(journey, /actorUnknown: "No identificado"/);
  assert.match(journey, /consentNotAssumed: "No asumido"/);
  assert.match(journey, /locationNotReported: "No informada"/);
  assert.match(journey, /demoProvenance: "Demo ilustrativa · no persistida"/);
  assert.match(journey, /Gamificación medible/);
  assert.match(journey, /verla no demuestra adhesión ni canje/);
  assert.match(journey, /identidad aparece sólo si la persona decide compartirla/);
  assert.match(journey, /Mapa y mapa de calor: preparados, sin puntos inventados/);
  assert.match(journey, /zona reportada o una ubicación que la persona compartió con permiso/);
  assert.match(journey, /no infiere GPS ni dibuja actividad ficticia/);
  assert.match(journey, /Array\.from\(\{ length: 18 \}/);

  assert.match(css, /\.businessSignal\s*\{[\s\S]*grid-column:\s*1 \/ -1/);
  assert.match(css, /\.signalFlow::after\s*\{[\s\S]*animation:\s*signalTravel/);
  assert.match(css, /\.heatmapEmptyGrid i\s*\{[\s\S]*background:\s*transparent/);
  assert.match(css, /:global\(\.demo-lab-hub-root--light\) \.businessSignal/);
  assert.match(css, /@keyframes readinessScan/);
});

test("SUN reuses its existing demo preview for Demo Lab product handoffs", async () => {
  const [sun, profiles] = await Promise.all([
    readFile(sunUrl, "utf8"),
    readFile(profilesUrl, "utf8"),
  ]);

  assert.match(sun, /readParam\(params, "demo"\) === "1"/);
  assert.match(sun, /readParam\(params, "source"\) === "demo-lab"/);
  assert.match(sun, /resolveDemoProductProfile\(readParam\(params, "profile"\)\)/);
  assert.match(sun, /resolveDemoExperienceAction\(readParam\(params, "action"\)\)/);
  assert.match(sun, /demoIntent=\{demoLabAction\}/);
  assert.match(sun, /handoffProfile\.brand/);
  assert.match(sun, /handoffProfile\.lot/);
  assert.match(sun, /const isDemoPreview = !isQrScan && query\.toString\(\)\.length === 0 && !snapshotId/);
  assert.match(sun, /resolveSunTenantIdentity\(result\)/);
  assert.doesNotMatch(sun, /const requestedBrandDisplay|const engagementTenantSlug = readParam/);
  assert.match(sun, /const engagementBaseEligible = !isDemoPreview/);
  assert.match(sun, /const primaryPostTapAction = isDemoPreview\s*\? syngentaCopy\s*\? \{ label: syngentaCopy\.assistantAction, href: "#syngenta-assistant"[\s\S]*?: isDemoLabHandoff\s*\? \{ label: "Ver opciones de muestra", href: "#sun-services"[\s\S]*?: \{ label: "Conocer el producto", href: "#product-info"/);
  assert.match(sun, /\{!isDemoPreview && hasSourceResult \? <details className="group rounded-2xl/);
  assert.match(sun, /const hasProtectedTools = Boolean\(!isDemoPreview && bid && \(uid \|\| eventId\)\)/);
  assert.match(sun, /\{hasProtectedTools \? \(\s*<div id="protected-actions"/);
  assert.match(sun, /const canRequestBrowserLocation = !isQrScan\s*&& !isDemoPreview/);
  assert.match(sun, /const demoLabReturnHref = demoLabProfile/);
  assert.match(sun, /const requestedDemoLocale = readParam\(params, "locale"\)/);
  assert.match(sun, /const requestedLanguage = preferTapLanguage\(\{\s*lang: readParam\(params, "lang"\),\s*source: readParam\(params, "source"\),/);
  assert.match(sun, /getWebI18n\(requestedLanguage \|\| \(isDemoLabHandoff \? requestedDemoLocale : null\)\)/);
  assert.match(sun, /Volver al Demo Lab/);
  assert.match(sun, /SUN_DEMO_BADGE/);
  assert.match(profiles, /type DemoProductProfileKey = "wine" \| "perfume" \| "agro"/);
  assert.match(profiles, /resolveDemoProductProfile/);
  assert.match(profiles, /type DemoExperienceAction = "warranty" \| "benefit" \| "support"/);
  assert.match(profiles, /resolveDemoExperienceAction/);
  assert.match(profiles, /Reserva Andina/);
  assert.match(profiles, /Packaging premium/);
  assert.match(profiles, /Estuche Aurora/);
  assert.doesNotMatch(profiles, /Perfumería premium/);
  assert.match(profiles, /Semilla Norte/);
});
