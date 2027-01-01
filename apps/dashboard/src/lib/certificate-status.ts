/** Estado de un certificado en palabras simples. «reconciling» no es una cola: ya se envió una vez y falta confirmarlo. */
export type ChainCheck = {
  request_id: string;
  state: "linked" | "unlinked" | "missing" | "unavailable";
  token_id?: string | null;
  owner?: string | null;
  custody?: "nexid" | "external" | null;
  receipt?: "confirmed" | "failed" | "not_read" | null;
};
export type CertificateRow = { id: string; status: string; tx_hash?: string | null; token_id?: string | null };
export type CertificateGroup = "issued" | "waiting" | "review" | "simulated" | "blocked";

export const CERTIFICATE_GROUPS: ReadonlyArray<{ id: CertificateGroup; label: string; detail: string; color: string }> = [
  { id: "issued", label: "Emitidos", detail: "Están en la red, con su recibo, y corresponden a la etiqueta del producto.", color: "#10b981" },
  { id: "waiting", label: "Esperando", detail: "Pedidos que todavía no se emitieron. No hace falta volver a pedirlos.", color: "#06b6d4" },
  { id: "review", label: "Para revisar", detail: "Hay que confirmar qué pasó en la red antes de darlos por emitidos.", color: "#ef4444" },
  { id: "simulated", label: "Simulados", detail: "Ensayos internos: no crearon transacción ni certificado.", color: "#8b5cf6" },
  { id: "blocked", label: "Bloqueados", detail: "La política de la empresa o de la red no permite emitirlos.", color: "#f59e0b" },
];

export type CertificateView = { group: CertificateGroup; label: string; explain: string; proven: boolean; canIssue: boolean };

export function certificateView(row: CertificateRow, check?: ChainCheck | null): CertificateView {
  const status = String(row.status || "").trim().toLowerCase();
  const onChain = Boolean(row.token_id && row.tx_hash);
  const proven = check?.state === "linked";
  const view = (group: CertificateGroup, label: string, explain: string, canIssue = false): CertificateView => ({ group, label, explain, proven, canIssue });
  if (status === "simulated") return view("simulated", "Simulación", "Fue un ensayo: no hay certificado en la red.", true);
  if (status === "blocked") return view("blocked", "Bloqueado", "La política vigente no permite emitirlo.", true);
  if (status === "failed") return view("review", "Con error", "El intento falló. Revisalo antes de volver a emitir.", true);
  if (status === "processing") return view("waiting", "Emitiendo", "Se está registrando en la red en este momento.");
  if (status === "pending") return view("waiting", "Esperando emisión", "El pedido está guardado. Se emite cuando la emisión esté disponible.", true);
  if (status === "anchored" || (onChain && proven)) {
    if (check?.state === "unlinked" || check?.state === "missing") return view("review", "No coincide con la red", "Figura como emitido, pero lo que se lee en la red no coincide. Revisalo antes de mostrarlo.");
    return view("issued", "Emitido", proven ? "Comprobado recién: está en la red y es de esta etiqueta." : "Emitido con recibo. La red no respondió a la comprobación de ahora.");
  }
  // Enviado alguna vez y sin confirmar (reconciling) o un estado que no conocemos: nunca se vuelve a emitir desde acá.
  if (check?.state === "unlinked") return view("review", "De otra etiqueta", "El certificado existe en la red, pero su huella no es la de esta etiqueta.");
  if (check?.state === "missing") return view("review", "No está en la red", "No encontramos este número de certificado en la red.");
  return view("review", "Falta confirmar", onChain ? "Se emitió, pero la red no respondió a la comprobación. Probá actualizar en unos minutos." : "Se envió una vez y no sabemos si llegó a la red. No se reintenta solo, para no emitirlo dos veces.");
}

export function certificateSummary(views: readonly CertificateView[]) {
  const count = (group: CertificateGroup) => views.filter((view) => view.group === group).length;
  const counts = Object.fromEntries(CERTIFICATE_GROUPS.map(({ id }) => [id, count(id)])) as Record<CertificateGroup, number>;
  const proven = views.filter((view) => view.group === "issued" && view.proven).length;
  const plural = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;
  const pieces = [
    counts.waiting ? `${plural(counts.waiting, "espera", "esperan")} emisión` : "",
    counts.review ? `${plural(counts.review, "necesita", "necesitan")} revisión` : "",
  ].filter(Boolean);
  const title = !views.length ? "Todavía no hay certificados"
    : counts.issued ? `${plural(counts.issued, "certificado emitido", "certificados emitidos")}`
    : counts.review ? `${plural(counts.review, "certificado para revisar", "certificados para revisar")}`
    : counts.waiting ? `${plural(counts.waiting, "certificado espera emisión", "certificados esperan emisión")}`
    : "Ninguno emitido en la red";
  const proof = counts.issued ? (proven === counts.issued ? "Los comprobamos recién, uno por uno, leyendo la red." : proven ? `Comprobamos ${proven} recién leyendo la red.` : "La red no respondió a la comprobación de ahora.") : "";
  return { counts, proven, title, text: [proof, pieces.length && counts.issued ? `${pieces.join(" y ")}.`.replace(/^./, (c) => c.toUpperCase()) : ""].filter(Boolean).join(" ") };
}
