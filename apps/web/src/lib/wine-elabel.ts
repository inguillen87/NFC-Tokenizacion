// Etiqueta electrónica de vino: textos de la página, elección de idioma y lectura segura de la API.
// La página no registra visitas: no hay asistente, analítica ni escritura de cookies.

export const ELABEL_LOCALES = ["es", "en", "pt", "it", "fr", "de", "nl", "sv", "da", "fi", "pl"] as const;
export type ElabelLocale = (typeof ELABEL_LOCALES)[number];
export const NUTRIENTS = ["energy", "fat", "saturates", "carbohydrate", "sugars", "protein", "salt"] as const;
export type Nutrient = (typeof NUTRIENTS)[number];

export type ElabelTexts = { ingredients: string[]; allergens: string[] };
export type WineElabel = {
  productName: string;
  producer: string | null;
  vintage: string | null;
  alcoholPct: number | null;
  netVolume: string | null;
  defaultLocale: ElabelLocale;
  texts: Partial<Record<ElabelLocale, ElabelTexts>>;
  nutrition: Record<"energyKj" | "energyKcal" | "fat" | "saturates" | "carbohydrate" | "sugars" | "protein" | "salt", number | null>;
  negligibleFatProteinSalt: boolean;
  updatedAt: string | null;
};

type Copy = {
  language: string;
  eyebrow: string;
  ingredients: string;
  allergens: string;
  nutrition: string;
  per100: string;
  rows: Record<Nutrient, string>;
  negligible: string;
  alcohol: string;
  volume: string;
  vintage: string;
  declared: string;
  privacy: string;
  translationMissing: string;
  sample: string;
  notFoundTitle: string;
  notFoundBody: string;
};

