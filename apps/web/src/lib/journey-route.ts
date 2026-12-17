// Mapa del recorrido: agrupa etapas por lugar y calcula la geometría SVG. Puro; los contornos se pasan como dato.
import type { JourneyStage } from "./product-journey";

export type RouteStop = { lat: number; lng: number; first: number; last: number; icons: string[]; label: string };
const NEAR_DEG = 0.25;

/** Etapas consecutivas en (casi) el mismo lugar forman una sola parada. */
export function routeStops(stages: JourneyStage[]): RouteStop[] {
  const stops: RouteStop[] = [];
  stages.forEach((s, i) => {
    if (typeof s.lat !== "number" || typeof s.lng !== "number" || Math.abs(s.lat) > 90 || Math.abs(s.lng) > 180) return;
    const prev = stops[stops.length - 1];
    if (prev && Math.abs(prev.lat - s.lat) < NEAR_DEG && Math.abs(prev.lng - s.lng) < NEAR_DEG) {
      prev.last = i; prev.icons.push(s.icon); prev.label = `${stages[prev.first].title} → ${s.title}`;
    } else stops.push({ lat: s.lat, lng: s.lng, first: i, last: i, icons: [s.icon], label: s.title });
  });
  return stops;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export type RouteGeometry = {
  width: number; height: number; land: string; route: string; km: number;
  stops: Array<RouteStop & { x: number; y: number; n: string }>;
};

/** Devuelve null si no hay al menos dos paradas distintas: sin recorrido no hay mapa. */
export function routeGeometry(stages: JourneyStage[], rings: ReadonlyArray<ReadonlyArray<number>>, width = 640, height = 300): RouteGeometry | null {
  const stops = routeStops(stages);
  if (stops.length < 2) return null;
  const lats = stops.map((s) => s.lat), lngs = stops.map((s) => s.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2, midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const k = Math.cos((midLat * Math.PI) / 180); // corrige el ancho de un grado de longitud a esta latitud
  // Encuadre amplio: el recorrido ocupa ~38% del lienzo para que se reconozcan países y costas alrededor.
  const spanX = Math.max((Math.max(...lngs) - Math.min(...lngs)) * k, 2.5) / 0.38, spanY = Math.max(Math.max(...lats) - Math.min(...lats), 3.5) / 0.3;
  const scale = Math.min(width / spanX, height / spanY);
  const x = (lng: number) => width / 2 + (lng - midLng) * k * scale;
  const y = (lat: number) => height / 2 - (lat - midLat) * scale;
  const halfLng = width / 2 / (k * scale) + 2, halfLat = height / 2 / scale + 2;
  let land = "";
  for (const ring of rings) {
    let near = false;
    for (let i = 0; i < ring.length; i += 2) if (Math.abs(ring[i] - midLng) < halfLng && Math.abs(ring[i + 1] - midLat) < halfLat) { near = true; break; }
    if (!near) continue;
    for (let i = 0; i < ring.length; i += 2) land += `${i ? "L" : "M"}${x(ring[i]).toFixed(1)} ${y(ring[i + 1]).toFixed(1)}`;
    land += "Z";
  }
  const placed = stops.map((s) => ({ ...s, x: x(s.lng), y: y(s.lat), n: s.first === s.last ? String(s.first + 1) : `${s.first + 1}–${s.last + 1}` }));
  let route = "", km = 0;
  placed.forEach((p, i) => {
    if (!i) { route = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`; return; }
    const a = placed[i - 1], dx = p.x - a.x, dy = p.y - a.y, len = Math.hypot(dx, dy) || 1;
    // Arco suave: el punto de control se aparta de la recta, siempre hacia arriba.
    const bend = Math.min(60, len * 0.22), nx = -dy / len, ny = dx / len, up = ny > 0 ? -1 : 1;
    route += ` Q${((a.x + p.x) / 2 + nx * bend * up).toFixed(1)} ${((a.y + p.y) / 2 + ny * bend * up).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    km += haversineKm(a, p);
  });
  return { width, height, land, route, km: Math.round(km), stops: placed };
}
