/**
 * Idioma del pasaporte cuando se llega por un tap físico.
 *
 * El enlace del tap trae un `lang` calculado por el país de la IP. Las redes móviles suelen salir
 * a internet por otro país (un teléfono en Mendoza puede figurar en São Paulo), así que ese dato
 * no alcanza para elegir idioma. Para un tap manda, en este orden: el idioma que la persona eligió
 * antes, el idioma configurado en su teléfono y recién después el país de la IP.
 * Fuera del tap (demos, enlaces con `lang` explícito) el parámetro se respeta tal cual.
 */
export type TapLanguage = "es-AR" | "pt-BR" | "en";

const SUPPORTED: readonly TapLanguage[] = ["es-AR", "pt-BR", "en"];

export function primaryBrowserLanguage(acceptLanguage: string | null | undefined): TapLanguage | null {
  const ranked = String(acceptLanguage || "")
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), weight: Number.isFinite(weight) ? weight : 0, index };
    })
    .filter((entry) => entry.tag && entry.tag !== "*" && entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (base === "es") return "es-AR";
    if (base === "pt") return "pt-BR";
    if (base === "en") return "en";
  }
  return null;
}

export function preferTapLanguage(input: {
  lang: string | null | undefined;
  source: string | null | undefined;
  savedLocale: string | null | undefined;
  acceptLanguage: string | null | undefined;
}): string | null {
  const lang = input.lang || null;
  if (input.source !== "nfc") return lang;
  const saved = SUPPORTED.find((locale) => locale === input.savedLocale);
  return saved || primaryBrowserLanguage(input.acceptLanguage) || lang;
}
