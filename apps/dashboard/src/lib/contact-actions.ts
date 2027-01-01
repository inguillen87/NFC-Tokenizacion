/** Medios de contacto informados en un registro. Los datos enmascarados («ma***@…») no generan acciones. */
export type ContactActions = { email: string | null; phone: string | null };

export function readContactActions(value: string | null | undefined): ContactActions {
  const text = String(value ?? "");
  const email = text.match(/(?:^|[\s·,;|<(])([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)(?=$|[\s·,;|>)])/)?.[1] ?? null;
  // Solo números internacionales: sin el «+» no se sabe de qué país es y se abriría un chat equivocado.
  const raw = text.match(/(?:^|[\s·,;|(])(\+\d[\d\s().-]{7,18}\d)(?=$|[\s·,;|)])/)?.[1].replace(/\D/g, "") ?? "";
  return { email, phone: raw.length >= 9 && raw.length <= 15 ? raw : null };
}
