import Link from "next/link";
import type { Metadata } from "next";
import { DocsIntegrationConsole, DocsSectionNavigation } from "./docs-integration-console";
import { JsonLd } from "../../components/json-ld";
import { MarketingPageIntro } from "../../components/marketing-page-intro";
import { productExitHref } from "../../components/product-exit-link";
import { PublicLinkChip } from "../../components/public-link-chip";
import { PublicSiteHeader } from "../../components/public-site-header";
import { Card } from "@product/ui";
import { getWebI18n } from "../../lib/locale";
import { legacyInstitutionalVideo } from "../../lib/institutional-video";
import { NEXID_SDK_ASYNCAPI_URL, NEXID_SDK_OPENAPI_URL } from "../../lib/sdk-public-contract";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Hexagon,
  Layers3,
  Network,
  Rocket,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Docs | nexID enterprise trust architecture",
  description: "Technical and commercial documentation for nexID product identity, NFC/QR verification, DPP-ready event models, trust layers, rollout and API integration.",
  openGraph: {
    title: "Docs | nexID",
    description: "Explore nexID architecture, trust layers, rollout, API routes, DPP model and enterprise FAQ.",
    images: [{ url: "/opengraph-image?surface=docs&campaign=enterprise", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Docs | nexID",
    images: ["/twitter-image?surface=docs&campaign=enterprise"],
  },
};

type DocsCopy = {
  eyebrow: string;
  title: string;
  description: string;
  simpleFlowEyebrow: string;
  simpleFlowTitle: string;
  simpleFlowBody: string;
  simpleFlow: string[];
  pillarsTitle: string;
  pillars: string[];
  chipTitle: string;
  chipRows: Array<{ chip: string; bestFor: string; avoid: string }>;
  apiTitle: string;
  apiIntro: string;
  apiRoutes: Array<{ method: string; path: string; detail: string }>;
  packsTitle: string;
  packs: string[];
  rolloutTitle: string;
  rolloutBullets: string[];
  revenueTitle: string;
  revenueBullets: string[];
  roadmapTitle: string;
  roadmapBullets: string[];
  trustOpsTitle: string;
  trustOpsBullets: string[];
  actionsTitle: string;
  quickJumpTitle: string;
  faqTitle: string;
  faqItems: Array<{ q: string; a: string }>;
  strategyTitle: string;
  strategyBody: string;
  stackPage: string;
  audiencesPage: string;
  glossaryPage: string;
  demoPage: string;
  jumpPillars: string;
  jumpChipProfiles: string;
  jumpApi: string;
  jumpRollout: string;
  jumpTrustLayers: string;
  jumpFaq: string;
  jumpStrategy: string;
  jumpActions: string;
  exploreTitle: string;
  exploreLinks: Array<{ label: string; href: string }>;
  openAssistant: string;
  talkAgent: string;
  bookDemo: string;
  openLab: string;
};

const trustLayerDocLinks: Record<string, { href: string; label: string; display: string }> = {
  "blockchain-architecture.md": { href: "/docs#trust-layers", label: "Architecture", display: "Trust architecture" },
  "offline-nfc-validation.md": { href: "/demo-lab?scenario=offline-verifier", label: "Offline demo", display: "Offline validation" },
  "offline-verifier-architecture.md": { href: "/demo-lab?scenario=offline-verifier", label: "Verifier flow", display: "Offline verifier" },
  "polygon-ownership-layer.md": { href: "/demo-lab?scenario=polygon-ownership", label: "Polygon demo", display: "Ownership Polygon" },
  "iota-proof-audit-layer.md": { href: "/proof/verify", label: "Proof verifier", display: "Proof IOTA" },
  "enterprise-trust-faq.md": { href: "/docs#trust-layers", label: "FAQ", display: "Enterprise FAQ" },
  "dpp-event-model.md": { href: "/demo-lab?scenario=dual-proof", label: "DPP demo", display: "DPP event model" },
};

const docsCopy: Record<"es-AR" | "pt-BR" | "en", DocsCopy> = {
  "es-AR": {
    eyebrow: "Guía de producto",
    title:
      "nexID explicado sin jerga: evidencia digital y postventa desde un toque",
    description:
      "No vendemos chips sueltos ni blockchain como moda. Validamos mensajes NFC/SUN, mostramos lote y origen declarados, reportamos TT cuando existe y habilitamos garantías, beneficios, certificados o ownership digital cuando la política lo permite. Eso no prueba por sí solo el objeto físico.",
    simpleFlowEyebrow: "Arquitectura simple",
    simpleFlowTitle: "La arquitectura en una frase",
    simpleFlowBody:
      "Una referencia de producto declarada se asocia a una identidad digital; cada toque valida el mensaje disponible, muestra evidencia acotada y abre el siguiente paso permitido por política.",
    simpleFlow: [
      "Referencia + lote + imágenes declaradas",
      "NFC o QR seguro",
      "Tap con resultado claro",
      "Pasaporte, garantía, beneficios y certificado",
    ],
    pillarsTitle: "Cómo está armado el producto",
    pillars: [
      "Línea BASIC (NTAG215): volumen, UX por toque, activaciones y control operativo.",
      "Línea SECURE (NTAG 424 DNA): autenticación criptográfica del mensaje, resistencia a clonación del tag y evidencia verificable. TagTamper reporta estado del circuito cuando está correctamente integrado.",
      "nexID OS: emisión, API de validación, panel, webhooks y canal para resellers y marca blanca.",
      "Funciona con NFC y con QR desde el diseño: el QR cubre los teléfonos y envases donde el NFC no llega.",
    ],
    chipTitle: "Qué chip conviene para cada caso",
    chipRows: [
      {
        chip: "NTAG215",
        bestFor:
          "Eventos, activaciones, garantías, fidelización, captación de contactos y contenido por toque.",
        avoid: "No alcanza para antifraude exigente ni para vouchers con valor monetario.",
      },
      {
        chip: "NTAG 424 DNA",
        bestFor:
          "Mensajes SUN/SDM autenticados, documentos, vouchers seguros y control de canal.",
        avoid: "No mide temperatura ni cadena de frío por sí solo.",
      },
      {
        chip: "NTAG 424 DNA TagTamper",
        bestFor:
          "Evidencia del estado del circuito de cierre: vinos, cosmética premium y envases farmacéuticos.",
        avoid: "No suma donde el estado físico del envase no importa.",
      },
    ],
    apiTitle: "API enterprise para operación real",
    apiIntro:
      "Rutas para salud, validación criptográfica, CRM comercial, eventos operativos y orquestación multi-tenant.",
    apiRoutes: [
      {
        method: "GET",
        path: "/health",
        detail: "Estado del backend para uptime checks.",
      },
      {
        method: "GET",
        path: "Passport validation",
        detail:
          "Validación SDM/SUN para tags seguros; endpoint exacto redacted en documentación pública.",
      },
      {
        method: "POST",
        path: "/assistant/chat",
        detail: "Asistente comercial: responde consultas y registra contactos, tickets y pedidos.",
      },
      {
        method: "GET/POST",
        path: "Private CRM endpoint",
        detail:
          "CRM de seguimiento comercial para administradores; ruta interna no publicada.",
      },
      {
        method: "POST",
        path: "Sandbox pack loader",
        detail: "Carga paquetes verticales en ambiente sandbox controlado.",
      },
      {
        method: "POST",
        path: "Sandbox validation runner",
        detail:
          "Ejecuta una validación NFC simulada para pruebas de demostración, sin tratarla como evidencia productiva.",
      },
    ],
    packsTitle: "Por dónde conviene empezar",
    packs: [
      "1) Wine Secure: vinos y espirituosas premium, el caso más directo para empezar.",
      "2) Events Basic + Events Secure: de la activación masiva al acceso con evidencia, en el mismo rubro.",
      "3) Docs & Presence Secure: credenciales, certificados y presencia declarada por evento.",
      "Lo que sigue: Cosmetics Secure y exportadores que se preparan para el pasaporte digital europeo (DPP).",
    ],
    rolloutTitle: "Cómo se opera un piloto y un despliegue",
    rolloutBullets: [
      "Crear batch por cliente/campaña con batch_id, SKU, cantidad esperada y perfil de seguridad definidos.",
      "Entregar al proveedor un spec cerrado: chip, URL template, custodia de claves, formato CSV manifest, banco visual (image_url/label_image_url/model_url/gallery_urls) y criterio de activación.",
      "Importar manifest solo si el batch_id del archivo coincide exactamente con el batch creado en plataforma.",
      "Operar estados planned / imported / active para detectar diferencias antes de escalar a 10k/50k unidades.",
    ],
    revenueTitle: "Cómo se cobra",
    revenueBullets: [
      "Puesta en marcha o piloto: relevamiento, diseño del caso, alta y activación.",
      "Etiquetas: tags, inlays, tarjetas o precintos según el formato; son el soporte, no el centro del servicio.",
      "Plataforma y uso: validaciones, certificados, reclamos de titularidad, alertas, analítica y automatizaciones.",
      "Canal y marca blanca: participación en ingresos y operación multiempresa para distribuidores.",
    ],
    roadmapTitle: "Hoja de ruta técnica",
    roadmapBullets: [
      "Hoy: NTAG215 + NTAG 424 DNA; TagTamper cuando el estado reportado del circuito aporta valor.",
      "Siguiente fase: una línea intermedia con StatusDetect para detectar estado sin batería.",
      "Siempre: NFC, QR de respaldo y un modelo de datos pensado para el pasaporte digital de producto.",
    ],
    trustOpsTitle: "Cómo funciona cada capa de confianza",
    trustOpsBullets: [
      "Polygon puede registrar un título de ownership digital y el control de una wallet cuando identidad, compra y política fueron aprobadas. La transacción no prueba propiedad, custodia ni autenticidad del objeto físico y no registra cada toque.",
      "IOTA puede anclar evidencia seleccionada de cadena de suministro como hashes o Merkle roots cuando la política de auditoría lo exige. No enviamos datos privados ni cada lectura individual on-chain.",
      "El paquete de operaciones de proveedor entrega los permisos necesarios para encodear chips por sub-lote y canal cifrado. El proveedor nunca recibe acceso al sistema central.",
      "Un verificador controlado puede validar localmente evidencia del mensaje y mostrar un resultado provisional. Al recuperar señal, el backend confirma replay, política y auditoría; ownership y garantía siguen flujos separados.",
    ],
    actionsTitle: "Siguientes pasos",
    quickJumpTitle: "Explorar rápido",
    faqTitle: "Preguntas frecuentes",
    faqItems: [
      {
        q: "¿Qué problema resuelve para una marca premium?",
        a: "Permite mostrar evidencia de confianza por unidad, saber dónde se valida, reducir fraude, recuperar datos propios del consumidor y abrir una relación postventa después de la compra.",
      },
      {
        q: "¿Qué ve el consumidor final?",
        a: "Una pantalla simple: resultado del mensaje NFC/SUN, origen y lote declarados, TT reportado cuando existe, garantía, beneficios y, si corresponde, certificado u ownership digital.",
      },
      {
        q: "¿Cómo se empieza sin hacer un proyecto enorme?",
        a: "Con un piloto sobre una línea, lote o edición: banco de fotos, reglas de claim, tags o QR, portal mobile, dashboard y métricas de uso.",
      },
      {
        q: "¿nexID vende chips NFC?",
        a: "No. nexID vende infraestructura para emitir y operar identidades digitales asociadas a referencias declaradas, y validar mensajes de carriers NFC o QR.",
      },
      {
        q: "¿Sirve solo para antifraude?",
        a: "No. También habilita propiedad digital, acceso, garantías, vouchers, trazabilidad y analytics.",
      },
      {
        q: "¿Tokenización y autenticación son lo mismo?",
        a: "No. La validación criptográfica comprueba el mensaje del tag y sus reglas; la tokenización registra derechos digitales. Ninguna prueba por sí sola el objeto físico.",
      },
      {
        q: "¿Se puede usar con QR?",
        a: "Sí. Un backend único puede operar NFC y QR como fallback según cada contexto.",
      },
      {
        q: "¿Sirve solo para vino?",
        a: "No. También aplica a eventos, documentos, credenciales, cosmética, lujo y sector público.",
      },
    ],
    strategyTitle: "Para seguir leyendo",
    strategyBody:
      "Dos páginas que amplían esta guía: la diferencia entre validación, pasaporte y derechos digitales, y cómo se aplica nexID según quién decide.",
    stackPage: "Ver pila Verify → Passport → Rights",
    audiencesPage:
      "Ver nexID por audiencia (marca, integrador, sector público, cliente final)",
    glossaryPage: "Abrir el glosario",
    demoPage: "Ver entorno guiado",
    jumpPillars: "Producto",
    jumpChipProfiles: "Perfiles de chip",
    jumpApi: "API",
    jumpRollout: "Despliegue",
    jumpTrustLayers: "Capas de confianza",
    jumpFaq: "Preguntas",
    jumpStrategy: "Más lecturas",
    jumpActions: "Siguientes pasos",
    exploreTitle: "Conectar esta lectura con el resto del sitio",
    exploreLinks: [
      { label: "Ir al stack Verify → Passport → Rights", href: "/stack" },
      { label: "Abrir el glosario", href: "/glossary" },
      { label: "Ver entorno guiado", href: "/demo" },
      { label: "Ver nexID por audiencia", href: "/audiences" },
    ],
    openAssistant: "Abrir BotIA",
    talkAgent: "Hablar con agente (WhatsApp)",
    bookDemo: "Agendar demo",
    openLab: "Abrir laboratorio",
  },
  "pt-BR": {
    eyebrow: "Guia de produto",
    title: "nexID explicada sem jargão: evidência digital e pós-venda a partir de um toque",
    description:
      "Não vendemos chips isolados: validamos mensagens NFC/SUN, organizamos dados declarados e operamos eventos digitais reportados sem afirmar o objeto físico.",
    simpleFlowEyebrow: "Arquitetura simples",
    simpleFlowTitle: "A arquitetura em uma frase",
    simpleFlowBody:
      "Uma referência de produto declarada recebe identidade digital; cada toque valida a mensagem disponível, mostra evidência limitada e abre o próximo passo permitido por política.",
    simpleFlow: [
      "Referência + lote + imagens declaradas",
      "NFC ou QR seguro",
      "Toque com resultado claro",
      "Passaporte, garantia, benefícios e certificado",
    ],
    pillarsTitle: "Como o produto é organizado",
    pillars: [
      "Linha BASIC (NTAG215): volume, UX por toque e operação.",
      "Linha SECURE (NTAG 424 DNA): autenticação criptográfica da mensagem e evidência verificável. TagTamper informa o estado do circuito quando está corretamente integrado.",
      "nexID OS: emissão, API de validação, painel, webhooks e canal para revendas e marca branca.",
      "Funciona com NFC e com QR desde o projeto: o QR cobre os celulares e embalagens onde o NFC não chega.",
    ],
    chipTitle: "Qual chip convém para cada caso",
    chipRows: [
      {
        chip: "NTAG215",
        bestFor: "Eventos, ativações, garantias, fidelização e conteúdo por toque.",
        avoid: "Não basta para antifraude exigente nem para vouchers com valor monetário.",
      },
      {
        chip: "NTAG 424 DNA",
        bestFor:
          "Mensagens SUN/SDM autenticadas, documentos e vouchers sensíveis.",
        avoid: "Não mede temperatura nem cadeia de frio sozinho.",
      },
      {
        chip: "NTAG 424 DNA TagTamper",
        bestFor:
          "Evidência do estado do circuito de selo/fecho: vinho, cosméticos premium e embalagens farmacêuticas.",
        avoid: "Não agrega onde o estado físico da embalagem não importa.",
      },
    ],
    apiTitle: "API enterprise para operação",
    apiIntro:
      "Rotas para saúde, validação criptográfica, CRM comercial, eventos operacionais e orquestração multi-tenant.",
    apiRoutes: [
      {
        method: "GET",
        path: "/health",
        detail: "Saúde do backend para uptime.",
      },
      {
        method: "GET",
        path: "Passport validation",
        detail:
          "Validação SDM/SUN para tags seguras; endpoint exato redacted na documentação pública.",
      },
      {
        method: "POST",
        path: "/assistant/chat",
        detail: "Assistente comercial: responde consultas e registra contatos, chamados e pedidos.",
      },
      {
        method: "GET/POST",
        path: "Private CRM endpoint",
        detail: "CRM de acompanhamento comercial para administradores; rota interna não publicada.",
      },
      {
        method: "POST",
        path: "Sandbox pack loader",
        detail: "Carrega pacotes verticais em ambiente sandbox controlado.",
      },
      {
        method: "POST",
        path: "Sandbox validation runner",
        detail:
          "Executa uma validação NFC simulada para testes de demonstração, sem tratá-la como evidência produtiva.",
      },
    ],
    packsTitle: "Por onde convém começar",
    packs: [
      "1) Wine Secure: vinhos e destilados premium, o caso mais direto para começar.",
      "2) Events Basic + Events Secure: da ativação em massa ao acesso com evidência, no mesmo setor.",
      "3) Docs & Presence Secure: credenciais, certificados e presença declarada por evento.",
      "Em seguida: Cosmetics Secure e exportadores que se preparam para o passaporte digital europeu (DPP).",
    ],
    rolloutTitle: "Como se opera um piloto e uma implantação",
    rolloutBullets: [
      "Criar batch por cliente/campanha com batch_id, SKU, volume esperado e perfil de segurança definidos.",
      "Enviar ao fornecedor um spec fechado: chip, URL template, custódia de chaves, formato CSV manifest, banco visual (image_url/label_image_url/model_url/gallery_urls) e critério de ativação.",
      "Importar manifest apenas se o batch_id do arquivo coincidir exatamente com o batch criado na plataforma.",
      "Operar estados planned / imported / active para detectar diferenças antes de escalar para 10k/50k unidades.",
    ],
    revenueTitle: "Como se cobra",
    revenueBullets: [
      "Implantação ou piloto: levantamento, desenho do caso, cadastro e ativação.",
      "Etiquetas: tags, inlays, cartões ou lacres conforme o formato; são o suporte, não o centro do serviço.",
      "Plataforma e uso: validações, certificados, solicitações de titularidade, alertas, análises e automações.",
      "Canal e marca branca: participação na receita e operação multiempresa para distribuidores.",
    ],
    roadmapTitle: "Roadmap técnico",
    roadmapBullets: [
      "Hoje: NTAG215 + NTAG 424 DNA; TagTamper quando o estado reportado do circuito agrega valor.",
      "Próxima fase: uma linha intermediária com StatusDetect para detectar estado sem bateria.",
      "Sempre: NFC, QR de apoio e um modelo de dados pensado para o passaporte digital de produto.",
    ],
    trustOpsTitle: "Como funciona cada camada de confiança",
    trustOpsBullets: [
      "Polygon pode registrar um título de ownership digital e o controle de uma wallet quando identidade, compra e política forem aprovadas. A transação não prova propriedade, custódia ou autenticidade do objeto físico e não registra cada toque.",
      "IOTA pode ancorar evidências selecionadas da cadeia como hashes ou Merkle roots quando a política de auditoria exige. Não enviamos dados privados nem cada leitura individual on-chain.",
      "O pacote de operações do fornecedor entrega as permissões necessárias para gravar chips por sublote e canal cifrado. O fornecedor nunca recebe acesso ao sistema central.",
      "Um verificador controlado pode validar localmente a evidência da mensagem e mostrar um resultado provisório. Ao recuperar o sinal, o backend confirma replay, política e auditoria; titularidade e garantia seguem fluxos separados.",
    ],
    actionsTitle: "Próximos passos",
    quickJumpTitle: "Explorar rápido",
    faqTitle: "Perguntas frequentes",
    faqItems: [
      {
        q: "Que problema resolve para uma marca premium?",
        a: "Permite mostrar evidência digital por unidade, registrar onde a leitura foi informada, reduzir risco de fraude e abrir uma relação pós-venda. O impacto deve ser medido no piloto.",
      },
      {
        q: "O que o consumidor final vê?",
        a: "Uma tela simples: resultado da mensagem NFC, dados declarados de origem e lote, estado TT quando disponível, garantia, benefícios e, quando fizer sentido, certificado ou titularidade digital.",
      },
      {
        q: "Como começar sem um projeto enorme?",
        a: "Com um piloto em uma linha, lote ou edição: banco de fotos, regras de claim, tags ou QR, portal mobile, dashboard e métricas de uso.",
      },
      {
        q: "A nexID vende chips NFC?",
        a: "Não. A nexID fornece infraestrutura para emitir e operar identidades digitais associadas a referências declaradas e validar mensagens de carriers NFC ou QR.",
      },
      {
        q: "Serve só para antifraude?",
        a: "Não. Também habilita titularidade digital, acesso, garantia, vouchers, rastreabilidade e analytics.",
      },
      {
        q: "Tokenização e autenticação são iguais?",
        a: "Não. A validação criptográfica comprova a mensagem do tag e suas regras; a tokenização registra direitos digitais. Nenhuma delas comprova sozinha o objeto físico.",
      },
      {
        q: "Pode usar com QR?",
        a: "Sim. Um backend único opera NFC e QR como fallback.",
      },
      {
        q: "Serve só para vinho?",
        a: "Não. Também aplica a eventos, documentos, credenciais, cosméticos, luxo e governo.",
      },
    ],
    strategyTitle: "Para continuar lendo",
    strategyBody:
      "Duas páginas que ampliam este guia: a diferença entre validação, passaporte e direitos digitais, e como a nexID se aplica conforme quem decide.",
    stackPage: "Ver pilha Verify → Passport → Rights",
    audiencesPage:
      "Ver a nexID por audiência (marca, integrador, setor público, cliente final)",
    glossaryPage: "Abrir o glossário",
    demoPage: "Ver ambiente guiado",
    jumpPillars: "Produto",
    jumpChipProfiles: "Perfis de chip",
    jumpApi: "API",
    jumpRollout: "Implantação",
    jumpTrustLayers: "Camadas de confiança",
    jumpFaq: "Perguntas",
    jumpStrategy: "Mais leituras",
    jumpActions: "Próximos passos",
    exploreTitle: "Conectar esta leitura com o restante do site",
    exploreLinks: [
      { label: "Ir para o stack Verify → Passport → Rights", href: "/stack" },
      { label: "Abrir o glossário", href: "/glossary" },
      { label: "Ver Demo Lab guiado", href: "/demo-lab" },
      { label: "Ver a nexID por audiência", href: "/audiences" },
    ],
    openAssistant: "Abrir BotIA",
    talkAgent: "Falar com agente (WhatsApp)",
    bookDemo: "Agendar demo",
    openLab: "Abrir laboratório",
  },
  en: {
    eyebrow: "Product guide",
    title:
      "nexID without jargon: connected products, evidence and after-sales in one tap",
    description:
      "We do not sell loose chips or blockchain as a trend. We create a layer that validates tag messages, displays declared product data and activates governed warranty, benefits and digital certificates.",
    simpleFlowEyebrow: "Simple architecture",
    simpleFlowTitle: "Architecture in one sentence",
    simpleFlowBody:
      "A declared product reference receives a digital identity; each tap validates the available tag message, displays bounded evidence and opens the next policy-approved step.",
    simpleFlow: [
      "Declared reference + batch + images",
      "Secure NFC or QR",
      "Tap with a clear result",
      "Passport, warranty, benefits and certificate",
    ],
    pillarsTitle: "How the product is put together",
    pillars: [
      "BASIC line (NTAG215): volume UX and operational control.",
      "SECURE line (NTAG 424 DNA): cryptographic message authentication and verifiable tag evidence. TagTamper reports circuit state when correctly integrated.",
      "nexID OS: issuance, validation API, dashboard, webhooks and a channel for resellers and white-label partners.",
      "Works with NFC and QR by design: QR covers the phones and packaging NFC cannot reach.",
    ],
    chipTitle: "Which chip fits each case",
    chipRows: [
      {
        chip: "NTAG215",
        bestFor: "Events, activations, loyalty, warranties, tap-to-web.",
        avoid: "Not enough for demanding anti-fraud or vouchers with monetary value.",
      },
      {
        chip: "NTAG 424 DNA",
        bestFor: "Authenticated SUN/SDM messages, secure vouchers and documents.",
        avoid: "It does not measure temperature or cold chain by itself.",
      },
      {
        chip: "NTAG 424 DNA TagTamper",
        bestFor: "Packaging circuit-state evidence where reported open/closed status matters.",
        avoid:
          "Adds little where the physical state of the packaging does not matter.",
      },
    ],
    apiTitle: "Enterprise API",
    apiIntro:
      "Routes for health, cryptographic validation, CRM capture, operational events and multi-tenant orchestration.",
    apiRoutes: [
      {
        method: "GET",
        path: "/health",
        detail: "Backend health and uptime checks.",
      },
      {
        method: "GET",
        path: "Passport validation",
        detail:
          "SDM/SUN secure validation; exact endpoint redacted in public docs.",
      },
      {
        method: "POST",
        path: "/assistant/chat",
        detail: "Sales assistant: answers questions and records contacts, tickets and orders.",
      },
      {
        method: "GET/POST",
        path: "Private CRM endpoint",
        detail:
          "Sales follow-up CRM for administrators; internal route not published.",
      },
      {
        method: "POST",
        path: "Sandbox pack loader",
        detail: "Load vertical packs in a controlled sandbox environment.",
      },
      {
        method: "POST",
        path: "Sandbox validation runner",
        detail:
          "Run a simulated NFC validation for demo testing without treating it as production evidence.",
      },
    ],
    packsTitle: "Where to start",
    packs: [
      "1) Wine Secure: premium wine and spirits, the most direct case to start with.",
      "2) Events Basic + Events Secure: from mass activation to evidence-backed access, in the same sector.",
      "3) Docs & Presence Secure: credentials, certificates and declared attendance per event.",
      "Next: Cosmetics Secure and exporters preparing for the European Digital Product Passport (DPP).",
    ],
    rolloutTitle: "How a pilot and a rollout are run",
    rolloutBullets: [
      "Create one batch per customer/campaign with batch_id, SKU, expected volume and security profile defined up front.",
      "Give suppliers a closed spec: chip, URL template, key custody, CSV manifest format, visual bank fields (image_url/label_image_url/model_url/gallery_urls) and activation criteria.",
      "Import manifests only when the file batch_id exactly matches the batch created in platform.",
      "Track planned / imported / active states to catch supplier mismatches before scaling to 10k/50k units.",
    ],
    revenueTitle: "How pricing works",
    revenueBullets: [
      "Setup or pilot: discovery, case design, onboarding and activation.",
      "Tags: tags, inlays, cards or seals depending on the format; they are the carrier, not the core of the service.",
      "Platform and usage: validations, certificates, ownership claims, alerts, analytics and automations.",
      "Channel and white label: revenue share and multi-tenant operation for distributors.",
    ],
    roadmapTitle: "Technical roadmap",
    roadmapBullets: [
      "Now: NTAG215 + NTAG 424 DNA; TagTamper where reported circuit state adds value.",
      "Next: a mid-range line with StatusDetect for battery-free state detection.",
      "Always: NFC, QR fallback and a data model designed for the Digital Product Passport.",
    ],
    trustOpsTitle: "How each trust layer works",
    trustOpsBullets: [
      "Polygon can record a digital ownership title and wallet control after identity, purchase evidence and policy approval. The transaction does not prove physical ownership, custody or authenticity, and it is not used for every tap.",
      "IOTA can anchor selected supply-chain evidence as hashes or Merkle roots when audit policy requires it. We do not put private data or every individual tap on-chain.",
      "The supplier operations pack grants only the permissions needed to encode chips per sub-batch over an encrypted channel. The supplier never gets access to the core system.",
      "A controlled verifier can validate message evidence locally and show a provisional result. Once back online, the backend confirms replay, policy and audit; ownership and warranty follow separate flows.",
    ],
    actionsTitle: "Next steps",
    quickJumpTitle: "Quick explore",
    faqTitle: "Frequently asked questions",
    faqItems: [
      {
        q: "What problem does this solve for a premium brand?",
        a: "It presents digital evidence per unit, records where a read was reported, reduces fraud risk and opens an after-sales relationship. Impact must be measured in the pilot.",
      },
      {
        q: "What does the end customer see?",
        a: "A simple screen: NFC message result, declared origin and batch data, TT state when available, warranty, benefits and, when relevant, a digital certificate or ownership record.",
      },
      {
        q: "How can a company start without a huge project?",
        a: "With a pilot on one line, batch or edition: product photos, claim rules, tags or QR, mobile portal, dashboard and usage metrics.",
      },
      {
        q: "Does nexID sell NFC chips?",
        a: "No. nexID provides infrastructure to issue and operate digital identities associated with declared references, and to validate messages from NFC or QR carriers.",
      },
      {
        q: "Is this only anti-fraud?",
        a: "No. It also enables digital ownership, access, warranty, vouchers, traceability and analytics.",
      },
      {
        q: "Are tokenization and authentication the same?",
        a: "No. Cryptographic validation checks the tag message and its rules; tokenization records digital rights. Neither proves the physical object by itself.",
      },
      {
        q: "Can it work with QR?",
        a: "Yes. A single backend can run NFC plus QR fallback.",
      },
      {
        q: "Is this only for wine?",
        a: "No. It also fits events, documents, credentials, cosmetics, luxury and public sector workflows.",
      },
    ],
    strategyTitle: "Keep reading",
    strategyBody:
      "Two pages that extend this guide: the difference between validation, passport and digital rights, and how nexID applies depending on who decides.",
    stackPage: "View Verify → Passport → Rights stack",
    audiencesPage:
      "View nexID by audience (brand, integrator, public sector, end customer)",
    glossaryPage: "Open the glossary",
    demoPage: "View guided environment",
    jumpPillars: "Product",
    jumpChipProfiles: "Chip profiles",
    jumpApi: "API",
    jumpRollout: "Rollout",
    jumpTrustLayers: "Trust layers",
    jumpFaq: "FAQ",
    jumpStrategy: "More reading",
    jumpActions: "Next steps",
    exploreTitle: "Connect this page with the rest of the site",
    exploreLinks: [
      { label: "Go to the Verify → Passport → Rights stack", href: "/stack" },
      { label: "Open the glossary", href: "/glossary" },
      { label: "Open guided Demo Lab", href: "/demo-lab" },
      { label: "View nexID by audience", href: "/audiences" },
    ],
    openAssistant: "Open BotIA",
    talkAgent: "Talk to agent (WhatsApp)",
    bookDemo: "Book demo",
    openLab: "Open lab",
  },
};

export default async function DocsPage() {
  const { locale } = await getWebI18n();
  const copy = docsCopy[locale];
  const mobileTrustRail =
    locale === "en"
      ? [
          { label: "Proof", detail: "Verify a public hash", href: "/proof/verify", Icon: ShieldCheck },
          { label: "IOTA", detail: "Audit hash-only evidence", href: "/demo-lab?scenario=iota-proof", Icon: Network },
          { label: "Polygon", detail: "Ownership and resale flow", href: "/demo-lab?scenario=polygon-ownership", Icon: Hexagon },
          { label: "Demo Lab", detail: "Run the guided pilot", href: "/demo-lab", Icon: Rocket },
        ]
      : locale === "pt-BR"
        ? [
            { label: "Proof", detail: "Verificar hash público", href: "/proof/verify", Icon: ShieldCheck },
            { label: "IOTA", detail: "Evidência auditável hash-only", href: "/demo-lab?scenario=iota-proof", Icon: Network },
            { label: "Polygon", detail: "Ownership e revenda", href: "/demo-lab?scenario=polygon-ownership", Icon: Hexagon },
            { label: "Demo Lab", detail: "Rodar piloto guiado", href: "/demo-lab", Icon: Rocket },
          ]
        : [
            { label: "Proof", detail: "Verificar hash público", href: "/proof/verify", Icon: ShieldCheck },
            { label: "IOTA", detail: "Evidencia auditada hash-only", href: "/demo-lab?scenario=iota-proof", Icon: Network },
            { label: "Polygon", detail: "Propiedad y reventa", href: "/demo-lab?scenario=polygon-ownership", Icon: Hexagon },
            { label: "Demo Lab", detail: "Probar piloto guiado", href: "/demo-lab", Icon: Rocket },
          ];
  const trustLayerFaq =
    locale === "en"
      ? {
          title: "Enterprise trust FAQ",
          docsTitle: "Internal technical notes for due diligence",
          docsNote:
            "Available to qualified buyers and partners; public claims stay conservative until releases and agreements are signed.",
          docs: [
            "blockchain-architecture.md",
            "offline-nfc-validation.md",
            "offline-verifier-architecture.md",
            "polygon-ownership-layer.md",
            "iota-proof-audit-layer.md",
            "enterprise-trust-faq.md",
            "dpp-event-model.md",
          ],
          items: [
            [
              "Official partnerships?",
              "No. Polygon and IOTA are technologies the architecture can integrate with; do not claim an official partnership unless there is a signed public agreement.",
            ],
            [
              "Does every tap go on-chain?",
              "No. Taps are validated server-side. Chains are used only for approved ownership, certificates, claims, transfers or batched proof anchors.",
            ],
            [
              "Is IOTA zero-fee here?",
              "No. We position IOTA as an optional proof/audit layer for hashes, Merkle roots, DPP and logistics evidence, without zero-fee claims.",
            ],
            [
              "Do customers need a wallet?",
              "No. Consumer UX stays mobile-first. Custodial or wallet flows are optional and policy-driven.",
            ],
            [
              "Does NTAG 424 DNA work offline?",
              "The chip can generate a fresh SUN/SDM response without internet. A normal browser still needs connectivity for the backend verdict on the message, replay and policy; industrial offline validation needs a controlled app or reader with scoped keys.",
            ],
            [
              "Can we build an offline verifier app or reader?",
              "Yes, but it must use device-scoped, batch-scoped and expiring keys. Never embed tenant master keys in a consumer app. Its local message result is provisional until backend replay and policy checks; ownership and warranty use separate evidence.",
            ],
            [
              "Is private data stored on-chain?",
              "No. Private data and raw UIDs stay off-chain; proofs use hashes, salts, policy checks and tenant-scoped records.",
            ],
          ],
        }
      : locale === "pt-BR"
        ? {
            title: "FAQ enterprise de confiança",
            docsTitle: "Notas técnicas internas para due diligence",
            docsNote:
              "Disponíveis para compradores e parceiros qualificados; claims públicos seguem conservadores até releases e acordos assinados.",
            docs: [
              "blockchain-architecture.md",
              "offline-nfc-validation.md",
              "offline-verifier-architecture.md",
              "polygon-ownership-layer.md",
              "iota-proof-audit-layer.md",
              "enterprise-trust-faq.md",
              "dpp-event-model.md",
            ],
            items: [
              [
                "Parcerias oficiais?",
                "Não. Polygon e IOTA são tecnologias integráveis; não declarar parceria oficial sem acordo público assinado.",
              ],
              [
                "Todo toque vai on-chain?",
                "Não. Taps são validados server-side. Chains entram apenas para ownership, certificados, claims, transferências ou âncoras de prova aprovadas.",
              ],
              [
                "IOTA é zero-fee aqui?",
                "Não. IOTA é camada opcional de prova/auditoria para hashes, Merkle roots, DPP e logística, sem claims de zero-fee.",
              ],
              [
                "Cliente precisa de wallet?",
                "Não. A UX segue mobile-first. Wallet ou custódia são opcionais e governadas por política.",
              ],
              [
                "NTAG 424 DNA funciona offline?",
                "O chip pode gerar uma resposta SUN/SDM fresca sem internet. Um browser comum ainda precisa de conexão para o veredito do backend sobre mensagem, replay e política; validação industrial offline exige app ou leitor controlado com chaves limitadas.",
              ],
              [
                "Podemos criar app ou leitor offline?",
                "Sim, mas precisa usar chaves por device, batch e vencimento. Nunca colocar master keys do tenant no app consumidor. O resultado local da mensagem é provisório até replay e política no backend; ownership e garantia exigem evidência separada.",
              ],
              [
                "Dados privados ficam on-chain?",
                "Não. Dados privados e UIDs crus ficam off-chain; provas usam hashes, salts, regras e registros por tenant.",
              ],
            ],
          }
        : {
            title: "FAQ enterprise de confianza",
            docsTitle: "Notas técnicas internas para due diligence",
            docsNote:
              "Disponibles para compradores y partners calificados; los claims públicos se mantienen conservadores hasta release y acuerdos firmados.",
            docs: [
              "blockchain-architecture.md",
              "offline-nfc-validation.md",
              "offline-verifier-architecture.md",
              "polygon-ownership-layer.md",
              "iota-proof-audit-layer.md",
              "enterprise-trust-faq.md",
              "dpp-event-model.md",
            ],
            items: [
              [
                "¿Alianzas oficiales?",
                "No. Polygon e IOTA son tecnologías integrables; no se debe declarar partnership oficial sin acuerdo público firmado.",
              ],
              [
                "¿Cada tap va on-chain?",
                "No. Los taps se validan server-side. Las cadenas entran solo para ownership, certificados, claims, transferencias o anclas de prueba aprobadas.",
              ],
              [
                "¿IOTA es zero-fee acá?",
                "No. IOTA se posiciona como capa opcional de prueba/auditoría para hashes, Merkle roots, DPP y logística, sin claims de zero-fee.",
              ],
              [
                "¿El cliente necesita wallet?",
                "No. La UX sigue mobile-first. Wallet o custodia son opcionales y dependen de la política de la marca.",
              ],
              [
                "¿NTAG 424 DNA funciona offline?",
                "El chip puede generar una respuesta SUN/SDM fresca sin internet. Un navegador común necesita conexión para el veredicto backend del mensaje, replay y política; la validación industrial offline exige una app o lector controlado con claves acotadas.",
              ],
              [
                "¿Podemos crear app o lector offline?",
                "Sí, pero debe usar claves por dispositivo, batch y vencimiento. Nunca se meten master keys de la marca en una app consumer. El resultado local del mensaje es provisional hasta replay y política en backend; ownership y garantía requieren evidencia separada.",
              ],
              [
                "¿Los datos privados quedan on-chain?",
                "No. Datos privados y UIDs crudos quedan off-chain; las pruebas usan hashes, salts, reglas y registros por tenant.",
              ],
            ],
          };
  const docsSchema = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: copy.faqItems.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "nexID",
          item: "https://nexid.lat/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Docs",
          item: "https://nexid.lat/docs",
        },
      ],
    },
  ];

  return (
    <>
      <PublicSiteHeader />
      <main id="main-content" tabIndex={-1} data-nav-inert className="knowledge-page-surface docs-page container-shell max-w-[100vw] v3-space-y-8 overflow-x-hidden px-3 pb-16 pt-8 sm:px-4 md:px-8 md:py-16">
      {docsSchema.map((schema) => (
        <JsonLd key={schema["@type"]} data={schema} />
      ))}
      <MarketingPageIntro
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
        cta={{ label: copy.openLab, href: "/demo-lab" }}
      />

      <nav className="docs-mobile-trust-rail md:hidden" aria-label={locale === "en" ? "Trust layer quick actions" : "Accesos rápidos de confianza"}>
        {mobileTrustRail.map((item) => {
          const Icon = item.Icon;
          return (
            <Link key={item.href} href={item.href} className="docs-mobile-trust-rail__item">
              <span className="docs-mobile-trust-rail__icon">
                <Icon className="h-4 w-4" />
              </span>
              <span className="docs-mobile-trust-rail__copy">
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
              </span>
              <ArrowRight className="docs-mobile-trust-rail__arrow h-4 w-4" />
            </Link>
          );
        })}
      </nav>

      <Card className="public-clarity-card w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200">
              {copy.simpleFlowEyebrow}
            </p>
            <h2 className="mt-3 text-2xl font-black tracking-tight text-white md:text-3xl">
              {copy.simpleFlowTitle}
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              {copy.simpleFlowBody}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            {copy.simpleFlow.map((item, index) => (
              <div
                key={item}
                className="public-clarity-tile rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm font-semibold leading-6 text-slate-100"
              >
                <span className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-500/15 text-xs text-cyan-100">
                  {index + 1}
                </span>
                <p>{item}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(210px,0.55fr)_minmax(0,1.45fr)]">
        <DocsSectionNavigation locale={locale} />
        <div className="min-w-0 v3-space-y-8">
          <DocsIntegrationConsole locale={locale} />

      <div className="v3-space-y-4">
        <div className="v3-space-y-3">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            <Sparkles className="h-4 w-4 text-cyan-300" />
            {copy.quickJumpTitle}
          </p>
          <div className="flex flex-wrap gap-2">
            <PublicLinkChip
              href="#thesis"
              icon={<Layers3 className="h-3.5 w-3.5" />}
              variant="cyan"
            >
              {copy.jumpPillars}
            </PublicLinkChip>
            <PublicLinkChip
              href="#carrier-profiles"
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
              variant="cyan"
            >
              {copy.jumpChipProfiles}
            </PublicLinkChip>
            <PublicLinkChip
              href="#api"
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
              variant="indigo"
            >
              {copy.jumpApi}
            </PublicLinkChip>
            <PublicLinkChip
              href="#rollout"
              icon={<Rocket className="h-3.5 w-3.5" />}
              variant="emerald"
            >
              {copy.jumpRollout}
            </PublicLinkChip>
            <PublicLinkChip
              href="#trust-layers"
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
              variant="cyan"
            >
              {copy.jumpTrustLayers}
            </PublicLinkChip>
            <PublicLinkChip
              href="#faq"
              icon={<CircleHelp className="h-3.5 w-3.5" />}
              variant="amber"
            >
              {copy.jumpFaq}
            </PublicLinkChip>
            <PublicLinkChip
              href="#strategy"
              icon={<BookOpen className="h-3.5 w-3.5" />}
              variant="violet"
            >
              {copy.jumpStrategy}
            </PublicLinkChip>
            <PublicLinkChip href="#actions">{copy.jumpActions}</PublicLinkChip>
          </div>
        </div>

        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
            {copy.exploreTitle}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {copy.exploreLinks.map((item) => (
              <PublicLinkChip
                key={item.href}
                href={item.href}
                size="md"
                trailingArrow
              >
                {item.label}
              </PublicLinkChip>
            ))}
          </div>
        </Card>
      </div>

      <div id="thesis" className="scroll-mt-28">
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(14,165,233,0.08)] sm:p-6">
          <h3 className="text-lg font-semibold text-white">
            {copy.pillarsTitle}
          </h3>
          <ul className="mt-4 v3-space-y-2 text-sm text-slate-300">
            {copy.pillars.map((entry) => (
              <li key={entry}>• {entry}</li>
            ))}
          </ul>
        </Card>
      </div>

      <div id="carrier-profiles" className="scroll-mt-28">
        <span id="chips" className="sr-only" />
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(14,165,233,0.08)] sm:p-6">
          <h3 className="text-lg font-semibold text-white">{copy.chipTitle}</h3>
          <div className="mt-4 grid gap-3">
            {copy.chipRows.map((row) => (
              <div
                key={row.chip}
                className="rounded-xl border border-white/10 bg-white/5 p-3"
              >
                <p className="text-sm font-semibold text-cyan-200">
                  {row.chip}
                </p>
                <p className="mt-1 text-sm text-slate-300">✓ {row.bestFor}</p>
                <p className="mt-1 text-sm text-rose-300">⚠ {row.avoid}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div id="api" className="grid gap-6 scroll-mt-28 lg:grid-cols-2">
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(99,102,241,0.10)] sm:p-6">
          <h3 className="text-lg font-semibold text-white">{copy.apiTitle}</h3>
          <p className="mt-2 text-sm text-slate-300">{copy.apiIntro}</p>
          <div className="mt-4 v3-space-y-3">
            {copy.apiRoutes.map((route) => (
              <div
                key={`${route.method}-${route.path}`}
                className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm"
              >
                <p className="font-semibold text-cyan-200">
                  {route.method}{" "}
                  <span className="text-white">{route.path}</span>
                </p>
                <p className="mt-1 text-slate-300">{route.detail}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex w-full min-w-0 max-w-full flex-col justify-between overflow-hidden border border-cyan-500/20 bg-cyan-950/10 p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(6,182,212,0.10)] sm:p-6">
          <div>
            <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-100">
              Integración de Clientes
            </span>
            <h3 className="mt-4 text-xl font-bold text-white">
              nexID SDK & APIs
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Ofrecemos un SDK base, contratos API y webhooks para integraciones
              propias. Adaptadores para Shopify, WooCommerce, mobile o POS se
              definen por proyecto hasta que estén publicados como paquetes
              versionados.
            </p>
            <div className="mt-5 grid gap-3 text-xs text-slate-200">
              <div className="rounded-xl border border-white/5 bg-slate-900/60 p-3">
                <strong className="text-cyan-200 block">
                  Lectura Criptográfica
                </strong>
                Validación de CMAC/SUN dinámico y detección de replay/copias sin
                exponer material criptográfico.
              </div>
              <div className="rounded-xl border border-white/5 bg-slate-900/60 p-3">
                <strong className="text-cyan-200 block">
                  Orquestación de Reclamos
                </strong>
                Registro seguro de propiedad digital en el pasaporte del
                producto cuando el pago, la política de reclamo y el riesgo lo
                permiten (token nxpos).
              </div>
              <div className="rounded-xl border border-white/5 bg-slate-900/60 p-3">
                <strong className="text-cyan-200 block">
                  Webhooks firmados y asíncronos
                </strong>
                Entrega durable al menos una vez, firma verificable, reintentos
                y estado de entrega. El consumidor deduplica antes de ejecutar
                efectos de negocio.
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4">
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <a className="rounded-lg border border-white/10 px-2.5 py-1.5 text-cyan-200 hover:border-cyan-300/40" href={NEXID_SDK_OPENAPI_URL} target="_blank" rel="noopener noreferrer">OpenAPI v1</a>
              <a className="rounded-lg border border-white/10 px-2.5 py-1.5 text-cyan-200 hover:border-cyan-300/40" href={NEXID_SDK_ASYNCAPI_URL} target="_blank" rel="noopener noreferrer">AsyncAPI webhooks v1</a>
            </div>
            <Link
              href="/sdk"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-300"
            >
              Ir a la sección SDK completa
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </div>
      <div
        id="rollout"
        className="grid min-w-0 max-w-full gap-4 scroll-mt-28 lg:grid-cols-2 xl:grid-cols-4"
      >
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white">
            {copy.packsTitle}
          </h3>
          <ul className="mt-4 v3-space-y-2 text-sm text-slate-300">
            {copy.packs.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </Card>
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white">
            {copy.rolloutTitle}
          </h3>
          <ul className="mt-4 v3-space-y-2 text-sm text-slate-300">
            {copy.rolloutBullets.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </Card>
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white">
            {copy.revenueTitle}
          </h3>
          <ul className="mt-4 v3-space-y-2 text-sm text-slate-300">
            {copy.revenueBullets.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </Card>
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white">
            {copy.roadmapTitle}
          </h3>
          <ul className="mt-4 v3-space-y-2 text-sm text-slate-300">
            {copy.roadmapBullets.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </Card>
      </div>

      <div id="trust-layers" className="scroll-mt-28">
        <div className="relative w-full min-w-0 max-w-full overflow-hidden rounded-3xl border border-cyan-500/20 bg-slate-950/50 p-4 shadow-[0_0_40px_rgba(6,182,212,0.1)] backdrop-blur-md sm:p-8">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-purple-500/5" />

          <div className="relative z-10 mb-10">
            <span id="offline-verifier-architecture" className="sr-only" />
            <h3 className="text-2xl font-black text-white">
              {copy.trustOpsTitle}
            </h3>
            <div className="docs-trust-layer-actions mt-5 flex flex-wrap gap-2">
              <Link
                href="/proof/verify"
                className="docs-trust-layer-action docs-trust-layer-action--proof inline-flex min-h-10 items-center gap-2 rounded-full border border-cyan-300/35 bg-cyan-400/10 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-cyan-100 transition hover:border-cyan-200/70 hover:bg-cyan-400/15"
              >
                {locale === "en" ? "Open Proof Verify" : locale === "pt-BR" ? "Abrir Proof Verify" : "Abrir Proof Verify"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/demo-lab?scenario=iota-proof"
                className="docs-trust-layer-action docs-trust-layer-action--iota inline-flex min-h-10 items-center gap-2 rounded-full border border-indigo-300/30 bg-indigo-400/10 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-indigo-100 transition hover:border-indigo-200/70 hover:bg-indigo-400/15"
              >
                {locale === "en" ? "Run IOTA proof demo" : locale === "pt-BR" ? "Demo prova IOTA" : "Demo prueba IOTA"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/demo-lab?scenario=polygon-ownership"
                className="docs-trust-layer-action docs-trust-layer-action--polygon inline-flex min-h-10 items-center gap-2 rounded-full border border-purple-300/30 bg-purple-400/10 px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-purple-100 transition hover:border-purple-200/70 hover:bg-purple-400/15"
              >
                {locale === "en" ? "Run Polygon ownership" : locale === "pt-BR" ? "Demo ownership Polygon" : "Demo ownership Polygon"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="relative z-10 grid gap-6 md:grid-cols-3">
            <div className="relative rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-md transition-all hover:border-cyan-500/30 hover:bg-slate-900/80">
              <div className="mb-4 inline-flex rounded-xl bg-slate-800 p-3 text-cyan-400">
                <WifiOff className="h-6 w-6" />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {copy.trustOpsBullets[3]}
              </p>
              <p className="mt-4 border-t border-white/10 pt-4 text-sm leading-relaxed text-slate-300">
                {copy.trustOpsBullets[2]}
              </p>
              <div className="absolute top-1/2 -right-4 z-0 hidden w-8 border-t-2 border-dashed border-cyan-500/30 md:block" />
            </div>

            <div className="relative rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-md transition-all hover:border-indigo-500/30 hover:bg-slate-900/80">
              <div className="mb-4 inline-flex rounded-xl bg-indigo-500/20 p-3 text-indigo-400">
                <Network className="h-6 w-6" />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {copy.trustOpsBullets[1]}
              </p>
              <div className="absolute top-1/2 -right-4 z-0 hidden w-8 border-t-2 border-dashed border-indigo-500/30 md:block" />
            </div>

            <div className="relative rounded-2xl border border-white/10 bg-slate-900/60 p-6 backdrop-blur-md transition-all hover:border-purple-500/30 hover:bg-slate-900/80">
              <div className="mb-4 inline-flex rounded-xl bg-purple-500/20 p-3 text-purple-400">
                <Hexagon className="h-6 w-6" />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {copy.trustOpsBullets[0]}
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-12 rounded-2xl border border-cyan-300/15 bg-cyan-950/20 p-6">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-cyan-400">
              {trustLayerFaq.title}
            </p>
            <div className="mt-6 grid gap-3">
              {trustLayerFaq.items.map(([question, answer]) => (
                <details
                  key={question}
                  className="group rounded-xl border border-white/5 bg-slate-950/50 p-4 transition-all duration-200 hover:border-white/10 open:border-cyan-500/30 open:bg-slate-900/80"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-white">
                    <span>{question}</span>
                    <ChevronDown className="h-4 w-4 text-cyan-500 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-6 rounded-2xl border border-white/5 bg-slate-950/40 p-6 backdrop-blur-xs">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-300">
              {trustLayerFaq.docsTitle}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {trustLayerFaq.docsNote}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {trustLayerFaq.docs.map((item) => {
                const target = trustLayerDocLinks[item] || { href: "/docs#trust-layers", label: "Docs", display: "Trust docs" };
                return (
                  <Link
                    key={item}
                    href={target.href}
                    className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/10 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-500/40 hover:text-cyan-200"
                    title={`${item} -> ${target.label}`}
                  >
                    <span>{target.display}</span>
                    <span className="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.1em] text-cyan-200">
                      {target.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div id="faq" className="scroll-mt-28">
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white">{copy.faqTitle}</h3>
          {locale === "en" ? (
            <div className="docs-faq-video mt-4">
              <div>
                <p>Video explainer</p>
                <strong>Original institutional cut</strong>
                <span>
                  A useful English FAQ companion for buyers who want the story
                  before entering the guided environment.
                </span>
              </div>
              <video
                controls
                preload="metadata"
                playsInline
                controlsList="nodownload"
                aria-label="nexID original institutional FAQ video"
              >
                <source src={legacyInstitutionalVideo} type="video/mp4" />
              </video>
            </div>
          ) : null}
          <div className="mt-4 grid gap-3">
            {copy.faqItems.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-white/10 bg-white/5 p-3 transition-all duration-200 open:border-cyan-300/30 open:bg-cyan-500/5 hover:border-white/20"
              >
                <summary className="cursor-pointer list-none text-sm font-semibold text-white">
                  <span className="inline-flex items-center gap-2">
                    <span className="text-cyan-300 transition-transform group-open:rotate-45">
                      ＋
                    </span>
                    {item.q}
                  </span>
                </summary>
                <p className="mt-3 text-sm text-slate-300">{item.a}</p>
              </details>
            ))}
          </div>
        </Card>
      </div>

      <div id="strategy" className="scroll-mt-28">
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white">
            {copy.strategyTitle}
          </h3>
          <p className="mt-2 text-sm text-slate-300">{copy.strategyBody}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <PublicLinkChip
              href="/stack"
              variant="cyan"
              size="md"
              trailingArrow
            >
              {copy.stackPage}
            </PublicLinkChip>
            <PublicLinkChip
              href="/audiences"
              variant="indigo"
              size="md"
              trailingArrow
            >
              {copy.audiencesPage}
            </PublicLinkChip>
            <PublicLinkChip
              href="/glossary"
              variant="emerald"
              size="md"
              trailingArrow
            >
              {copy.glossaryPage}
            </PublicLinkChip>
            <PublicLinkChip
              href="/demo"
              variant="amber"
              size="md"
              trailingArrow
            >
              {copy.demoPage}
            </PublicLinkChip>
          </div>
        </Card>
      </div>

      <div id="actions" className="scroll-mt-28">
        <Card className="w-full min-w-0 max-w-full overflow-hidden p-4 sm:p-6">
          <h3 className="text-lg font-semibold text-white">
            {copy.actionsTitle}
          </h3>
          <div className="mt-4 flex flex-wrap gap-3">
            <PublicLinkChip
              href="/?assistant=open"
              variant="cyan"
              size="md"
              trailingArrow
            >
              {copy.openAssistant}
            </PublicLinkChip>
            <PublicLinkChip
              href={productExitHref.demoLab}
              size="md"
              trailingArrow
            >
              {copy.openLab}
            </PublicLinkChip>
            <a
              className="rounded-lg border border-white/20 px-4 py-2 text-sm text-slate-100"
              href="https://wa.me/5492613168608"
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.talkAgent}
            </a>
            <Link
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/35 bg-emerald-500/15 px-4 py-2 text-sm text-emerald-100 transition-transform duration-200 hover:-translate-y-0.5"
              href="/?contact=demo#contact-modal"
            >
              {copy.bookDemo}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      </div>
        </div>
      </div>
      </main>
    </>
  );
}
