export type Improvement = { title: string; text: string; href: string; action: string };
type Copy = { tab: string; heading: string; intro: string; items: readonly Improvement[] };

const PATHS = ["/analytics", "/loyalty/experiences", "/consumer-network/offers", "/loyalty/rewards", "/leads-tickets", "/consumer-network/overview"] as const;
const build = (tab: string, heading: string, intro: string, rows: readonly [string, string, string][]): Copy => ({
  tab, heading, intro, items: rows.map(([title, text, action], index) => ({ title, text, action, href: PATHS[index] })),
});

/** Mejoras de uso recientes, aparte de las notas de versión. Sólo incluye lo que ya está publicado. */
export const RECENT_IMPROVEMENTS: Record<"es-AR" | "en" | "pt-BR", Copy> = {
  "es-AR": build("Últimas mejoras", "Lo nuevo para trabajar más rápido", "Enero de 2027. Apretá Ctrl + K en cualquier pantalla para buscar una acción.", [
    ["Mirá qué pasó con cada lectura", "Un diagrama separa las lecturas válidas, repetidas y con alertas. Tocá una para ver sus eventos.", "Abrir Analítica"],
    ["Moderá todas tus reseñas", "Aparecen todas las que trae la consulta, con las pendientes primero, para aprobar, rechazar o responder.", "Ver reseñas"],
    ["Ofertas como las lee tu cliente", "Buscá, filtrá por estado y mirá al lado el texto de cada promoción.", "Ver ofertas"],
    ["Encontrá un beneficio al instante", "Buscador y filtros por activos, no publicados y sin stock.", "Ver beneficios"],
    ["Respondé desde la bandeja", "La lista y el detalle están juntos, con WhatsApp o correo a un toque cuando hay contacto.", "Abrir bandeja"],
    ["Tus clientes, en palabras simples", "Quiénes son, qué permiso te dieron y qué hicieron, sin términos técnicos.", "Ver clientes"],
  ]),
  en: build("Latest improvements", "New ways to work faster", "January 2027. Press Ctrl + K on any screen to search for an action.", [
    ["See what happened to each reading", "A diagram separates valid, repeated and flagged readings. Select one to see its events.", "Open Analytics"],
    ["Moderate all your reviews", "Every review returned is listed, pending ones first, ready to approve, reject or answer.", "View reviews"],
    ["Offers as your customer reads them", "Search, filter by status and read each promotion alongside.", "View offers"],
    ["Find a benefit instantly", "Search and filter by active, unpublished and out of stock.", "View benefits"],
    ["Reply from the inbox", "List and details side by side, with WhatsApp or email one tap away when a contact exists.", "Open inbox"],
    ["Your customers in plain words", "Who they are, what they allowed and what they did, without technical terms.", "View customers"],
  ]),
  "pt-BR": build("Últimas melhorias", "Novidades para trabalhar mais rápido", "Janeiro de 2027. Pressione Ctrl + K em qualquer tela para buscar uma ação.", [
    ["Veja o que aconteceu com cada leitura", "Um diagrama separa leituras válidas, repetidas e com alertas. Toque em uma para ver os eventos.", "Abrir Análise"],
    ["Modere todas as avaliações", "Todas as avaliações da consulta aparecem, com as pendentes primeiro, para aprovar, rejeitar ou responder.", "Ver avaliações"],
    ["Ofertas como seu cliente lê", "Busque, filtre por estado e veja ao lado o texto de cada promoção.", "Ver ofertas"],
    ["Encontre um benefício na hora", "Busca e filtros por ativos, não publicados e sem estoque.", "Ver benefícios"],
    ["Responda pela caixa de entrada", "Lista e detalhe juntos, com WhatsApp ou e-mail a um toque quando há contato.", "Abrir caixa"],
    ["Seus clientes em palavras simples", "Quem são, o que permitiram e o que fizeram, sem termos técnicos.", "Ver clientes"],
  ]),
};

export function recentImprovements(locale: string): Copy {
  return RECENT_IMPROVEMENTS[locale === "en" || locale === "pt-BR" ? locale : "es-AR"];
}
