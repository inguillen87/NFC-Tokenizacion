import type { Metadata } from "next";
import { headers } from "next/headers";
import { productUrls } from "@product/config";
import { WineElabelUnavailable, WineElabelView } from "../../../../components/wine-elabel-view";
import { chooseElabelLocale, parseElabelResponse, type WineElabel } from "../../../../lib/wine-elabel";

export const metadata: Metadata = { title: "Etiqueta electrónica · nexID", robots: { index: false, follow: false } };

async function loadLabel(tenant: string, bid: string): Promise<WineElabel | null> {
  if (!/^[a-z0-9][a-z0-9._-]{0,119}$/.test(tenant) || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(bid)) return null;
  try {
    const url = new URL("/public/e-label", productUrls.api);
    url.search = new URLSearchParams({ tenant, bid }).toString();
    const r = await fetch(url, { next: { revalidate: 300 }, redirect: "error", signal: AbortSignal.timeout(6500) });
    if (!r.ok) return null;
    return parseElabelResponse(await r.json(), tenant, bid);
  } catch {
    return null;
  }
}

export default async function WineElabelPage({ params, searchParams }: { params: Promise<{ tenant: string; bid: string }>; searchParams: Promise<{ lang?: string }> }) {
  const [{ tenant, bid }, { lang }] = await Promise.all([params, searchParams]);
  const label = await loadLabel(decodeURIComponent(tenant), decodeURIComponent(bid));
  const acceptLanguage = (await headers()).get("accept-language");
  const locale = chooseElabelLocale(lang, acceptLanguage, label?.defaultLocale ?? "es");
  if (!label) return <WineElabelUnavailable locale={locale} />;
  return <WineElabelView label={label} locale={locale} basePath={`/e/${encodeURIComponent(tenant)}/${encodeURIComponent(bid)}`} />;
}