export const ELABEL_COPY: Record<ElabelLocale, Copy> = {
  es: {
    language: "Español", eyebrow: "Etiqueta electrónica", ingredients: "Ingredientes", allergens: "Alérgenos", nutrition: "Información nutricional", per100: "por 100 ml",
    rows: { energy: "Valor energético", fat: "Grasas", saturates: "de las cuales saturadas", carbohydrate: "Hidratos de carbono", sugars: "de los cuales azúcares", protein: "Proteínas", salt: "Sal" },
    negligible: "Contiene cantidades insignificantes de grasas, grasas saturadas, proteínas y sal.", alcohol: "Alcohol", volume: "Contenido", vintage: "Cosecha",
    declared: "Información declarada por el productor.", privacy: "Esta página no registra visitas ni identifica a quien la consulta.",
    translationMissing: "Los ingredientes están disponibles en otro idioma.", sample: "Ejemplo ilustrativo: los valores no corresponden a un vino real.",
    notFoundTitle: "Etiqueta no disponible", notFoundBody: "El productor todavía no publicó la información de este vino.",
  },
  en: {
    language: "English", eyebrow: "Electronic label", ingredients: "Ingredients", allergens: "Allergens", nutrition: "Nutrition declaration", per100: "per 100 ml",
    rows: { energy: "Energy", fat: "Fat", saturates: "of which saturates", carbohydrate: "Carbohydrate", sugars: "of which sugars", protein: "Protein", salt: "Salt" },
    negligible: "Contains negligible amounts of fat, saturates, protein and salt.", alcohol: "Alcohol", volume: "Net volume", vintage: "Vintage",
    declared: "Information declared by the producer.", privacy: "This page does not record visits or identify who views it.",
    translationMissing: "Ingredients are available in another language.", sample: "Illustrative example: values do not belong to a real wine.",
    notFoundTitle: "Label not available", notFoundBody: "The producer has not published this wine's information yet.",
  },
  pt: {
    language: "Português", eyebrow: "Rótulo eletrónico", ingredients: "Ingredientes", allergens: "Alergénios", nutrition: "Declaração nutricional", per100: "por 100 ml",
    rows: { energy: "Energia", fat: "Lípidos", saturates: "dos quais saturados", carbohydrate: "Hidratos de carbono", sugars: "dos quais açúcares", protein: "Proteínas", salt: "Sal" },
    negligible: "Contém quantidades negligenciáveis de lípidos, ácidos gordos saturados, proteínas e sal.", alcohol: "Álcool", volume: "Volume", vintage: "Colheita",
    declared: "Informação declarada pelo produtor.", privacy: "Esta página não regista visitas nem identifica quem a consulta.",
    translationMissing: "Os ingredientes estão disponíveis noutro idioma.", sample: "Exemplo ilustrativo: os valores não correspondem a um vinho real.",
    notFoundTitle: "Rótulo indisponível", notFoundBody: "O produtor ainda não publicou a informação deste vinho.",
  },
  it: {
    language: "Italiano", eyebrow: "Etichetta elettronica", ingredients: "Ingredienti", allergens: "Allergeni", nutrition: "Dichiarazione nutrizionale", per100: "per 100 ml",
    rows: { energy: "Energia", fat: "Grassi", saturates: "di cui acidi grassi saturi", carbohydrate: "Carboidrati", sugars: "di cui zuccheri", protein: "Proteine", salt: "Sale" },
    negligible: "Contiene quantità trascurabili di grassi, acidi grassi saturi, proteine e sale.", alcohol: "Alcol", volume: "Volume", vintage: "Annata",
    declared: "Informazioni dichiarate dal produttore.", privacy: "Questa página non registra le visite né identifica chi la consulta.",
    translationMissing: "Gli ingredienti sono disponibili in un'altra lingua.", sample: "Esempio illustrativo: i valori non appartengono a un vino reale.",
    notFoundTitle: "Etichetta non disponibile", notFoundBody: "Il produttore non ha ancora pubblicato le informazioni di questo vino.",
  },
  fr: {
    language: "Français", eyebrow: "Étiquette électronique", ingredients: "Ingrédients", allergens: "Allergènes", nutrition: "Déclaration nutritionnelle", per100: "pour 100 ml",
    rows: { energy: "Énergie", fat: "Matières grasses", saturates: "dont acides gras saturés", carbohydrate: "Glucides", sugars: "dont sucres", protein: "Protéines", salt: "Sel" },
    negligible: "Contient des quantités négligeables de matières grasses, d'acides gras saturés, de protéines et de sel.", alcohol: "Alcool", volume: "Volume", vintage: "Millésime",
    declared: "Informations déclarées par le producteur.", privacy: "Cette page n'enregistre pas les visites et n'identifie pas qui la consulte.",
    translationMissing: "Les ingrédients sont disponibles dans une autre langue.", sample: "Exemple illustratif : les valeurs ne correspondent pas à un vin réel.",
    notFoundTitle: "Étiquette indisponible", notFoundBody: "Le producteur n'a pas encore publié les informations de ce vin.",
  },
  de: {
    language: "Deutsch", eyebrow: "Elektronisches Etikett", ingredients: "Zutaten", allergens: "Allergene", nutrition: "Nährwertdeklaration", per100: "pro 100 ml",
    rows: { energy: "Brennwert", fat: "Fett", saturates: "davon gesättigte Fettsäuren", carbohydrate: "Kohlenhydrate", sugars: "davon Zucker", protein: "Eiweiß", salt: "Salz" },
    negligible: "Enthält geringfügige Mengen von Fett, gesättigten Fettsäuren, Eiweiß und Salz.", alcohol: "Alkohol", volume: "Nennvolumen", vintage: "Jahrgang",
    declared: "Vom Erzeuger angegebene Informationen.", privacy: "Diese Seite speichert keine Besuche und identifiziert niemanden.",
    translationMissing: "Die Zutaten sind in einer anderen Sprache verfügbar.", sample: "Illustratives Beispiel: Die Werte gehören zu keinem echten Wein.",
    notFoundTitle: "Etikett nicht verfügbar", notFoundBody: "Der Erzeuger hat die Angaben zu diesem Wein noch nicht veröffentlicht.",
  },
  nl: {
    language: "Nederlands", eyebrow: "Elektronisch etiket", ingredients: "Ingrediënten", allergens: "Allergenen", nutrition: "Voedingswaardevermelding", per100: "per 100 ml",
    rows: { energy: "Energie", fat: "Vetten", saturates: "waarvan verzadigde vetzuren", carbohydrate: "Koolhydraten", sugars: "waarvan suikers", protein: "Eiwitten", salt: "Zout" },
    negligible: "Bevat te verwaarlozen hoeveelheden vetten, verzadigde vetzuren, eiwitten en zout.", alcohol: "Alcohol", volume: "Inhoud", vintage: "Oogstjaar",
    declared: "Informatie opgegeven door de producent.", privacy: "Deze pagina registreert geen bezoeken en identificeert niemand.",
    translationMissing: "De ingrediënten zijn beschikbaar in een andere taal.", sample: "Illustratief voorbeeld: de waarden horen niet bij een echte wijn.",
    notFoundTitle: "Etiket niet beschikbaar", notFoundBody: "De producent heeft de informatie over deze wijn nog niet gepubliceerd.",
  },
  sv: {
    language: "Svenska", eyebrow: "Elektronisk etikett", ingredients: "Ingredienser", allergens: "Allergener", nutrition: "Näringsdeklaration", per100: "per 100 ml",
    rows: { energy: "Energi", fat: "Fett", saturates: "varav mättat fett", carbohydrate: "Kolhydrat", sugars: "varav sockerarter", protein: "Protein", salt: "Salt" },
    negligible: "Innehåller försumbara mängder fett, mättat fett, protein och salt.", alcohol: "Alkohol", volume: "Nettovolym", vintage: "Årgång",
    declared: "Uppgifterna lämnas av producenten.", privacy: "Den här sidan registrerar inte besök och identifierar ingen.",
    translationMissing: "Ingredienserna finns på ett annat språk.", sample: "Illustrativt exempel: värdena hör inte till ett verkligt vin.",
    notFoundTitle: "Etiketten är inte tillgänglig", notFoundBody: "Producenten har ännu inte publicerat informationen om detta vin.",
  },
  da: {
    language: "Dansk", eyebrow: "Elektronisk etiket", ingredients: "Ingredienser", allergens: "Allergener", nutrition: "Næringsdeklaration", per100: "pr. 100 ml",
    rows: { energy: "Energi", fat: "Fedt", saturates: "heraf mættede fedtsyrer", carbohydrate: "Kulhydrat", sugars: "heraf sukkerarter", protein: "Protein", salt: "Salt" },
    negligible: "Indeholder ubetydelige mængder fedt, mættede fedtsyrer, protein og salt.", alcohol: "Alkohol", volume: "Indhold", vintage: "Årgang",
    declared: "Oplysninger angivet af producenten.", privacy: "Denne side registrerer ikke besøg og identificerer ingen.",
    translationMissing: "Ingredienserne findes på et andet sprog.", sample: "Illustrativt eksempel: værdierne hører ikke til en rigtig vin.",
    notFoundTitle: "Etiketten er ikke tilgængelig", notFoundBody: "Producenten har endnu ikke offentliggjort oplysningerne om denne vin.",
  },
  fi: {
    language: "Suomi", eyebrow: "Sähköinen etiketti", ingredients: "Ainesosat", allergens: "Allergeenit", nutrition: "Ravintosisältö", per100: "100 ml:ssa",
    rows: { energy: "Energia", fat: "Rasva", saturates: "josta tyydyttynyttä", carbohydrate: "Hiilihydraatti", sugars: "josta sokereita", protein: "Proteiini", salt: "Suola" },
    negligible: "Sisältää merkityksettömiä määriä rasvaa, tyydyttynyttä rasvaa, proteiinia ja suolaa.", alcohol: "Alkoholi", volume: "Sisältö", vintage: "Vuosikerta",
    declared: "Tiedot ovat tuottajan ilmoittamia.", privacy: "Tämä sivu ei tallenna käyntejä eikä tunnista kävijöitä.",
    translationMissing: "Ainesosat ovat saatavilla toisella kielellä.", sample: "Havainnollistava esimerkki: arvot eivät kuulu todelliselle viinille.",
    notFoundTitle: "Etiketti ei ole saatavilla", notFoundBody: "Tuottaja ei ole vielä julkaissut tämän viinin tietoja.",
  },
  pl: {
    language: "Polski", eyebrow: "Etykieta elektroniczna", ingredients: "Składniki", allergens: "Alergeny", nutrition: "Informacja o wartości odżywczej", per100: "na 100 ml",
    rows: { energy: "Wartość energetyczna", fat: "Tłuszcz", saturates: "w tym kwasy tłuszczowe nasycone", carbohydrate: "Węglowodany", sugars: "w tym cukry", protein: "Białko", salt: "Sól" },
    negligible: "Zawiera znikome ilości tłuszczu, kwasów tłuszczowych nasyconych, białka i soli.", alcohol: "Alkohol", volume: "Objętość", vintage: "Rocznik",
    declared: "Informacje podane przez producenta.", privacy: "Ta strona nie rejestruje odwiedzin ani nie identyfikuje osób, które ją przeglądają.",
    translationMissing: "Składniki są dostępne w innym języku.", sample: "Przykład poglądowy: wartości nie dotyczą prawdziwego wina.",
    notFoundTitle: "Etykieta niedostępna", notFoundBody: "Producent nie opublikował jeszcze informacji o tym winie.",
  },
};

