export type PlatformVerticalId =
  | "agro"
  | "events"
  | "pharma"
  | "cosmetics"
  | "wine"
  | "bottle"
  | "luxury"
  | "sneaker"
  | "logistics"
  | "electronics"
  | "textile";

export type PlatformDemoVertical =
  | "seeds"
  | "bracelet"
  | "pharma"
  | "perfume"
  | "wine"
  | "bottle"
  | "luxury"
  | "sneaker"
  | "logistics"
  | "electronics"
  | "textile";

export type PlatformVerticalTone =
  | "emerald"
  | "amber"
  | "sky"
  | "rose"
  | "cyan"
  | "violet"
  | "lime"
  | "indigo"
  | "slate";

export type PlatformIconKey =
  | "sprout"
  | "ticket"
  | "pill"
  | "gem"
  | "shield"
  | "truck"
  | "package"
  | "sparkles"
  | "cpu"
  | "shirt"
  | "bottle"
  | "sneaker";

export type PlatformVertical = {
  id: PlatformVerticalId;
  demoVertical: PlatformDemoVertical;
  title: string;
  titleEn: string;
  titlePt: string;
  shortTitle: string;
  body: string;
  bodyEn: string;
  bodyPt: string;
  image: string;
  imageLight: string;
  tags: string[];
  metric: string;
  icon: PlatformIconKey;
  tone: PlatformVerticalTone;
};

export function demoLabHrefForVertical(vertical: PlatformDemoVertical) {
  return vertical === "perfume"
    ? "/demo-lab?profile=packaging"
    : `/demo-lab?vertical=${vertical}`;
}

