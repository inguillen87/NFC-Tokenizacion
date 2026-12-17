// Plan de lecturas de demostración para el lote reservado: variedad realista de ciudades y dispositivos.
// Puro y determinista por semilla. Todo lo que genera se persiste con source = 'demo', separado de producción.

export const DEMO_SHOWCASE_UIDS = ["0487856A0B1090", "048A876A0B1090", "0483846A0B1090", "047F846A0B1090", "047B846A0B1090", "0477846A0B1090", "0474856A0B1090", "0470856A0B1090", "0483826A0B1090", "0465846A0B1090"] as const;
export const DEMO_SHOWCASE_MAX = 60;

const PLACES = [
  ["Mendoza", "AR", -32.8895, -68.8458, 16], ["Buenos Aires", "AR", -34.6037, -58.3816, 22], ["Córdoba", "AR", -31.4201, -64.1888, 8],
  ["Rosario", "AR", -32.9442, -60.6505, 6], ["Bariloche", "AR", -41.1335, -71.3103, 3], ["São Paulo", "BR", -23.5505, -46.6333, 10],
  ["Santiago", "CL", -33.4489, -70.6693, 7], ["Montevideo", "UY", -34.9011, -56.1645, 4], ["Ciudad de México", "MX", 19.4326, -99.1332, 5],
  ["Miami", "US", 25.7617, -80.1918, 6], ["Nueva York", "US", 40.7128, -74.006, 4], ["Madrid", "ES", 40.4168, -3.7038, 5], ["Londres", "GB", 51.5072, -0.1276, 4],
] as const;
const DEVICES = ["iPhone 15 Pro", "iPhone 13", "Samsung Galaxy S24", "Samsung Galaxy A54", "Google Pixel 8", "Motorola Edge 40", "Xiaomi Redmi Note 13"] as const;

export type DemoShowcaseScan = { uidHex: string; action: "verify" | "retail_scan" | "uncork"; city: string; countryCode: string; lat: number; lng: number; deviceLabel: string };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** ~9% lecturas repetidas (posible copia) y como máximo una apertura de precinto por tanda. */
export function demoShowcasePlan(count: number, seed: number): DemoShowcaseScan[] {
  const n = Math.min(Math.max(Math.trunc(Number(count)) || 0, 1), DEMO_SHOWCASE_MAX);
  const rand = mulberry32(Number.isFinite(seed) ? seed : 1);
  const total = PLACES.reduce((sum, p) => sum + p[4], 0);
  const tamperAt = n >= 30 ? Math.floor(rand() * n) : -1;
  return Array.from({ length: n }, (_, i) => {
    let pick = rand() * total, place: (typeof PLACES)[number] = PLACES[0];
    for (const p of PLACES) { pick -= p[4]; if (pick <= 0) { place = p; break; } }
    const roll = rand();
    return {
      uidHex: DEMO_SHOWCASE_UIDS[Math.floor(rand() * DEMO_SHOWCASE_UIDS.length)],
      action: i === tamperAt ? "uncork" : roll < 0.09 ? "retail_scan" : "verify",
      city: place[0], countryCode: place[1],
      lat: Math.round((place[2] + (rand() - 0.5) * 0.06) * 1e4) / 1e4, lng: Math.round((place[3] + (rand() - 0.5) * 0.06) * 1e4) / 1e4,
      deviceLabel: `${DEVICES[Math.floor(rand() * DEVICES.length)]} - ${place[0]}`,
    };
  });
}

/** Agrupa por etiqueta: cada etiqueta se lee en orden (su contador avanza de a uno), distintas etiquetas en paralelo. */
export function groupShowcaseByUid(plan: DemoShowcaseScan[]) {
  const groups = new Map<string, DemoShowcaseScan[]>();
  for (const scan of plan) groups.set(scan.uidHex, [...(groups.get(scan.uidHex) || []), scan]);
  return [...groups.values()];
}