export function isElabelLocale(value: unknown): value is ElabelLocale {
  return typeof value === "string" && (ELABEL_LOCALES as readonly string[]).includes(value);
}

/** ?lang= gana; si no, el primer idioma del navegador que soportemos; si no, el de la bodega. */
export function chooseElabelLocale(query: string | null | undefined, acceptLanguage: string | null | undefined, fallback: ElabelLocale = "es"): ElabelLocale {
  if (isElabelLocale(query)) return query;
  for (const part of String(acceptLanguage || "").split(",")) {
    const code = part.split(";")[0].trim().slice(0, 2).toLowerCase();
    if (isElabelLocale(code)) return code;
  }
  return fallback;
}

/**
 * El pasaporte habla tres idiomas y la etiqueta, once. Si el teléfono está en uno que sólo tiene la etiqueta (neerlandés,
 * alemán…), se abre en ese; si no, en el que la persona viene usando.
 */
export function elabelLinkLocale(passportLocale: string, phoneLanguages: readonly string[] = []): ElabelLocale {
  const phone = String(phoneLanguages[0] ?? "").slice(0, 2).toLowerCase();
  if (isElabelLocale(phone) && !["es", "en", "pt"].includes(phone)) return phone;
  return passportLocale === "en" ? "en" : passportLocale === "pt-BR" ? "pt" : "es";
}

