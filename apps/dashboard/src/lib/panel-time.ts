/** La hora del panel es la de Argentina, igual en el servidor (que corre en UTC) y en cualquier navegador. */
export const PANEL_TIME_ZONE = "America/Argentina/Buenos_Aires";

const PARTS = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: PANEL_TIME_ZONE,
});

function parts(value: string | null) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return Object.fromEntries(PARTS.formatToParts(date).map((part) => [part.type, part.value]));
}

/** "03/09/2026, 00:45 h" */
export function formatPanelTimestamp(value: string | null, missing = "No informado por la fuente") {
  const at = parts(value);
  return at ? `${at.day}/${at.month}/${at.year}, ${at.hour}:${at.minute} h` : missing;
}

/** Hora del día (0–23) en Argentina; null si la fecha no es válida. */
export function panelHour(value: string | null) {
  const at = parts(value);
  return at ? Number(at.hour) : null;
}

export type HourCount = { hour: number; count: number };

/** Qué se puede afirmar del reparto por hora: con pocas lecturas no se anuncia un horario fuerte. */
export function strongestHour(hours: readonly HourCount[], minimum = 12) {
  const total = hours.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(0, ...hours.map((item) => item.count));
  const top = max ? hours.filter((item) => item.count === max) : [];
  return { total, max, top, clear: total >= minimum && top.length === 1 };
}

/** "20 a 21 h" */
export const hourRange = (hour: number) => `${hour} a ${hour === 23 ? 24 : hour + 1} h`;
