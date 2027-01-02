import { COUNTRY_CODES, countryCode, normalizeTargetCountries } from "@product/core";

/** Países en palabras de la persona. Los códigos sólo viajan al servidor. */
const names = new Intl.DisplayNames(["es-AR"], { type: "region" });
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const countryName = (code: string) => names.of(code) ?? code;
export type CountryOption = { code: string; name: string; search: string };
/** Cómo se le dice al país en la calle. */
const ALIASES: Readonly<Record<string, string>> = { NL: "holanda", US: "eeuu usa norteamerica", GB: "inglaterra uk escocia", CZ: "republica checa", CN: "republica popular", KR: "corea", AE: "dubai" };
export const COUNTRY_OPTIONS: readonly CountryOption[] = COUNTRY_CODES
  .map((code) => ({ code, name: countryName(code), search: `${fold(countryName(code))} ${ALIASES[code] ?? ""} ${code.toLowerCase()}` }))
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

/** Grupos que ahorran elegir uno por uno. */
export const COUNTRY_GROUPS: ReadonlyArray<{ id: string; label: string; inText: string; codes: readonly string[] }> = [
  { id: "mercosur", label: "Mercosur", inText: "el Mercosur", codes: ["AR", "BO", "BR", "PY", "UY"] },
  { id: "ue", label: "Unión Europea", inText: "la Unión Europea", codes: "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" ") },
  { id: "norteamerica", label: "Norteamérica", inText: "Norteamérica", codes: ["CA", "MX", "US"] },
];

/** «Italia» antes que «Islas…»: primero lo que empieza con lo escrito, y el código o nombre habitual también sirve. */
export function findCountries(query: string): CountryOption[] {
  const text = fold(query.trim());
  if (!text) return [...COUNTRY_OPTIONS];
  const alias = text.length > 2 ? countryCode(query) : null;
  return COUNTRY_OPTIONS
    .map((option) => ({ option, rank: option.code === alias || option.code.toLowerCase() === text ? 0 : option.search.startsWith(text) ? 1 : option.search.split(/[\s-]+/).some((word) => word.startsWith(text)) ? 2 : 3 }))
    .filter(({ rank }) => rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map(({ option }) => option);
}

const list = (items: string[]) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;

/** «Argentina, Brasil y 3 países más». Un grupo completo se nombra como grupo. */
export function marketSummary(codes: readonly string[], limit = 3) {
  let rest = [...codes];
  const parts: string[] = [];
  for (const group of COUNTRY_GROUPS) {
    if (group.codes.every((code) => rest.includes(code))) { parts.push(group.inText); rest = rest.filter((code) => !group.codes.includes(code)); }
  }
  const all = [...parts, ...rest.map(countryName)];
  if (all.length <= limit) return list(all);
  const hidden = codes.length - all.slice(0, limit - 1).reduce((total, item) => total + (COUNTRY_GROUPS.find((group) => group.inText === item)?.codes.length ?? 1), 0);
  return `${all.slice(0, limit - 1).join(", ")} y ${hidden} países más`;
}

export const sameMarket = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((code) => b.includes(code));

const FAILURES: Readonly<Record<string, string>> = {
  market_country_invalid: "Uno de los países no se reconoció. Elegilo de la lista.",
  market_countries_limit: "Son demasiados países para un mismo lote.",
  batch_not_found: "No encontramos este lote en tu empresa. Actualizá la pantalla.",
  DUPLICATE_BID: "Hay dos lotes con este identificador: el cambio no se guardó.",
};

/** Guarda dónde se vende un lote. Rechaza con el motivo en palabras de la persona. */
export async function saveBatchMarket(bid: string, codes: readonly string[]) {
  let response: Response;
  try {
    response = await fetch(`/api/admin/batches/${encodeURIComponent(bid)}/market`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target_countries: codes }) });
  } catch {
    throw new Error("Sin conexión: el mercado quedó como estaba.");
  }
  const body = await response.json().catch(() => null) as { ok?: boolean; reason?: string; target_countries?: unknown } | null;
  if (response.ok && body?.ok === true) return normalizeTargetCountries(body.target_countries);
  if (response.status === 401 || response.status === 403) throw new Error("Tu cuenta no puede cambiar el mercado de este lote.");
  throw new Error(FAILURES[String(body?.reason ?? "")] ?? "No se pudo guardar. El mercado quedó como estaba.");
}
