import type { DashboardDestinationKey } from "./dashboard-destination-policy";

/**
 * Buscador central del panel (Ctrl/⌘ + K). Une tres cosas: secciones, tareas («quiero…») y las partes de la pantalla
 * abierta. Solo ofrece destinos que la persona ya puede abrir: nunca agrega accesos.
 */
export type CommandLocale = "es-AR" | "pt-BR" | "en";
export type CommandKind = "section" | "task" | "page" | "tag";
export type CommandItem = { id: string; kind: CommandKind; title: string; detail: string; href: string; keywords: string };
type Text = Record<CommandLocale, readonly [title: string, detail: string]>;
type TaskDefinition = { destination: DashboardDestinationKey; keywords: string; text: Text };

export const COMMAND_TASKS: readonly TaskDefinition[] = [
  { destination: "events", keywords: "tap taps escaneo scan lectura leitura hoy hoje actividad", text: {
    "es-AR": ["Ver las últimas lecturas", "Cada toque con su resultado, hora y zona informada"],
    "pt-BR": ["Ver as últimas leituras", "Cada toque com resultado, hora e região informada"],
    en: ["See the latest reads", "Every tap with its result, time and reported area"] } },
  { destination: "map", keywords: "donde onde where ciudad cidade pais geo ubicacion", text: {
    "es-AR": ["Ver en el mapa dónde tocan mis productos", "Zonas informadas por las lecturas"],
    "pt-BR": ["Ver no mapa onde tocam meus produtos", "Regiões informadas pelas leituras"],
    en: ["See on the map where products are tapped", "Areas reported by reads"] } },
  { destination: "batches", keywords: "producto nombre foto imagen varietal cosecha editar cambiar ficha vino produto product edit photo", text: {
    "es-AR": ["Cambiar los datos de un producto", "Abrí el lote para editar nombre, foto, ficha e historia"],
    "pt-BR": ["Alterar os dados de um produto", "Abra o lote para editar nome, foto, ficha e história"],
    en: ["Change a product's details", "Open its batch to edit name, photo, sheet and story"] } },
  { destination: "tags", keywords: "uid buscar etiqueta unidad chip historial find tag unit", text: {
    "es-AR": ["Encontrar una etiqueta", "Buscala por UID o pegá el UID acá arriba"],
    "pt-BR": ["Encontrar uma etiqueta", "Busque pelo UID ou cole o UID aqui em cima"],
    en: ["Find a tag", "Look it up by UID, or paste the UID above"] } },
  { destination: "riskAnalytics", keywords: "fraude copia falso sospechoso alerta replay repetido abierto risco risk fraud", text: {
    "es-AR": ["Revisar lecturas sospechosas", "Repeticiones y señales de riesgo con su explicación"],
    "pt-BR": ["Revisar leituras suspeitas", "Repetições e sinais de risco com explicação"],
    en: ["Review suspicious reads", "Repeats and risk signals, explained"] } },
  { destination: "leadsTickets", keywords: "ticket reclamo consulta soporte responder contacto lead cliente suporte support", text: {
    "es-AR": ["Responder consultas y reclamos", "Oportunidades y tickets abiertos"],
    "pt-BR": ["Responder consultas e reclamações", "Oportunidades e chamados abertos"],
    en: ["Answer questions and complaints", "Open leads and tickets"] } },
  { destination: "rewards", keywords: "premio regalo canje puntos beneficio descuento crear reward prize pontos", text: {
    "es-AR": ["Crear un beneficio para mis clientes", "Premios y canjes del catálogo"],
    "pt-BR": ["Criar um benefício para meus clientes", "Prêmios e resgates do catálogo"],
    en: ["Create a customer benefit", "Catalog rewards and redemptions"] } },
  { destination: "campaigns", keywords: "mensaje whatsapp email promocion segmento crear campanha campaign", text: {
    "es-AR": ["Preparar una campaña", "Según lo que hicieron las personas al tocar"],
    "pt-BR": ["Preparar uma campanha", "Conforme o que as pessoas fizeram ao tocar"],
    en: ["Prepare a campaign", "Based on what people did when they tapped"] } },
  { destination: "experiences", keywords: "resena opinion comentario moderar estrellas aprobar review avaliacao", text: {
    "es-AR": ["Moderar opiniones", "Aprobar, rechazar o responder reseñas"],
    "pt-BR": ["Moderar opiniões", "Aprovar, rejeitar ou responder avaliações"],
    en: ["Moderate reviews", "Approve, reject or reply"] } },
  { destination: "offers", keywords: "oferta drop venta promo oferta offer", text: {
    "es-AR": ["Ver las ofertas", "Estado, tipo y a quién se muestran"],
    "pt-BR": ["Ver as ofertas", "Estado, tipo e para quem aparecem"],
    en: ["See offers", "Status, type and audience"] } },
  { destination: "consumerOverview", keywords: "clientes consumidores consentimiento personas datos customers", text: {
    "es-AR": ["Ver clientes y consentimientos", "Quiénes se sumaron y qué autorizaron"],
    "pt-BR": ["Ver clientes e consentimentos", "Quem entrou e o que autorizou"],
    en: ["See customers and consents", "Who joined and what they allowed"] } },
  { destination: "logistics", keywords: "envio precinto despacho transporte pallet lacre shipment seal", text: {
    "es-AR": ["Seguir un envío", "Envíos, precintos y evidencia declarada"],
    "pt-BR": ["Acompanhar um envio", "Envios, lacres e evidência declarada"],
    en: ["Track a shipment", "Shipments, seals and declared evidence"] } },
  { destination: "analytics", keywords: "informe reporte metricas numeros estadistica relatorio report metrics", text: {
    "es-AR": ["Ver cómo viene el negocio", "Lecturas, productos y dispositivos en gráficos"],
    "pt-BR": ["Ver como vai o negócio", "Leituras, produtos e dispositivos em gráficos"],
    en: ["See how business is going", "Reads, products and devices in charts"] } },
  { destination: "tokenization", keywords: "nft certificado polygon blockchain titularidad certificate", text: {
    "es-AR": ["Revisar certificados digitales", "Solicitudes y estado de cada registro"],
    "pt-BR": ["Revisar certificados digitais", "Solicitações e estado de cada registro"],
    en: ["Review digital certificates", "Requests and the status of each record"] } },
  { destination: "recallTasks", keywords: "retiro recall retirada defecto devolver", text: {
    "es-AR": ["Atender un retiro de producto", "Tareas asignadas y su evidencia"],
    "pt-BR": ["Atender uma retirada de produto", "Tarefas atribuídas e evidência"],
    en: ["Handle a product recall", "Assigned tasks and their evidence"] } },
  { destination: "users", keywords: "invitar equipo usuario permiso rol empleado convidar invite team", text: {
    "es-AR": ["Sumar a alguien del equipo", "Usuarios, roles y permisos"],
    "pt-BR": ["Adicionar alguém da equipe", "Usuários, papéis e permissões"],
    en: ["Add a teammate", "Users, roles and permissions"] } },
  { destination: "mfa", keywords: "seguridad clave contrasena passkey dos pasos verificacion senha password", text: {
    "es-AR": ["Proteger mi cuenta", "Verificación en dos pasos"],
    "pt-BR": ["Proteger minha conta", "Verificação em duas etapas"],
    en: ["Protect my account", "Two-step verification"] } },
  { destination: "apiKeys", keywords: "api clave integrar webhook sistema erp conectar key integration", text: {
    "es-AR": ["Conectar mi sistema", "Claves de API y avisos automáticos"],
    "pt-BR": ["Conectar meu sistema", "Chaves de API e avisos automáticos"],
    en: ["Connect my system", "API keys and automatic notifications"] } },
];

