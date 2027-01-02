import { countryName } from "./markets";

/** Idiomas de la etiqueta electrónica además del castellano, que es el original de la bodega. */
export const ELABEL_LANGUAGES = [
  ["en", "Inglés"], ["pt", "Portugués"], ["it", "Italiano"], ["fr", "Francés"], ["de", "Alemán"],
  ["nl", "Neerlandés"], ["sv", "Sueco"], ["da", "Danés"], ["fi", "Finés"], ["pl", "Polaco"],
] as const;
export type ElabelLanguage = (typeof ELABEL_LANGUAGES)[number][0];
export type ElabelTranslation = { ingredients: string; allergens: string };

/**
 * Idiomas oficiales que entiende quien compra en cada país de la UE. Un grupo interno alcanza con uno; el Reglamento
 * (UE) 1169/2011 pide una lengua fácilmente comprensible en el país donde se vende.
 */
const COUNTRY_LANGUAGES: Readonly<Record<string, readonly string[]>> = {
  AT: ["de"], BE: ["nl", "fr", "de"], BG: ["bg"], CY: ["el"], CZ: ["cs"], DE: ["de"], DK: ["da"], EE: ["et"], ES: ["es"], FI: ["fi", "sv"], FR: ["fr"], GR: ["el"], HR: ["hr"],
  HU: ["hu"], IE: ["en"], IT: ["it"], LT: ["lt"], LU: ["fr", "de"], LV: ["lv"], MT: ["en"], NL: ["nl"], PL: ["pl"], PT: ["pt"], RO: ["ro"], SE: ["sv"], SI: ["sl"], SK: ["sk"],
};
const OTHER_LANGUAGES: Readonly<Record<string, string>> = { bg: "búlgaro", el: "griego", cs: "checo", et: "estonio", hr: "croata", hu: "húngaro", lt: "lituano", lv: "letón", ro: "rumano", sl: "esloveno", sk: "eslovaco" };

export type MarketLanguages = {
  /** Falta escribirlo y la etiqueta lo admite. */
  missing: { code: ElabelLanguage; name: string; countries: string[] }[];
  /** La etiqueta todavía no tiene ese idioma: se dice, no se disimula. */
  unsupported: { name: string; countries: string[] }[];
  inUnion: boolean;
};

export function marketLanguages(targets: readonly string[], filled: readonly string[]): MarketLanguages {
  const needed = new Map<string, string[]>();
  for (const country of targets) for (const language of COUNTRY_LANGUAGES[country] ?? []) needed.set(language, [...(needed.get(language) ?? []), countryName(country)]);
  const missing: MarketLanguages["missing"] = [];
  const unsupported: MarketLanguages["unsupported"] = [];
  for (const [language, countries] of needed) {
    if (language === "es" || filled.includes(language)) continue;
    const known = ELABEL_LANGUAGES.find(([code]) => code === language);
    if (known) missing.push({ code: known[0], name: known[1].toLowerCase(), countries });
    else unsupported.push({ name: OTHER_LANGUAGES[language] ?? language, countries });
  }
  return { missing, unsupported, inUnion: targets.some((country) => country in COUNTRY_LANGUAGES) };
}

