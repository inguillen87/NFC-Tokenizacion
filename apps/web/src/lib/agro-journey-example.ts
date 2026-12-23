import type { JourneyMetric, JourneyPayload, JourneyPoint, JourneyStage } from "./product-journey";

// Historia de ejemplo para agroinsumos. Marca, producto, lote y lecturas son ficticios: no usa datos ni marcas de clientes.
const HOUR = 3_600_000;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Serie determinista: misma curva siempre, sin azar, para que servidor y navegador coincidan. */
function series(start: string, stepHours: number, count: number, value: (i: number) => number): JourneyPoint[] {
  const t0 = Date.parse(start);
  return Array.from({ length: count }, (_, i) => ({ t: new Date(t0 + i * stepHours * HOUR).toISOString(), v: r1(value(i)) }));
}
const metric = (key: string, label: string, unit: string, target: JourneyMetric["target"], points: JourneyPoint[], targetKind: "band" | "goal" = "band"): JourneyMetric => ({ key, label, unit, target, targetKind, series: points });
const ripple = (i: number) => Math.sin(i * 1.7) * 0.6 + Math.sin(i * 0.63) * 0.5;

const stage = (s: Partial<JourneyStage> & Pick<JourneyStage, "key" | "icon" | "title">): JourneyStage => ({
  place: null, lat: null, lng: null, startedAt: null, endedAt: null, summary: null, source: "simulated", device: null, facts: [], metrics: [], ...s,
});

export const AGRO_JOURNEY_EXAMPLE: JourneyPayload = {
  tenantName: "AgroEjemplo (marca ficticia)",
  product: { name: "Fungicida de ejemplo · Bidón 5 L", vintage: null, varietal: null },
  journey: {
    title: "De la planta al lote, y de vuelta", lang: "es", tasting: null, updatedAt: null,
    stages: [
      stage({ key: "planta", icon: "factory", title: "Formulación y envasado", place: "Zárate, Buenos Aires", lat: -34.098, lng: -59.028, startedAt: "2026-08-03", endedAt: "2026-08-05", device: "Sonda de reactor R-2",
        summary: "Cada lote se mezcla y envasa bajo control de temperatura. El registro queda asociado a cada bidón.",
        facts: [{ label: "Lote", value: "EJ-AG-001" }, { label: "Bidones", value: "2.400" }, { label: "Envase", value: "5 L" }],
        metrics: [metric("temp_mezcla", "Temperatura de mezcla", "°C", { min: 20, max: 30 }, series("2026-08-03T11:00:00Z", 1, 48, (i) => 25 + ripple(i) * 1.8))] }),
      stage({ key: "control", icon: "lab", title: "Control de calidad", place: "Laboratorio, Zárate", lat: -34.098, lng: -59.028, startedAt: "2026-08-06", source: "simulated", device: "pHmetro PH-1",
        summary: "El lote se libera recién cuando el pH queda estable dentro del objetivo.", facts: [{ label: "Resultado", value: "Liberado" }],
        metrics: [metric("ph", "pH de la muestra", "", { min: 6, max: 7.5 }, series("2026-08-06T12:00:00Z", 0.5, 16, (i) => 6.8 - 1.6 * Math.exp(-i / 3)), "goal")] }),
      stage({ key: "sellado", icon: "bottling", title: "Sello NFC en la tapa", place: "Línea 1, Zárate", lat: -34.098, lng: -59.028, startedAt: "2026-08-07", source: "simulated",
        summary: "Un sello NFC une tapa y bidón. Con un toque del celular se comprueba que el código es legítimo y si el sello figura abierto.", facts: [{ label: "Sello", value: "NFC con detección de apertura" }] }),
      stage({ key: "deposito", icon: "warehouse", title: "Depósito regional", place: "Rosario, Santa Fe", lat: -32.95, lng: -60.66, startedAt: "2026-08-10", endedAt: "2026-09-20", device: "Sensor de depósito DR-4",
        summary: "Guardado bajo techo, lejos del calor y las heladas.",
        metrics: [metric("temp_deposito", "Temperatura del depósito", "°C", { min: 5, max: 30 }, series("2026-08-10T12:00:00Z", 12, 82, (i) => 16 + (i % 2 ? -2.2 : 2.2) + i * 0.05 + ripple(i))), metric("humedad", "Humedad ambiente", "%", { min: 30, max: 75 }, series("2026-08-10T12:00:00Z", 24, 41, (i) => 58 + ripple(i) * 6))] }),
      stage({ key: "transporte", icon: "transport", title: "Viaje a la agronomía", place: "Rosario → Río Cuarto, Córdoba", lat: -33.123, lng: -64.349, startedAt: "2026-09-21T09:00:00-03:00", endedAt: "2026-09-21T19:00:00-03:00", device: "Registrador BLE TR-9",
        summary: "El camión quedó detenido al sol cerca del mediodía y la carga superó el máximo por un rato. El desvío queda registrado y a la vista.",
        facts: [{ label: "Desvío", value: "Revisado al recibir" }],
        metrics: [metric("temp_carga", "Temperatura de la carga", "°C", { min: 5, max: 30 }, series("2026-09-21T12:00:00Z", 0.25, 41, (i) => 21 + 13 * Math.exp(-((i - 18) ** 2) / 22) + ripple(i) * 0.6))] }),
      stage({ key: "agronomia", icon: "retail", title: "Agronomía", place: "Río Cuarto, Córdoba", lat: -33.123, lng: -64.349, startedAt: "2026-09-22",
        summary: "El vendedor toca el sello al recibir y el productor al comprar. Los dos ven la misma historia.", facts: [{ label: "Verificación", value: "Tap NFC" }] }),
      stage({ key: "campo", icon: "field", title: "Uso en el campo", place: "Zona rural de Río Cuarto", lat: -33.2, lng: -64.45, startedAt: "2026-10-14", device: "Estación meteorológica EM-3",
        summary: "La estación del campo registra el viento del día. La decisión y las dosis salen siempre de la etiqueta oficial y de un profesional.",
        metrics: [metric("viento", "Viento en el lote", " km/h", null, series("2026-10-14T09:00:00Z", 0.5, 25, (i) => 7 + i * 0.35 + ripple(i) * 1.6))] }),
      stage({ key: "envase", icon: "warehouse", title: "Devolución del envase vacío", place: "Centro de acopio, Río Cuarto", lat: -33.123, lng: -64.349, startedAt: "2026-10-20",
        summary: "El bidón vacío se entrega lavado e inutilizado en un centro de acopio. El último toque cierra su recorrido.", facts: [{ label: "Estado", value: "Entregado" }] }),
    ],
  },
};
