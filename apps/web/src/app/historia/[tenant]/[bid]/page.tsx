import type { Metadata } from "next";
import { headers } from "next/headers";
import { productUrls } from "@product/config";
import { ProductJourneyUnavailable, ProductJourneyView } from "../../../../components/product-journey-view";
import { chooseJourneyLocale } from "../../../../lib/product-journey";
import { journeyShareText, loadPublicJourney } from "../../../../lib/product-journey-load";

// Metadatos por lote para que el enlace compartido muestre título e imagen propios. Sigue sin indexarse en buscadores.
export async function generateMetadata({ params }: { params: Promise<{ tenant: string; bid: string }> }): Promise<Metadata> {
  const { tenant, bid } = await params;
  const data = await loadPublicJourney(decodeURIComponent(tenant), decodeURIComponent(bid));
  const robots = { index: false, follow: false };
  if (!data) return { title: "Historia del producto · nexID", robots };
  const share = journeyShareText(data);
  return { title: share.title, description: share.description, robots, openGraph: { title: share.title, description: share.description, type: "article", siteName: "nexID" }, twitter: { card: "summary_large_image", title: share.title, description: share.description } };
}

const load = loadPublicJourney;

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