/** Orden de las traducciones: en, pt, it, fr, de, nl, sv, da, fi, pl. Un hueco queda para que lo escriba una persona. */
const GLOSSARY: ReadonlyArray<readonly [string[], readonly (string | null)[]]> = [
  [["uvas", "uva"], ["grapes", "uvas", "uve", "raisins", "Trauben", "druiven", "druvor", "druer", "viinirypäleet", "winogrona"]],
  [["mosto de uva concentrado", "mosto concentrado"], ["concentrated grape must", "mosto de uvas concentrado", "mosto di uve concentrato", "moût de raisins concentré", "konzentrierter Traubenmost", "geconcentreerde druivenmost", "koncentrerad druvmust", "koncentreret druemost", null, "zagęszczony moszcz gronowy"]],
  [["sacarosa"], ["sucrose", "sacarose", "saccarosio", "saccharose", "Saccharose", "sacharose", "sackaros", "saccharose", "sakkaroosi", "sacharoza"]],
  [["conservante", "conservantes", "conservador"], ["preservative", "conservante", "conservante", "conservateur", "Konservierungsstoff", "conserveermiddel", "konserveringsmedel", "konserveringsmiddel", "säilöntäaine", "substancja konserwująca"]],
  [["antioxidante", "antioxidantes"], ["antioxidant", "antioxidante", "antiossidante", "antioxydant", "Antioxidationsmittel", "antioxidant", "antioxidationsmedel", null, "hapettumisenestoaine", "przeciwutleniacz"]],
  [["regulador de acidez", "regulador de la acidez", "corrector de acidez"], ["acidity regulator", "regulador de acidez", "correttore di acidità", "correcteur d'acidité", "Säureregulator", "zuurteregelaar", "surhetsreglerande medel", "surhedsregulerende middel", "happamuudensäätöaine", "regulator kwasowości"]],
  [["estabilizador", "estabilizante"], ["stabiliser", "estabilizador", "stabilizzante", "stabilisant", "Stabilisator", "stabilisator", "stabiliseringsmedel", "stabilisator", "stabilointiaine", "stabilizator"]],
  [["sulfitos", "sulfito"], ["sulphites", "sulfitos", "solfiti", "sulfites", "Sulfite", "sulfieten", "sulfiter", "sulfitter", "sulfiitit", "siarczyny"]],
  [["dióxido de azufre", "anhídrido sulfuroso"], ["sulphur dioxide", "dióxido de enxofre", "anidride solforosa", "dioxyde de soufre", "Schwefeldioxid", "zwaveldioxide", "svaveldioxid", "svovldioxid", "rikkidioksidi", "dwutlenek siarki"]],
  [["ácido tartárico"], ["tartaric acid", "ácido tartárico", "acido tartarico", "acide tartrique", "Weinsäure", "wijnsteenzuur", "vinsyra", "vinsyre", "viinihappo", "kwas winowy"]],
  [["ácido málico"], ["malic acid", "ácido málico", "acido malico", "acide malique", "Äpfelsäure", "appelzuur", "äppelsyra", "æblesyre", "omenahappo", "kwas jabłkowy"]],
  [["ácido láctico"], ["lactic acid", "ácido láctico", "acido lattico", "acide lactique", "Milchsäure", "melkzuur", "mjölksyra", "mælkesyre", "maitohappo", "kwas mlekowy"]],
  [["ácido cítrico"], ["citric acid", "ácido cítrico", "acido citrico", "acide citrique", "Citronensäure", "citroenzuur", "citronsyra", "citronsyre", "sitruunahappo", "kwas cytrynowy"]],
  [["ácido ascórbico"], ["ascorbic acid", "ácido ascórbico", "acido ascorbico", "acide ascorbique", "Ascorbinsäure", "ascorbinezuur", "askorbinsyra", "ascorbinsyre", "askorbiinihappo", "kwas askorbinowy"]],
  [["ácido metatartárico"], ["metatartaric acid", "ácido metatartárico", "acido metatartarico", "acide métatartrique", "Metaweinsäure", "metawijnsteenzuur", "metavinsyra", "metavinsyre", "metaviinihappo", "kwas metawinowy"]],
  [["goma arábiga"], ["gum arabic", "goma arábica", "gomma arabica", "gomme arabique", "Gummi arabicum", "arabische gom", "gummi arabicum", "gummi arabicum", "arabikumi", "guma arabska"]],
  [["sorbato de potasio"], ["potassium sorbate", "sorbato de potássio", "sorbato di potassio", "sorbate de potassium", "Kaliumsorbat", "kaliumsorbaat", "kaliumsorbat", "kaliumsorbat", "kaliumsorbaatti", "sorbinian potasu"]],
  [["huevo", "huevos"], ["egg", "ovo", "uovo", "œuf", "Ei", "ei", "ägg", "æg", "kananmuna", "jaja"]],
  [["leche"], ["milk", "leite", "latte", "lait", "Milch", "melk", "mjölk", "mælk", "maito", "mleko"]],
];
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();
const TERMS = new Map(GLOSSARY.flatMap(([names, words]) => names.map((name) => [fold(name), words] as const)));
const capital = (value: string) => value.charAt(0).toLocaleUpperCase() + value.slice(1);

function term(value: string, index: number): string | null {
  return TERMS.get(fold(value))?.[index] ?? null;
}

/** Traduce una línea «función: sustancia, sustancia». Devuelve null si alguna parte no está en el glosario: no se adivina. */
export function translateIngredient(line: string, language: ElabelLanguage): string | null {
  const index = ELABEL_LANGUAGES.findIndex(([code]) => code === language);
  const [head, ...rest] = line.split(":");
  const words = (text: string) => text.split(/,|\sy\s/).map((item) => item.trim()).filter(Boolean).map((item) => term(item, index));
  const first = words(head);
  const second = rest.length ? words(rest.join(":")) : [];
  if (!first.length || [...first, ...second].includes(null)) return null;
  const text = `${first.join(", ")}${second.length ? `${language === "fr" ? " " : ""}: ${second.join(", ")}` : ""}`;
  return /^\p{Lu}/u.test(line.trim()) ? capital(text) : text;
}

/** Completa los idiomas vacíos. Nunca pisa lo que ya escribió una persona ni deja un idioma a medias. */
export function completeTranslations(ingredients: readonly string[], allergens: readonly string[], current: Readonly<Record<ElabelLanguage, ElabelTranslation>>) {
  const next = { ...current } as Record<ElabelLanguage, ElabelTranslation>;
  const completed: ElabelLanguage[] = [];
  const unknown = new Set<string>();
  for (const [language] of ELABEL_LANGUAGES) {
    if (current[language].ingredients.trim()) continue;
    const lines = ingredients.map((line) => translateIngredient(line, language));
    const names = allergens.map((name) => translateIngredient(name, language));
    lines.forEach((line, index) => { if (line === null) unknown.add(ingredients[index]); });
    names.forEach((name, index) => { if (name === null) unknown.add(allergens[index]); });
    if (!lines.length || lines.includes(null) || names.includes(null)) continue;
    next[language] = { ingredients: lines.join("\n"), allergens: names.join(", ") };
    completed.push(language);
  }
  return { translations: next, completed, unknown: [...unknown] };
}