export function textsFor(label: WineElabel, locale: ElabelLocale): { texts: ElabelTexts; translated: boolean } {
  const exact = label.texts[locale];
  if (exact) return { texts: exact, translated: true };
  return { texts: label.texts[label.defaultLocale] ?? { ingredients: [], allergens: [] }, translated: false };
}

/** Marca en negrita las palabras de alérgenos dentro de cada ingrediente. */
export function highlightAllergens(ingredient: string, allergens: string[]): Array<{ text: string; allergen: boolean }> {
  const words = allergens.map((a) => a.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!words.length) return [{ text: ingredient, allergen: false }];
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const parts = ingredient.split(new RegExp(`(${escaped.join("|")})`, "giu"));
  return parts.filter((part) => part !== "").map((part) => ({ text: part, allergen: words.some((w) => w.toLocaleLowerCase() === part.toLocaleLowerCase()) }));
}

export function formatAmount(value: number | null, locale: ElabelLocale, unit = "g") {
  if (value === null) return "—";
  const tag = locale === "en" ? "en-GB" : locale === "pt" ? "pt-PT" : locale;
  return `${new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(value)} ${unit}`;
}

export function parseElabelResponse(body: unknown, tenant: string, bid: string): WineElabel | null {
  if (!body || typeof body !== "object") return null;
  const r = body as Record<string, any>;
  if (r.ok !== true || r.protocol !== "nexid.wine-elabel.v1" || r.scope?.tenant !== tenant || r.scope?.bid !== bid || r.recordsVisits !== false) return null;
  const label = r.label as WineElabel | undefined;
  if (!label || typeof label.productName !== "string" || !isElabelLocale(label.defaultLocale) || !label.texts?.[label.defaultLocale]) return null;
  if (typeof label.nutrition?.energyKj !== "number") return null;
  return label;
}