export const platformVerticals: PlatformVertical[] = [
  {
    id: "agro",
    demoVertical: "seeds",
    title: "Agro & Alimentos",
    titleEn: "Agro & Food",
    titlePt: "Agro & Alimentos",
    shortTitle: "Agro",
    body: "Semillas, fitosanitarios, biológicos y alimentos con evidencia NFC, controles físicos configurables, uso responsable post-tap y datos de campo para CRM, ERP o Cropwise.",
    bodyEn: "Seeds, crop protection, biologicals and food with NFC evidence, configurable physical controls, responsible-use support and field data for CRM, ERP or Cropwise.",
    bodyPt: "Sementes, defensivos, biológicos e alimentos com evidência NFC, controles físicos configuráveis, suporte de uso responsável e dados de campo para CRM, ERP ou Cropwise.",
    image: "/sdk/verticals/agro-nfc-qr-traceability.webp",
    imageLight: "/sdk/verticals/light/premium-agro-light.webp",
    tags: ["424 DNA", "Tamper", "Webhook"],
    metric: "Canal + soporte",
    icon: "sprout",
    tone: "emerald",
  },
  {
    id: "events",
    demoVertical: "bracelet",
    title: "Eventos & Tickets",
    titleEn: "Events & Access",
    titlePt: "Eventos & Acesso",
    shortTitle: "Eventos",
    body: "Pulseras, tickets, cashless, zonas VIP, consumos y capacidad en vivo con controles de replay o copia según el portador y la política configurada.",
    bodyEn: "Wristbands, tickets, cashless, VIP zones, consumption and live capacity with replay or copy controls subject to the carrier and configured policy.",
    bodyPt: "Pulseiras, ingressos, cashless, zonas VIP, consumos e capacidade ao vivo com controles de replay ou cópia conforme o portador e a política configurada.",
    image: "/sdk/verticals/events-nfc-qr-access.webp",
    imageLight: "/sdk/verticals/light/premium-events-light-enterprise.webp",
    tags: ["NFC", "QR", "POS"],
    metric: "Tap + acceso",
    icon: "ticket",
    tone: "amber",
  },
  {
    id: "pharma",
    demoVertical: "pharma",
    title: "Pharma & Salud",
    titleEn: "Pharma & Health",
    titlePt: "Pharma & Saude",
    shortTitle: "Salud",
    body: "Evidencia del mensaje NFC/QR, prospecto digital, lote declarado, recall por unidad y eventos de cadena de frio reportados.",
    bodyEn: "NFC/QR message evidence, digital leaflets, declared batches, unit recall and reported cold-chain events.",
    bodyPt: "Evidência da mensagem NFC/QR, bula digital, lote declarado, recall por unidade e eventos de cadeia fria reportados.",
    image: "/sdk/pharma-authentication-pack.webp",
    imageLight: "/sdk/verticals/light/premium-pharma-agro-light-enterprise.webp",
    tags: ["QR", "NFC", "Recall"],
    metric: "Recall listo",
    icon: "pill",
    tone: "sky",
  },
  {
    id: "cosmetics",
    demoVertical: "perfume",
    title: "Packaging conectado",
    titleEn: "Connected Packaging",
    titlePt: "Packaging conectado",
    shortTitle: "Packaging",
    body: "Cajas, estuches y envases, como Estuche Aurora, con pasaporte digital de materiales, lote, cuidados y circularidad.",
    bodyEn: "Boxes, cases and containers, such as Estuche Aurora, with a digital passport for materials, batch, care and circularity.",
    bodyPt: "Caixas, estojos e recipientes, como Estuche Aurora, com passaporte digital de materiais, lote, cuidados e circularidade.",
    image: "/sdk/verticals/cosmetics-nfc-qr-tamper.webp",
    imageLight: "/sdk/verticals/light/premium-beauty-light.webp",
    tags: ["NFC", "QR", "Tamper"],
    metric: "DPP + circularidad",
    icon: "sparkles",
    tone: "rose",
  },
  {
    id: "wine",
    demoVertical: "wine",
    title: "Vinos & Spirits",
    titleEn: "Wine & Spirits",
    titlePt: "Vinhos & Spirits",
    shortTitle: "Vinos",
    body: "Botellas premium con NTAG 424 DNA TT, tail de apertura, passport, ownership y exportacion.",
    bodyEn: "Premium bottles with NTAG 424 DNA TT, opening tail, passport, ownership and export control.",
    bodyPt: "Garrafas premium com NTAG 424 DNA TT, tail de abertura, passport, ownership e exportacao.",
    image: "/sdk/verticals/wine-spirits-424-tt.webp",
    imageLight: "/sdk/verticals/light/premium-wine-light.webp",
    tags: ["424 DNA", "Tail", "SUN"],
    metric: "424 TT",
    icon: "shield",
    tone: "cyan",
  },
  {
    id: "luxury",
    demoVertical: "luxury",
    title: "Retail & Lujo",
    titleEn: "Luxury & Retail",
    titlePt: "Luxo & Retail",
    shortTitle: "Lujo",
    body: "Identidad digital por unidad, garantía, reventa declarada, experiencias exclusivas y fidelización premium. La evidencia NFC/QR no certifica por sí sola la autenticidad física.",
    bodyEn: "Per-item digital identity, warranty, declared resale, exclusive experiences and premium loyalty. NFC/QR evidence does not by itself certify physical authenticity.",
    bodyPt: "Identidade digital por unidade, garantia, revenda declarada, experiências exclusivas e fidelização premium. A evidência NFC/QR não certifica, por si só, a autenticidade física.",
    image: "/sdk/verticals/luxury-nfc-qr-tamper.webp",
    imageLight: "/sdk/verticals/light/premium-beauty-light.webp",
    tags: ["NFC", "QR", "Cert"],
    metric: "Ownership",
    icon: "gem",
    tone: "violet",
  },
  {
    id: "sneaker",
    demoVertical: "sneaker",
    title: "Zapatillas & Calzado",
    titleEn: "Sneakers & Footwear",
    titlePt: "Tenis & Calcados",
    shortTitle: "Calzado",
    body: "Drop conectado con evidencia del tag, control de reventa, registro de propiedad digital y beneficios de club. La validación del mensaje NFC no autentica por sí sola el calzado físico.",
    bodyEn: "Connected drop with tag evidence, resale controls, a digital ownership record and club benefits. NFC message validation does not by itself authenticate the physical footwear.",
    bodyPt: "Drop conectado com evidência do tag, controle de revenda, registro de propriedade digital e benefícios do clube. A validação da mensagem NFC não autentica, por si só, o calçado físico.",
    image: "/sdk/verticals/sneaker-nfc-qr-tamper.webp",
    imageLight: "/sdk/verticals/light/premium-sneaker-light-enterprise.webp",
    tags: ["424 DNA", "Drop", "Cert"],
    metric: "Drop conectado",
    icon: "sneaker",
    tone: "indigo",
  },
  {
    id: "bottle",
    demoVertical: "bottle",
    title: "Envases inteligentes & Refill",
    titleEn: "Smart Packaging & Refill",
    titlePt: "Embalagens inteligentes & Refill",
    shortTitle: "Envases",
    body: "Envases retornables, refill, aguas, bebidas funcionales y packaging circular con GS1/QR, NFC opcional, retorno e incentivos.",
    bodyEn: "Reusable bottles, refill, water, functional drinks and circular packaging with GS1/QR, optional NFC, returns and incentives.",
    bodyPt: "Embalagens retornaveis, refill, aguas, bebidas funcionais e packaging circular com GS1/QR, NFC opcional, retorno e incentivos.",
    image: "/sdk/verticals/beverages-bottle-nfc-qr.webp",
    imageLight: "/sdk/verticals/light/premium-bottle-light-enterprise.webp",
    tags: ["GS1", "QR", "NFC"],
    metric: "Refill + retorno",
    icon: "bottle",
    tone: "sky",
  },
  {
    id: "logistics",
    demoVertical: "logistics",
    title: "Logistica & Cadena Fria",
    titleEn: "Logistics & Cold Chain",
    titlePt: "Logistica & Cadeia Fria",
    shortTitle: "Logística",
    body: "Pallets, cajas, UHF/RFID, QR, NFC y sensores para eventos de ruta y temperatura reportados y auditables. Sin evidencia explícita, no prueba ruta física ni custodia.",
    bodyEn: "Pallets, cartons, UHF/RFID, QR, NFC and sensors for reported, auditable route and temperature events. Without explicit evidence, it does not prove the physical route or custody.",
    bodyPt: "Pallets, caixas, UHF/RFID, QR, NFC e sensores para eventos de rota e temperatura reportados e auditáveis. Sem evidência explícita, não comprova rota física nem custódia.",
    image: "/sdk/verticals/logistics-uhf-nfc-qr.webp",
    imageLight: "/sdk/verticals/light/premium-logistics-light-enterprise.webp",
    tags: ["UHF", "NFC", "Temp"],
    metric: "UHF + IoT",
    icon: "truck",
    tone: "lime",
  },
  {
    id: "electronics",
    demoVertical: "electronics",
    title: "Electronica & Garantia",
    titleEn: "Electronics & Warranty",
    titlePt: "Eletronica & Garantia",
    shortTitle: "Electrónica",
    body: "Serializacion, propiedad, garantia, soporte postventa y reclamos antifraude por unidad.",
    bodyEn: "Serialization, ownership, warranty, post-sale support and anti-fraud claims per unit.",
    bodyPt: "Serializacao, ownership, garantia, suporte pos-venda e reclamos antifraude por unidade.",
    image: "/sdk/verticals/electronics-warranty-nfc-qr.webp",
    imageLight: "/sdk/verticals/light/premium-electronics-light-enterprise.webp",
    tags: ["QR", "NFC", "DPP"],
    metric: "Warranty",
    icon: "cpu",
    tone: "indigo",
  },
  {
    id: "textile",
    demoVertical: "textile",
    title: "Textil & DPP",
    titleEn: "Textile & DPP",
    titlePt: "Textil & DPP",
    shortTitle: "Textil",
    body: "Pasaporte digital de producto, origen, composicion, cuidado conectado y reventa verificable.",
    bodyEn: "Digital product passport, origin, composition, connected care and verified resale.",
    bodyPt: "Passaporte digital de produto, origem, composicao, cuidado conectado e revenda verificavel.",
    image: "/sdk/verticals/textile-dpp-nfc-qr.webp",
    imageLight: "/sdk/verticals/light/premium-textile-light-enterprise.webp",
    tags: ["QR", "NFC", "DPP"],
    metric: "EU DPP",
    icon: "shirt",
    tone: "slate",
  },
];

