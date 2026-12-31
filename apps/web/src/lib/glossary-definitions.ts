// Definiciones en lenguaje llano para quien visita /glossary por primera vez.
// Cada una dice qué es el concepto y hasta dónde llega: lo que la plataforma
// comprueba, lo que la marca declara y lo que nadie debería dar por probado.

export type GlossaryGroupId = "product" | "reading" | "digital" | "standards";

export type GlossaryDefinition = {
  id: string;
  group: GlossaryGroupId;
  term: string;
  def: string;
};

export type GlossaryDefinitionsCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  searchLabel: string;
  searchPlaceholder: string;
  clearLabel: string;
  filterLabel: string;
  all: string;
  groups: Record<GlossaryGroupId, string>;
  countOne: string;
  countMany: string;
  empty: string;
  standardsLink: string;
  guideLink: string;
  items: GlossaryDefinition[];
};

export type GlossaryLocale = "es-AR" | "pt-BR" | "en";

export const GLOSSARY_GROUP_ORDER: GlossaryGroupId[] = ["product", "reading", "digital", "standards"];

export const glossaryDefinitionsByLocale: Record<GlossaryLocale, GlossaryDefinitionsCopy> = {
  "es-AR": {
    eyebrow: "Glosario",
    title: "Definiciones en lenguaje llano",
    lead: "Los términos que vas a encontrar en la plataforma, explicados sin jerga. Buscá uno o recorrelos por tema.",
    searchLabel: "Buscar un término",
    searchPlaceholder: "Ej.: TagTamper, lote, QR",
    clearLabel: "Borrar la búsqueda",
    filterLabel: "Filtrar por tema",
    all: "Todos",
    groups: {
      product: "En el producto",
      reading: "En cada lectura",
      digital: "En lo digital",
      standards: "Normas y estándares",
    },
    countOne: "1 término",
    countMany: "{n} términos",
    empty: "No encontramos ese término. Probá con otra palabra o con menos letras.",
    standardsLink: "Ver el estado real de cada norma",
    guideLink: "Cómo los usamos al comunicar",
    items: [
      { id: "nfc", group: "product", term: "NFC", def: "Tecnología inalámbrica de muy corto alcance. Acercás el teléfono a la etiqueta y se abre una página, sin instalar ninguna app." },
      { id: "tap", group: "product", term: "Tap", def: "El gesto de acercar el teléfono a la etiqueta. Cada tap genera una lectura que la plataforma registra." },
      { id: "tag", group: "product", term: "Etiqueta (tag)", def: "El adhesivo o inserto con chip NFC que va en el producto, la tapa o el envase." },
      { id: "qr", group: "product", term: "Código QR", def: "Código impreso que se lee con la cámara. Usa la misma plataforma que el NFC y cubre los teléfonos que no tienen NFC." },
      { id: "ntag215", group: "product", term: "NTAG 215", def: "Chip NFC de entrada. Abre siempre el mismo enlace: sirve para contenido, campañas y garantías simples, sin evidencia criptográfica por lectura." },
      { id: "ntag424", group: "product", term: "NTAG 424 DNA", def: "Chip NFC con criptografía. En cada tap genera un código distinto que el servidor comprueba, de modo que un enlace copiado no cuenta como lectura nueva." },
      { id: "tagtamper", group: "product", term: "TagTamper", def: "Versión del NTAG 424 DNA con un lazo que se corta al abrir el envase. El chip informa si ese lazo está cerrado o abierto y la plataforma muestra el estado tal como lo reporta." },
      { id: "sun", group: "reading", term: "Mensaje dinámico (SUN)", def: "El dato que un chip seguro agrega al enlace en cada tap: un contador y un código de verificación que cambian cada vez. SUN es su nombre técnico." },
      { id: "antireplay", group: "reading", term: "Anti-replay", def: "Control que reconoce un enlace que ya fue leído. Si alguien lo reutiliza o lo comparte, la página lo muestra como registro histórico y no como lectura nueva." },
      { id: "verify", group: "reading", term: "Verify (validación)", def: "Comprueba el mensaje del chip, su vigencia y las señales de riesgo. Dice si el mensaje es válido; por sí sola no prueba autenticidad física, contenido, origen ni custodia." },
      { id: "declared", group: "reading", term: "Datos declarados", def: "Información que carga la marca: origen, varietal, fechas, historia. nexID la muestra tal como fue cargada; no la certifica." },
      { id: "passport", group: "digital", term: "Pasaporte digital (Passport)", def: "La página del producto que se abre con el tap: lote y origen declarados, historia, garantía y beneficios." },
      { id: "batch", group: "digital", term: "Lote", def: "Grupo de unidades producidas juntas. La marca carga los datos una vez y valen para todas las etiquetas de ese lote." },
      { id: "rights", group: "digital", term: "Derechos digitales (Rights)", def: "Lo que una persona puede hacer con su unidad: registrar titularidad, activar la garantía, usar beneficios o transferirla." },
      { id: "tokenization", group: "digital", term: "Tokenización", def: "Registrar esos derechos como un activo digital transferible. Es opcional y viene después de la validación, nunca antes." },
      { id: "gs1", group: "standards", term: "GS1 Digital Link", def: "Estándar que define cómo escribir el identificador de un producto (GTIN, lote, serie) dentro de un enlace web, para que un mismo código sirva en logística, comercio y consumidor." },
      { id: "dpp", group: "standards", term: "Pasaporte Digital de Producto (DPP)", def: "Registro digital que la Unión Europea exige por categoría de producto bajo el reglamento de ecodiseño (ESPR). Los requisitos y plazos se definen producto por producto." },
      { id: "elabel", group: "standards", term: "Etiqueta electrónica (e-label)", def: "Página con ingredientes y tabla nutricional a la que se llega por QR. En vinos, la norma europea pide que no tenga marketing ni rastree a quien la abre." },
    ],
  },
  "pt-BR": {
    eyebrow: "Glossário",
    title: "Definições em linguagem simples",
    lead: "Os termos que você vai encontrar na plataforma, explicados sem jargão. Busque um ou percorra por tema.",
    searchLabel: "Buscar um termo",
    searchPlaceholder: "Ex.: TagTamper, lote, QR",
    clearLabel: "Limpar a busca",
    filterLabel: "Filtrar por tema",
    all: "Todos",
    groups: {
      product: "No produto",
      reading: "Em cada leitura",
      digital: "No digital",
      standards: "Normas e padrões",
    },
    countOne: "1 termo",
    countMany: "{n} termos",
    empty: "Não encontramos esse termo. Tente outra palavra ou menos letras.",
    standardsLink: "Ver o estado real de cada norma",
    guideLink: "Como os usamos ao comunicar",
    items: [
      { id: "nfc", group: "product", term: "NFC", def: "Tecnologia sem fio de alcance muito curto. Você aproxima o celular da etiqueta e uma página se abre, sem instalar nenhum app." },
      { id: "tap", group: "product", term: "Tap", def: "O gesto de aproximar o celular da etiqueta. Cada tap gera uma leitura que a plataforma registra." },
      { id: "tag", group: "product", term: "Etiqueta (tag)", def: "O adesivo ou inserto com chip NFC que vai no produto, na tampa ou na embalagem." },
      { id: "qr", group: "product", term: "Código QR", def: "Código impresso lido pela câmera. Usa a mesma plataforma do NFC e atende os celulares que não têm NFC." },
      { id: "ntag215", group: "product", term: "NTAG 215", def: "Chip NFC de entrada. Abre sempre o mesmo link: serve para conteúdo, campanhas e garantias simples, sem evidência criptográfica por leitura." },
      { id: "ntag424", group: "product", term: "NTAG 424 DNA", def: "Chip NFC com criptografia. A cada tap gera um código diferente que o servidor confere, de modo que um link copiado não conta como leitura nova." },
      { id: "tagtamper", group: "product", term: "TagTamper", def: "Versão do NTAG 424 DNA com um laço que se rompe ao abrir a embalagem. O chip informa se esse laço está fechado ou aberto e a plataforma mostra o estado como foi reportado." },
      { id: "sun", group: "reading", term: "Mensagem dinâmica (SUN)", def: "O dado que um chip seguro acrescenta ao link a cada tap: um contador e um código de verificação que mudam todas as vezes. SUN é o nome técnico." },
      { id: "antireplay", group: "reading", term: "Anti-replay", def: "Controle que reconhece um link que já foi lido. Se alguém o reutiliza ou compartilha, a página o mostra como registro histórico, não como leitura nova." },
      { id: "verify", group: "reading", term: "Verify (validação)", def: "Confere a mensagem do chip, sua vigência e os sinais de risco. Diz se a mensagem é válida; sozinha não comprova autenticidade física, conteúdo, origem ou custódia." },
      { id: "declared", group: "reading", term: "Dados declarados", def: "Informação cadastrada pela marca: origem, variedade, datas, história. A nexID a exibe como foi cadastrada; não a certifica." },
      { id: "passport", group: "digital", term: "Passaporte digital (Passport)", def: "A página do produto que se abre com o tap: lote e origem declarados, história, garantia e benefícios." },
      { id: "batch", group: "digital", term: "Lote", def: "Grupo de unidades produzidas juntas. A marca cadastra os dados uma vez e eles valem para todas as etiquetas desse lote." },
      { id: "rights", group: "digital", term: "Direitos digitais (Rights)", def: "O que uma pessoa pode fazer com sua unidade: registrar titularidade, ativar a garantia, usar benefícios ou transferi-la." },
      { id: "tokenization", group: "digital", term: "Tokenização", def: "Registrar esses direitos como um ativo digital transferível. É opcional e vem depois da validação, nunca antes." },
      { id: "gs1", group: "standards", term: "GS1 Digital Link", def: "Padrão que define como escrever o identificador de um produto (GTIN, lote, série) dentro de um link web, para que o mesmo código sirva à logística, ao varejo e ao consumidor." },
      { id: "dpp", group: "standards", term: "Passaporte Digital de Produto (DPP)", def: "Registro digital que a União Europeia exige por categoria de produto sob o regulamento de ecodesign (ESPR). Requisitos e prazos são definidos produto a produto." },
      { id: "elabel", group: "standards", term: "Rótulo eletrônico (e-label)", def: "Página com ingredientes e tabela nutricional acessada por QR. Em vinhos, a norma europeia pede que não tenha marketing nem rastreie quem a abre." },
    ],
  },
  en: {
    eyebrow: "Glossary",
    title: "Plain-language definitions",
    lead: "The terms you will meet on the platform, explained without jargon. Search for one or browse by topic.",
    searchLabel: "Search for a term",
    searchPlaceholder: "e.g. TagTamper, batch, QR",
    clearLabel: "Clear search",
    filterLabel: "Filter by topic",
    all: "All",
    groups: {
      product: "On the product",
      reading: "On every read",
      digital: "On the digital side",
      standards: "Standards",
    },
    countOne: "1 term",
    countMany: "{n} terms",
    empty: "We could not find that term. Try another word or fewer letters.",
    standardsLink: "See the real status of each standard",
    guideLink: "How we use them when we communicate",
    items: [
      { id: "nfc", group: "product", term: "NFC", def: "Very short-range wireless technology. Hold your phone near the tag and a page opens, with no app to install." },
      { id: "tap", group: "product", term: "Tap", def: "The gesture of holding a phone near the tag. Each tap produces a read that the platform records." },
      { id: "tag", group: "product", term: "Tag", def: "The sticker or inlay with an NFC chip that goes on the product, the closure or the packaging." },
      { id: "qr", group: "product", term: "QR code", def: "A printed code read with the camera. It uses the same platform as NFC and covers phones without NFC." },
      { id: "ntag215", group: "product", term: "NTAG 215", def: "Entry-level NFC chip. It always opens the same link: good for content, campaigns and simple warranties, with no per-read cryptographic evidence." },
      { id: "ntag424", group: "product", term: "NTAG 424 DNA", def: "NFC chip with cryptography. Each tap produces a different code that the server checks, so a copied link does not count as a new read." },
      { id: "tagtamper", group: "product", term: "TagTamper", def: "A version of NTAG 424 DNA with a loop that breaks when the package is opened. The chip reports whether that loop is closed or open, and the platform shows the state as reported." },
      { id: "sun", group: "reading", term: "Dynamic message (SUN)", def: "The data a secure chip adds to the link on every tap: a counter and a verification code that change each time. SUN is its technical name." },
      { id: "antireplay", group: "reading", term: "Anti-replay", def: "A control that recognises a link that was already read. If someone reuses or shares it, the page shows it as a historical record, not as a new read." },
      { id: "verify", group: "reading", term: "Verify", def: "Checks the chip message, its validity window and risk signals. It tells you whether the message is valid; by itself it does not prove physical authenticity, contents, origin or custody." },
      { id: "declared", group: "reading", term: "Declared data", def: "Information entered by the brand: origin, varietal, dates, story. nexID displays it as entered; it does not certify it." },
      { id: "passport", group: "digital", term: "Digital passport", def: "The product page that opens on tap: declared batch and origin, story, warranty and benefits." },
      { id: "batch", group: "digital", term: "Batch", def: "A group of units produced together. The brand enters the data once and it applies to every tag in that batch." },
      { id: "rights", group: "digital", term: "Digital rights", def: "What a person can do with their unit: register ownership, activate the warranty, use benefits or transfer it." },
      { id: "tokenization", group: "digital", term: "Tokenization", def: "Recording those rights as a transferable digital asset. It is optional and comes after validation, never before." },
      { id: "gs1", group: "standards", term: "GS1 Digital Link", def: "A standard that defines how to write a product identifier (GTIN, batch, serial) inside a web link, so one code works for logistics, retail and consumers." },
      { id: "dpp", group: "standards", term: "Digital Product Passport (DPP)", def: "A digital record the European Union requires per product category under the ecodesign regulation (ESPR). Requirements and deadlines are set product by product." },
      { id: "elabel", group: "standards", term: "E-label", def: "A page with ingredients and nutrition facts reached through a QR code. For wine, the EU rule requires it to carry no marketing and not to track whoever opens it." },
    ],
  },
};

