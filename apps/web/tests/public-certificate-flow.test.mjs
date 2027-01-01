import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("post tap preserves public certificates while authenticated product and wallet actions open private readings", async () => {
  const sunPage = await readFile(new URL("../src/app/sun/page.tsx", import.meta.url), "utf8");
  const postTap = await readFile(new URL("../src/app/sun/post-tap-next-step.tsx", import.meta.url), "utf8");
  const wallet = await readFile(new URL("../src/app/me/_components/wallet-interactive-client.tsx", import.meta.url), "utf8");
  const productsPage = await readFile(new URL("../src/app/me/products/page.tsx", import.meta.url), "utf8");
  const homeModel = await readFile(new URL("../src/app/me/_components/consumer-home-model.ts", import.meta.url), "utf8");

  assert.match(sunPage, /\/certificado\//);
  assert.match(sunPage, /certificateHref=\{certificateHref\}/);
  assert.match(postTap, /Ver certificado digital/);
  assert.match(wallet, /homeReadingHref\(product\.latest_tap_event_id\)/);
  assert.match(wallet, /Ver lectura/);
  const library=await readFile(new URL("../src/app/me/products/product-library.tsx",import.meta.url),"utf8");
  assert.match(productsPage,/ConsumerProductLibrary/);assert.match(library,/p\.readingHref/);assert.doesNotMatch(library,/\/certificado\//);
  assert.match(homeModel, /\/me\/taps\//);
  assert.doesNotMatch(wallet, /\/certificado\//);
  assert.doesNotMatch(productsPage, /\/certificado\//);
});

test("public certificate page gives wallet, catalogue and explorer exits and never overstates the evidence", async () => {
  const [page, view] = await Promise.all(["page", "certificate-experience"].map((name) => readFile(new URL(`../src/app/certificado/[eventId]/${name}.tsx`, import.meta.url), "utf8")));
  const walletCard = await readFile(new URL("../src/app/me/wallet/metamask-sandbox-card.tsx", import.meta.url), "utf8");

  assert.match(page, /public\/certificates/);
  assert.match(page, /tagMessageValidated/);
  assert.match(view, /Ver en Polygonscan/);
  assert.match(view, /href=\{walletHref\}/);
  assert.match(view, /href=\{marketplaceHref\}/);
  assert.match(view, /confirmedEvidenceCount/);
  assert.match(view, /No garantiza el contenido ni quién tiene el producto/);
  assert.match(view, /assets\.primaryImageUrl/);
  assert.match(view, /assets\.slots\.map/);
  for (const source of [page, view]) assert.doesNotMatch(source, /score \|\| 88|confirma el evento fisico|"Autenticidad"|ownership declarado|mintear/i);
  assert.match(walletCard, /0xa11ce00000000000000000000000000000000424/);
});
