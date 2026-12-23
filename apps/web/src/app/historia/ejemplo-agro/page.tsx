import type { Metadata } from "next";
import { ProductJourneyView } from "../../../components/product-journey-view";
import { AGRO_JOURNEY_EXAMPLE } from "../../../lib/agro-journey-example";
import { chooseJourneyLocale } from "../../../lib/product-journey";

const title = "De la planta al lote, y de vuelta · Ejemplo nexID para agro";
const description = "Historia de ejemplo de un bidón: planta, depósito, transporte, campo y devolución del envase. Marca y datos ficticios.";
export const metadata: Metadata = { title, description, robots: { index: false, follow: false }, openGraph: { title, description, type: "article", siteName: "nexID" } };

export default async function AgroJourneyExamplePage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  return <ProductJourneyView data={AGRO_JOURNEY_EXAMPLE} locale={chooseJourneyLocale((await searchParams).lang, null, "es")} basePath="/historia/ejemplo-agro" elabelPath={null} />;
}