/** Minúsculas y sin tildes, para que "codigo" encuentre "Código" y "validacao" encuentre "validação". */
export function foldForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function filterGlossary(
  items: readonly GlossaryDefinition[],
  query: string,
  group: GlossaryGroupId | "all",
): GlossaryDefinition[] {
  const needle = foldForSearch(query);
  return items.filter((item) => {
    if (group !== "all" && item.group !== group) return false;
    if (!needle) return true;
    return foldForSearch(`${item.term} ${item.def}`).includes(needle);
  });
}

export type GlossaryHighlightPart = { text: string; match: boolean };

/**
 * Parte un texto en tramos para resaltar lo que coincide con la búsqueda,
 * ignorando tildes y mayúsculas pero devolviendo el texto original intacto.
 */
export function highlightParts(text: string, query: string): GlossaryHighlightPart[] {
  const needle = foldForSearch(query);
  if (!needle) return [{ text, match: false }];

  // Texto plegado carácter por carácter, guardando a qué posición original pertenece cada uno.
  let folded = "";
  const origin: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const piece = text[index].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    for (let k = 0; k < piece.length; k += 1) {
      folded += piece[k];
      origin.push(index);
    }
  }

  const parts: GlossaryHighlightPart[] = [];
  let cursor = 0;
  let from = 0;
  while (from <= folded.length - needle.length) {
    const hit = folded.indexOf(needle, from);
    if (hit === -1) break;
    const start = origin[hit];
    const end = origin[hit + needle.length - 1] + 1;
    if (start > cursor) parts.push({ text: text.slice(cursor, start), match: false });
    parts.push({ text: text.slice(Math.max(start, cursor), end), match: true });
    cursor = end;
    from = hit + needle.length;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
  return parts.length ? parts : [{ text, match: false }];
}
