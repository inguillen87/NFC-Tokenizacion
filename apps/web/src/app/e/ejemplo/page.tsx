import type { Metadata } from "next";
import { headers } from "next/headers";
import { WineElabelView } from "../../../components/wine-elabel-view";
import { SAMPLE_ELABEL, chooseElabelLocale } from "../../../lib/wine-elabel";

export const metadata: Metadata = { title: "Etiqueta electrónica de ejemplo · nexID", robots: { index: false, follow: false } };

export default async function SampleWineElabelPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const locale = chooseElabelLocale(lang, (await headers()).get("accept-language"));
  return <WineElabelView label={SAMPLE_ELABEL} locale={locale} basePath="/e/ejemplo" sample />;
}
