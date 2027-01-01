const text = (value: number, digits = 0) => value.toLocaleString("es-AR", { maximumFractionDigits: digits });
/** Una cantidad, o una espera dicha como la diría una persona: «193 días», no «4642.6 h». */
export function signalValue(value: number, unit: string) {
  if (unit === "count") return text(value);
  if (value < 60) return `${text(value)} s`;
  if (value < 3600) return `${text(value / 60)} min`;
  if (value < 172800) return `${text(value / 3600, 1)} h`;
  return `${text(value / 86400)} días`;
}
