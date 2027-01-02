/**
 * Mercado de destino: los países donde la empresa vende un lote.
 * Sirve para avisar cuando una unidad aparece en otro lado. No afirma por qué: puede ser un desvío, un regalo o un viaje.
 */
const ISO_COUNTRIES = (
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ "
  + "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR "
  + "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP "
  + "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ "
  + "NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ "
  + "TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW"
).split(" ");

export const COUNTRY_CODES: readonly string[] = ISO_COUNTRIES;
export const MAX_TARGET_COUNTRIES = 60;
const COUNTRY_SET = new Set(ISO_COUNTRIES);
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();

let byName: Map<string, string> | null = null;
/** Hay lotes viejos con el país escrito a mano («Argentina»): se reconocen sin obligar a cargarlos de nuevo. */
function countryNames() {
  if (byName) return byName;
  byName = new Map();
  for (const locale of ["es", "en", "pt"]) {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    for (const code of ISO_COUNTRIES) {
      const name = fold(names.of(code) ?? "");
      if (name && !byName.has(name)) byName.set(name, code);
    }
  }
  for (const [name, code] of [["eeuu", "US"], ["ee uu", "US"], ["usa", "US"], ["uk", "GB"], ["holanda", "NL"], ["inglaterra", "GB"]] as const) byName.set(name, code);
  return byName;
}

export function countryCode(value: unknown): string | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const code = text.toUpperCase();
  return COUNTRY_SET.has(code) ? code : countryNames().get(fold(text)) ?? null;
}

/** Códigos ISO sin repetir, en el orden en que se eligieron. Lo que no es un país se descarta. */
export function normalizeTargetCountries(value: unknown): string[] {
  const items = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[,;/]/) : [];
  return [...new Set(items.map(countryCode).filter((code): code is string => code !== null))].slice(0, MAX_TARGET_COUNTRIES);
}

/** Lee el mercado de la configuración de un lote: la lista nueva manda; si no está, sirve el campo anterior de un solo país. */
export function batchTargetCountries(config: unknown): string[] {
  if (!config || typeof config !== "object") return [];
  const source = config as Record<string, unknown>;
  if (Array.isArray(source.target_countries)) return normalizeTargetCountries(source.target_countries);
  return normalizeTargetCountries(source.target_country || source.target_market || source.export_market);
}

/** Sin mercado elegido o sin país de la lectura no hay nada que afirmar. */
export function isOutsideTargetMarket(country: unknown, targets: readonly string[]) {
  const code = countryCode(country);
  return code !== null && targets.length > 0 && !targets.includes(code);
}
