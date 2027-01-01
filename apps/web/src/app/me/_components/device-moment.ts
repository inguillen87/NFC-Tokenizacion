const formatters = new Map<string, Intl.DateTimeFormat>();

/** Fecha y hora en la zona del dispositivo. Sin zona explícita usa la del navegador. */
export function formatDeviceMoment(dateTime: string, timeZone?: string): string | null {
  const date = new Date(dateTime);
  if (!Number.isFinite(date.getTime())) return null;
  const key = timeZone ?? "";
  const formatter = formatters.get(key) ?? new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", hourCycle: "h23", timeZone });
  formatters.set(key, formatter);
  return formatter.format(date);
}