export const COMMAND_COPY = {
  "es-AR": { open: "Buscar o pedir algo", short: "Buscar", placeholder: "¿Qué querés hacer? Ej.: cambiar una foto", dialog: "Buscador del panel", close: "Cerrar buscador", page: "En esta pantalla", task: "Quiero…", section: "Secciones", tag: "Etiqueta", openTag: "Abrir esta etiqueta", empty: "No encontramos eso. Probá con una palabra, como «foto», «premio» o «reclamo».", results: "{n} resultados", one: "1 resultado", move: "moverse", enter: "abrir", esc: "cerrar", index: "Índice de la pantalla" },
  "pt-BR": { open: "Buscar ou pedir algo", short: "Buscar", placeholder: "O que você quer fazer? Ex.: trocar uma foto", dialog: "Busca do painel", close: "Fechar busca", page: "Nesta tela", task: "Quero…", section: "Seções", tag: "Etiqueta", openTag: "Abrir esta etiqueta", empty: "Não encontramos isso. Tente uma palavra, como «foto», «prêmio» ou «reclamação».", results: "{n} resultados", one: "1 resultado", move: "mover", enter: "abrir", esc: "fechar", index: "Índice da tela" },
  en: { open: "Search or ask for something", short: "Search", placeholder: "What do you want to do? e.g. change a photo", dialog: "Panel search", close: "Close search", page: "On this screen", task: "I want to…", section: "Sections", tag: "Tag", openTag: "Open this tag", empty: "We could not find that. Try one word, such as “photo”, “reward” or “complaint”.", results: "{n} results", one: "1 result", move: "move", enter: "open", esc: "close", index: "Screen index" },
} as const;

