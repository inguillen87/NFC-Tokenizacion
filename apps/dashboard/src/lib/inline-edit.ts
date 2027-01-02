/** Limpia lo que se escribió sobre un dato: sin saltos ni espacios de más. */
export function cleanInlineValue(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export type InlineDecision = { kind: "close" } | { kind: "invalid"; message: string } | { kind: "save"; value: string };

/** Qué hacer al confirmar: nada si no cambió, avisar si no sirve, guardar si sirve. */
export function decideInlineEdit(draft: string, current: string, options: { required?: string; maxLength: number }): InlineDecision {
  const value = cleanInlineValue(draft);
  if (value === cleanInlineValue(current)) return { kind: "close" };
  if (!value && options.required) return { kind: "invalid", message: options.required };
  if (value.length > options.maxLength) return { kind: "invalid", message: `Usá hasta ${options.maxLength} caracteres.` };
  return { kind: "save", value };
}
