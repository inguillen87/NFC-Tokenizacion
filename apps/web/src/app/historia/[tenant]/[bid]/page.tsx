import type { Metadata } from "next";
import { headers } from "next/headers";
import { productUrls } from "@product/config";
import { ProductJourneyUnavailable, ProductJourneyView } from "../../../../components/product-journey-view";
import { chooseJourneyLocale, parseJourneyResponse, type JourneyPayload } from "../../../../lib/product-journey";

export const metadata: Metadata = { title: "Historia del producto · nexID", robots: { index: false, follow: false } };

async function load(tenant: string, bid: string): Promise<JourneyPayload | null> {
  if (!/^[a-z0-9][a-z0-9._-]{0,119}$/.test(tenant) || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(bid)) return null;
  try {
    const url = new URL("/public/journey", productUrls.api);
    url.search = new URLSearchParams({ tenant, bid }).toString();
    const r = await fetch(url, { next: { revalidate: 300 }, redirect: "error", signal: AbortSignal.timeout(6500) });
    return r.ok ? parseJourneyResponse(await r.json(), tenant, bid) : null;
  } catch {
    return null;
  }
}

async function elabelPublished(tenant: string, bid: string) {
  try {
    const url = new URL("/public/e-label", productUrls.api);
    url.search = new URLSearchParams({ tenant, bid }).toString();
    const r = await fetch(url, { next: { revalidate: 300 }, redirect: "error", signal: AbortSignal.timeout(4000) });
    return r.ok;
  } catch {
    return false;
  }
}

export default async function ProductJourneyPage({ params, searchParams }: { params: Promise<{ tenant: string; bid: string }>; searchParams: Promise<{ lang?: string }> }) {
  const [{ tenant: rawTenant, bid: rawBid }, { lang }] = await Promise.all([params, searchParams]);
  const tenant = decodeURIComponent(rawTenant), bid = decodeURIComponent(rawBid);
  const acceptLanguage = (await headers()).get("accept-language");
  const [data, hasElabel] = await Promise.all([load(tenant, bid), elabelPublished(tenant, bid)]);
  if (!data) return <ProductJourneyUnavailable locale={chooseJourneyLocale(lang, acceptLanguage)} />;
  const locale = chooseJourneyLocale(lang, acceptLanguage, data.journey.lang);
  const base = `/historia/${encodeURIComponent(tenant)}/${encodeURIComponent(bid)}`;
  return <ProductJourneyView data={data} locale={locale} basePath={base} elabelPath={hasElabel ? `/e/${encodeURIComponent(tenant)}/${encodeURIComponent(bid)}` : null} />;
}
