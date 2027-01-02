// Etiqueta electrónica de vino (ingredientes y declaración nutricional).
// Los datos los declara la bodega en batches.sdm_config.sun.elabel; nexID solo los publica
// cuando published === true. Esta ruta no registra lecturas ni identifica a quien la consulta.

export const WINE_ELABEL_PROTOCOL = "nexid.wine-elabel.v1" as const;
export const WINE_ELABEL_LOCALES = ["es", "en", "pt", "it", "fr", "de", "nl", "sv", "da", "fi", "pl"] as const;
export type WineElabelLocale = (typeof WINE_ELABEL_LOCALES)[number];

export const WINE_NUTRIENT_KEYS = ["energyKj", "energyKcal", "fat", "saturates", "carbohydrate", "sugars", "protein", "salt"] as const;
export type WineNutrientKey = (typeof WINE_NUTRIENT_KEYS)[number];

export type WineElabelTexts = { ingredients: string[]; allergens: string[] };

export type WineElabel = {
  productName: string;
  producer: string | null;
  vintage: string | null;
  alcoholPct: number | null;
  netVolume: string | null;
  defaultLocale: WineElabelLocale;
  texts: Partial<Record<WineElabelLocale, WineElabelTexts>>;
  nutrition: Record<WineNutrientKey, number | null>;
  /** "Contiene cantidades insignificantes de grasas, grasas saturadas, proteínas y sal". */
  negligibleFatProteinSalt: boolean;
  updatedAt: string | null;
};

export class WineElabelError extends Error {
  constructor(public reason: string, public status: number) {
    super(reason);
  }
}

const TENANT_RE = /^[a-z0-9][a-z0-9._-]{0,119}$/;
const BID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/;

function text(value: unknown, max = 160): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const clean = String(value).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return clean ? clean.slice(0, max) : null;
}

function textList(value: unknown, maxItems = 40): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => text(item, 120)).filter((item): item is string => Boolean(item)).slice(0, maxItems);
}

function amount(value: unknown, max: number): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value.replace(",", ".")) : NaN;
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  return Math.round(n * 100) / 100;
}

function isLocale(value: unknown): value is WineElabelLocale {
  return typeof value === "string" && (WINE_ELABEL_LOCALES as readonly string[]).includes(value);
}

/** Valida y limpia lo que la bodega cargó. Devuelve null si no está publicada o falta lo mínimo. */
export function normalizeWineElabel(raw: unknown, fallback: { productName?: unknown; producer?: unknown; vintage?: unknown; alcohol?: unknown; bottle?: unknown } = {}): WineElabel | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  if (source.published !== true) return null;

  const defaultLocale: WineElabelLocale = isLocale(source.defaultLocale) ? source.defaultLocale : "es";
  const texts: Partial<Record<WineElabelLocale, WineElabelTexts>> = {};
  const base: WineElabelTexts = { ingredients: textList(source.ingredients), allergens: textList(source.allergens, 14) };
  if (base.ingredients.length) texts[defaultLocale] = base;
  const translations = source.translations && typeof source.translations === "object" ? (source.translations as Record<string, unknown>) : {};
  for (const [locale, value] of Object.entries(translations)) {
    if (!isLocale(locale) || !value || typeof value !== "object") continue;
    const entry = value as Record<string, unknown>;
    const ingredients = textList(entry.ingredients);
    if (!ingredients.length) continue;
    texts[locale] = { ingredients, allergens: textList(entry.allergens, 14) };
  }
  if (!texts[defaultLocale]) return null;

  const nutritionSource = source.nutrition && typeof source.nutrition === "object" ? (source.nutrition as Record<string, unknown>) : {};
  const nutrition = Object.fromEntries(
    WINE_NUTRIENT_KEYS.map((key) => [key, amount(nutritionSource[key], key === "energyKj" ? 4000 : key === "energyKcal" ? 1000 : 100)]),
  ) as Record<WineNutrientKey, number | null>;
  if (nutrition.energyKj === null && nutrition.energyKcal !== null) nutrition.energyKj = Math.round(nutrition.energyKcal * 4.184);
  if (nutrition.energyKcal === null && nutrition.energyKj !== null) nutrition.energyKcal = Math.round(nutrition.energyKj / 4.184);
  if (nutrition.energyKj === null) return null;

  const productName = text(source.productName) ?? text(fallback.productName);
  if (!productName) return null;
  const alcohol = amount(source.alcoholPct ?? (typeof fallback.alcohol === "string" ? fallback.alcohol.replace("%", "") : fallback.alcohol), 100);

  return {
    productName,
    producer: text(source.producer) ?? text(fallback.producer),
    vintage: text(source.vintage, 12) ?? text(fallback.vintage, 12),
    alcoholPct: alcohol,
    netVolume: text(source.netVolume, 24) ?? text(fallback.bottle, 24),
    defaultLocale,
    texts,
    nutrition,
    negligibleFatProteinSalt: source.negligibleFatProteinSalt === true,
    updatedAt: text(source.updatedAt, 40),
  };
}

