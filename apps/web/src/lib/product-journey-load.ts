import { productUrls } from "@product/config";
import { parseJourneyResponse, type JourneyPayload } from "./product-journey";

/** Lee la historia publicada de un lote desde la API pública. Compartido por la página, sus metadatos y su imagen para compartir. */
export async function loadPublicJourney(tenant: string, bid: string): Promise<JourneyPayload | null> {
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

/** Texto corto para la vista previa al compartir el enlace (WhatsApp, redes). */
export function journeyShareText(data: JourneyPayload) {
  const product = [data.product.name, data.product.vintage].filter(Boolean).join(" · ");
  const title = data.journey.title || product || data.tenantName;
  const n = data.journey.stages.length;
  const by: Record<string, string> = {
    es: `${data.tenantName}${product ? ` · ${product}` : ""}. ${n} etapas con lugares, fechas y lecturas de sensores.`,
    en: `${data.tenantName}${product ? ` · ${product}` : ""}. ${n} stages with places, dates and sensor readings.`,
    pt: `${data.tenantName}${product ? ` · ${product}` : ""}. ${n} etapas com lugares, datas e leituras de sensores.`,
  };
  return { title: `${title} · ${data.tenantName}`.slice(0, 110), description: (by[data.journey.lang] || by.es).slice(0, 200) };
}