export const platformTrustedBy = ["Bodegas", "Agro empresas", "Farmalab", "Retail Group", "Logic Cargo", "Eventos VIP"];

export const traceabilityGlobePoints = [
  { city: "Mendoza", country: "Argentina", lat: -32.8895, lng: -68.8458, scans: 4820, risk: 0, status: "origin", vertical: "wine" },
  { city: "Córdoba", country: "Argentina", lat: -31.4201, lng: -64.1888, scans: 1240, risk: 0, status: "tap", vertical: "agro" },
  { city: "São Paulo", country: "Brasil", lat: -23.5505, lng: -46.6333, scans: 2190, risk: 3, status: "risk", vertical: "events" },
  { city: "Miami", country: "Estados Unidos", lat: 25.7617, lng: -80.1918, scans: 3180, risk: 0, status: "export", vertical: "luxury" },
  { city: "Zúrich", country: "Suiza", lat: 47.3769, lng: 8.5417, scans: 980, risk: 0, status: "passport", vertical: "wine" },
  { city: "Madrid", country: "España", lat: 40.4168, lng: -3.7038, scans: 1680, risk: 0, status: "dpp", vertical: "textile" },
  { city: "Bogotá", country: "Colombia", lat: 4.711, lng: -74.0721, scans: 740, risk: 1, status: "cold-chain", vertical: "pharma" },
] as const;

export const traceabilityGlobeRoutes = [
  { fromLat: -32.8895, fromLng: -68.8458, toLat: 47.3769, toLng: 8.5417, tone: "info" as const, label: "Exportación premium" },
  { fromLat: -31.4201, fromLng: -64.1888, toLat: -23.5505, toLng: -46.6333, tone: "warn" as const, label: "Riesgo de canal" },
  { fromLat: -32.8895, fromLng: -68.8458, toLat: 25.7617, toLng: -80.1918, tone: "info" as const, label: "Ruta retail" },
  { fromLat: 4.711, fromLng: -74.0721, toLat: 40.4168, toLng: -3.7038, tone: "info" as const, label: "Pasaporte digital" },
] as const;