export const SAMPLE_ELABEL: WineElabel = {
  productName: "Malbec de ejemplo",
  producer: "Bodega de ejemplo",
  vintage: "2023",
  alcoholPct: 13.5,
  netVolume: "750 ml",
  defaultLocale: "es",
  texts: {
    es: { ingredients: ["Uvas", "conservante: sulfitos", "regulador de acidez: ácido tartárico"], allergens: ["sulfitos"] },
    en: { ingredients: ["Grapes", "preservative: sulphites", "acidity regulator: tartaric acid"], allergens: ["sulphites"] },
    pt: { ingredients: ["Uvas", "conservante: sulfitos", "regulador de acidez: ácido tartárico"], allergens: ["sulfitos"] },
    it: { ingredients: ["Uve", "conservante: solfiti", "correttore di acidità: acido tartarico"], allergens: ["solfiti"] },
    fr: { ingredients: ["Raisins", "conservateur : sulfites", "correcteur d'acidité : acide tartrique"], allergens: ["sulfites"] },
    de: { ingredients: ["Trauben", "Konservierungsstoff: Sulfite", "Säureregulator: Weinsäure"], allergens: ["Sulfite"] },
    nl: { ingredients: ["Druiven", "conserveermiddel: sulfieten", "zuurteregelaar: wijnsteenzuur"], allergens: ["sulfieten"] },
    sv: { ingredients: ["Druvor", "konserveringsmedel: sulfiter", "surhetsreglerande medel: vinsyra"], allergens: ["sulfiter"] },
    da: { ingredients: ["Druer", "konserveringsmiddel: sulfitter", "surhedsregulerende middel: vinsyre"], allergens: ["sulfitter"] },
    fi: { ingredients: ["Viinirypäleet", "säilöntäaine: sulfiitit", "happamuudensäätöaine: viinihappo"], allergens: ["sulfiitit"] },
    pl: { ingredients: ["Winogrona", "substancja konserwująca: siarczyny", "regulator kwasowości: kwas winowy"], allergens: ["siarczyny"] },
  },
  nutrition: { energyKj: 345, energyKcal: 82, fat: 0, saturates: 0, carbohydrate: 2.4, sugars: 0.5, protein: 0, salt: 0 },
  negligibleFatProteinSalt: true,
  updatedAt: null,
};

/** Texto para la vista previa del enlace: identifica el producto y qué contiene la página, sin mensajes comerciales. */
export function elabelShareText(label: WineElabel) {
  const product = [label.productName, label.vintage].filter(Boolean).join(" ");
  const what: Record<string, [string, string]> = {
    en: ["Ingredients and nutrition", "Ingredient list, allergens and nutrition declaration"], pt: ["Ingredientes e informação nutricional", "Lista de ingredientes, alergénios e declaração nutricional"],
    fr: ["Ingrédients et valeurs nutritionnelles", "Liste des ingrédients, allergènes et déclaration nutritionnelle"], de: ["Zutaten und Nährwerte", "Zutatenverzeichnis, Allergene und Nährwertdeklaration"],
    it: ["Ingredienti e valori nutrizionali", "Elenco degli ingredienti, allergeni e dichiarazione nutrizionale"],
    nl: ["Ingrediënten en voedingswaarde", "Lijst van ingrediënten, allergenen en voedingswaardevermelding"], sv: ["Ingredienser och näringsvärde", "Ingrediensförteckning, allergener och näringsdeklaration"],
    da: ["Ingredienser og næringsindhold", "Ingrediensliste, allergener og næringsdeklaration"], fi: ["Ainesosat ja ravintosisältö", "Ainesosaluettelo, allergeenit ja ravintosisältö"],
    pl: ["Składniki i wartość odżywcza", "Wykaz składników, alergeny i informacja o wartości odżywczej"],
  };
  const [short, long] = what[label.defaultLocale] ?? ["Ingredientes e información nutricional", "Lista de ingredientes, alérgenos y declaración nutricional"];
  return { title: `${product} · ${short}`.slice(0, 110), description: `${long}${label.producer ? ` · ${label.producer}` : ""}`.slice(0, 200) };
}