export function commandLocale(locale: string): CommandLocale {
  return locale === "en" || locale === "pt-BR" ? locale : "es-AR";
}

export function foldCommandText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Un UID de chip NFC son 14 dígitos hexadecimales; se acepta con espacios, guiones o dos puntos. */
export function readTagUid(query: string): string | null {
  const compact = query.replace(/[\s:-]/g, "").toUpperCase();
  return /^[0-9A-F]{14}$/.test(compact) ? compact : null;
}

const STOP_WORDS = new Set("a al de del el en la las lo los mi mis un una que quiero como para por o e do da os as um uma meu meus minha quero the my i to an of want".split(" "));

/** Primero lo que contiene todas las palabras; si nada las tiene, lo que coincide en parte («dar un premio» → premio). Pesa más el título que el detalle, y el comienzo de palabra que el medio. */
export function rankCommands(items: readonly CommandItem[], query: string): CommandItem[] {
  const all = foldCommandText(query).split(/\s+/).filter(Boolean);
  const words = all.filter((word) => !STOP_WORDS.has(word));
  const needles = words.length ? words : all;
  if (!needles.length) return [...items];
  const scored = items
    .map((item, order) => {
      const fields: Array<[string, number]> = [[foldCommandText(item.title), 6], [foldCommandText(item.keywords), 3], [foldCommandText(item.detail), 2]];
      let score = 0;
      let matched = 0;
      for (const word of needles) {
        let best = 0;
        for (const [text, weight] of fields) {
          const at = text.indexOf(word);
          if (at < 0) continue;
          const starts = at === 0 || text.split(/[^a-z0-9]+/).some((part) => part.startsWith(word));
          best = Math.max(best, starts ? weight * 2 : weight);
        }
        // Dos letras en medio de una palabra no dicen nada.
        if (!best || (word.length < 3 && best < 4)) continue;
        score += best;
        matched += 1;
      }
      return { item, order, score, complete: matched === needles.length };
    })
    .filter((entry) => entry.score > 0);
  const complete = scored.filter((entry) => entry.complete);
  return (complete.length ? complete : scored)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((entry) => entry.item);
}

export function buildTaskCommands(
  authorized: ReadonlyArray<{ destination: DashboardDestinationKey; href: string }>,
  locale: CommandLocale,
): CommandItem[] {
  const hrefs = new Map(authorized.map((item) => [item.destination, item.href]));
  return COMMAND_TASKS.flatMap((task) => {
    const href = hrefs.get(task.destination);
    if (!href) return [];
    const [title, detail] = task.text[locale];
    return [{ id: `task-${task.destination}`, kind: "task" as const, title, detail, href, keywords: task.keywords }];
  });
}
