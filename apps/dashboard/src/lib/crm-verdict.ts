/** La primera respuesta del centro de control: una frase con lo que hay que saber hoy. Nunca da por bueno lo que no se confirmó. */
export type CrmVerdict = { tone: "calm" | "good" | "warn"; title: string; text: string; review: boolean };

const WHEN = {
  "5m": "en los últimos 5 minutos", "1h": "en la última hora", "24h": "en las últimas 24 horas",
  "7d": "en los últimos 7 días", "30d": "en los últimos 30 días",
} as const;

export function crmVerdict(input: { unavailable: boolean; total: number; risk: number; tags: number; limitReached: boolean; range: keyof typeof WHEN }): CrmVerdict {
  const when = WHEN[input.range];
  if (input.unavailable) return { tone: "calm", title: "Esperando datos confirmados", text: "Apenas lleguen te decimos si hay algo para revisar.", review: false };
  if (!input.total) return { tone: "calm", title: "Sin lecturas", text: `Nadie tocó una etiqueta ${when}.`, review: false };
  const reads = `${input.total} ${input.total === 1 ? "lectura" : "lecturas"}`;
  const sample = input.limitReached ? ` Miramos las ${input.total} más recientes; puede haber más.` : "";
  if (input.risk) return {
    tone: "warn", review: true,
    title: input.tags === 1 ? "1 etiqueta para revisar" : `${input.tags} etiquetas para revisar`,
    text: `${input.risk} de ${reads} ${when} ${input.risk === 1 ? "encendió" : "encendieron"} una alerta.${sample}`,
  };
  return { tone: "good", title: "Nada para revisar", text: `${reads} ${when}, sin señales de riesgo.${sample}`, review: false };
}
