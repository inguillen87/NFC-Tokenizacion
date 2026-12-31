/** Explica por qué no se guardó la ficha de un lote, en vez de mostrar un código o culpar siempre a los permisos. */
export function productConfigSaveFailureMessage(status: number, reason: unknown): string {
  if (reason === "product_configuration_changed") return "La ficha cambió mientras la editabas. Actualizá la página para ver la versión vigente y repetí el cambio.";
  if (reason === "editorial_managed_use_studio") return "Este lote usa revisión editorial: los cambios se hacen desde Passport Studio.";
  if (reason === "public_lot_label_too_long") return "El lote comercial es demasiado largo. Usá hasta 160 caracteres.";
  if (reason === "public_lot_label_invalid_type") return "El lote comercial tiene un formato que no se puede guardar. Escribilo como texto.";
  if (reason === "DUPLICATE_BID") return "Hay más de un lote con esta referencia. Avisá a soporte antes de editar la ficha.";
  if (status === 401 || status === 403) return "Tu sesión no tiene permiso para editar esta ficha. Pedile acceso a quien administra la empresa.";
  if (status === 404) return "No encontramos este lote en tu empresa.";
  if (status === 429) return "Hubo demasiados intentos seguidos. Esperá un momento y volvé a guardar.";
  return "No se confirmó el guardado para este lote. Volvé a consultar su estado antes de repetir el cambio.";
}