export async function publicWineElabel(tenant: string, bid: string) {
  if (!TENANT_RE.test(tenant) || !BID_RE.test(bid)) throw new WineElabelError("wine_elabel_scope_required", 400);
  const { sql } = await import("./db");
  const rows = await sql`
    SELECT b.sdm_config->'sun' AS sun, t.name AS tenant_name
    FROM batches b JOIN tenants t ON t.id = b.tenant_id
    WHERE b.bid = ${bid} AND t.slug = ${tenant}
    LIMIT 2`;
  if (rows.length !== 1) throw new WineElabelError("wine_elabel_not_found", 404);
  const sun = (rows[0].sun && typeof rows[0].sun === "object" ? rows[0].sun : {}) as Record<string, any>;
  const product = (sun.product && typeof sun.product === "object" ? sun.product : {}) as Record<string, unknown>;
  const label = normalizeWineElabel(sun.elabel, {
    productName: product.name,
    producer: product.producer ?? rows[0].tenant_name,
    vintage: product.vintage,
    alcohol: product.alcohol,
    bottle: product.bottle,
  });
  if (!label) throw new WineElabelError("wine_elabel_not_published", 404);
  return { ok: true as const, protocol: WINE_ELABEL_PROTOCOL, scope: { tenant, bid }, label, declaredByProducer: true as const, recordsVisits: false as const };
}

/** Limpia lo que envía el panel. Un borrador puede estar incompleto; publicar exige lo mínimo. */
export function sanitizeWineElabelDraft(raw: unknown) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const nutritionSource = source.nutrition && typeof source.nutrition === "object" ? (source.nutrition as Record<string, unknown>) : {};
  const translationsSource = source.translations && typeof source.translations === "object" ? (source.translations as Record<string, unknown>) : {};
  const translations: Record<string, WineElabelTexts> = {};
  for (const [locale, value] of Object.entries(translationsSource)) {
    if (!isLocale(locale) || !value || typeof value !== "object") continue;
    const entry = value as Record<string, unknown>;
    const ingredients = textList(entry.ingredients);
    if (ingredients.length) translations[locale] = { ingredients, allergens: textList(entry.allergens, 14) };
  }
  const draft = {
    published: source.published === true,
    productName: text(source.productName),
    defaultLocale: isLocale(source.defaultLocale) ? source.defaultLocale : "es",
    ingredients: textList(source.ingredients),
    allergens: textList(source.allergens, 14),
    translations,
    nutrition: Object.fromEntries(WINE_NUTRIENT_KEYS.map((key) => [key, amount(nutritionSource[key], key === "energyKj" ? 4000 : key === "energyKcal" ? 1000 : 100)])),
    negligibleFatProteinSalt: source.negligibleFatProteinSalt === true,
    alcoholPct: amount(source.alcoholPct, 100),
    netVolume: text(source.netVolume, 24),
    updatedAt: new Date().toISOString(),
  };
  return draft;
}

export function wineElabelPublishProblems(draft: ReturnType<typeof sanitizeWineElabelDraft>, productName: unknown) {
  const problems: string[] = [];
  if (!draft.ingredients.length) problems.push("ingredients_required");
  if (draft.nutrition.energyKj === null && draft.nutrition.energyKcal === null) problems.push("energy_required");
  if (!draft.productName && !text(productName)) problems.push("product_name_required");
  return problems;
}
