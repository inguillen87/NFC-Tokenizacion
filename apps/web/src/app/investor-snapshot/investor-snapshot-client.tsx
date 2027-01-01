"use client";

import React, { useState, useRef, useEffect } from "react";
import * as THREE from "three";
import { 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  Printer, 
  Download, 
  Cpu, 
  ShieldCheck, 
  Award, 
  TrendingUp, 
  Database,
  Smartphone,
  Layers,
  HelpCircle,
  QrCode,
  Lock,
  ArrowRight,
  Bot,
  Zap,
  CheckCircle2,
  XCircle,
  ShoppingBag,
  Coins,
  Volume2,
  VolumeX,
  RefreshCw,
  Gift,
  HelpCircle as HelpIcon,
  BookOpen,
  Settings
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button, type VectorMapPoint, type VectorMapRoute } from "@product/ui";
import { HeroTrustNetworkDiagram } from "../../components/hero-scene";
import { demoLabHrefForVertical, platformVerticals } from "../../lib/platform-verticals";
import {
  classifyInvestorAiResponse,
  describeInvestorAiProvenance,
  shortInvestorAiProvenanceLabel,
  type InvestorAiProvenance,
} from "./investor-ai-provenance";

const INVESTOR_NUMBER_LOCALE = "es-AR";

// Multi-market FAQs object
const faqCategories = [
  {
    id: "bodegas",
    label: "Bodegas",
    icon: Award,
    items: [
      {
        q: "¿El chip NFC nexID encarece el costo unitario por botella y reduce mi margen en líneas de volumen? ¿Realmente lo necesito?",
        a: "Sí, el tag, la conversión y la integración agregan costo, pero el impacto depende del chip, formato, volumen, línea de empaque y servicio contratado; no existe un costo ni un ROI universal. NFC tampoco es un requisito automático para toda botella o mercado. La aplicabilidad y el calendario de ESPR/DPP en la Unión Europea y de FSMA 204 en Estados Unidos dependen de la categoría, el producto, el rol de la empresa y el destino comercial. La decisión correcta es comparar QR, NFC estándar y NFC seguro por caso de uso, margen y riesgo.",
        ctx: "Antes de vender cumplimiento regulatorio, la marca debe validar alcance y calendario con asesoría legal o regulatoria. El piloto confirma lectura, packaging, operación y economía unitaria; no sustituye esa evaluación."
      },
      {
        q: "¿Qué pasa si un falsificador inyecta vino barato con una jeringa ultra-fina a través del corcho sin tocar la cápsula ni el chip? ¿El sistema no da un falso positivo de autenticidad?",
        a: "Un chip NFC no mide la composición química del líquido y no puede detectar una alteración que no cambie el circuito o el sello instrumentado. Un diseño TagTamper puede registrar la transición prevista por ese carrier, mientras que el backend puede señalar patrones anómalos si existen eventos suficientes, consentimiento y contexto operativo. Ninguna de esas señales prueba por sí sola el contenido ni garantiza detectar todos los ataques.",
        ctx: "La seguridad perfecta no existe. El piloto debe validar el carrier sobre el cierre real, la lectura en línea y qué patrones de reutilización o desvío puede detectar la operación antes de comprometer resultados."
      },
      {
        q: "¿La integración del chip en la línea de producción va a ralentizar mi embotellado automatizado o requerir nueva maquinaria costosa?",
        a: "El impacto depende del SKU, el formato del inlay, el adhesivo, la velocidad de línea y los equipos disponibles. La integración puede realizarse con el convertidor de etiquetas, sobre la cápsula o mediante una estación separada de lectura y aprovisionamiento, pero no puede prometerse el mismo ritmo ni ausencia de maquinaria adicional sin una prueba industrial. El piloto mide cadencia, rechazos, posición de antena y controles de calidad antes de definir el diseño final.",
        ctx: "Vincular documentación y eventos al identificador puede facilitar una inspección cuando la autoridad, el despachante y los sistemas del cliente aceptan esa integración. No implica certificación automática ni garantiza reducir tiempos de aduana."
      },
      {
        q: "¿Qué pasa si los servidores de nexID se caen y el consumidor en Europa escanea la botella y da error? ¿No daña eso la reputación de mi bodega?",
        a: "Sí, absolutamente. Si un consumidor premium en un restaurante exclusivo escanea el vino y el sistema no responde, la experiencia de marca es un fracaso total. Es un riesgo real en cualquier infraestructura digital. Para evitarlo, nexID debe operar con redundancia geográfica, CDN perimetral y colas de reintento. Si no hay conexión, el consumidor puede ver información pública/cacheada y guardar el escaneo como pendiente, pero la validación criptográfica fuerte del mensaje se confirma cuando vuelve el backend o mediante un verificador autorizado de operador. No prometemos veredicto final offline en un browser público.",
        ctx: "La resiliencia tecnológica es parte de nuestro acuerdo de nivel de servicio (SLA) para B2B. Ser pioneros en implementar trazabilidad digital de contingencia demuestra el nivel de profesionalismo de tu bodega ante los distribuidores de todo el mundo."
      },
      {
        q: "¿Qué pasa si un falsificador simplemente despega la etiqueta con el chip (sin material VOID) y la pega en una botella falsa? ¿Cómo justifica nexID la inversión en este escenario?",
        a: "Es una objeción crítica. Un inlay estándar puede dañarse al despegarlo, pero no debe asumirse una tasa universal de rotura. Para mayor evidencia física se puede especificar material VOID, destructible o TagTamper según envase, adhesivo y línea. Si se opta por un tag sin esa propiedad, el backend solo aporta señales complementarias —lecturas duplicadas, canal y ubicación aproximada incompatible— que requieren revisión operativa; no reemplaza el control físico.",
        ctx: "Si el cliente integra despachos y checkpoints de distribuidores, nexID puede comparar esos eventos con taps posteriores y generar indicadores de cobertura o desvío. No existe telemetría continua ni un porcentaje exacto de llegada cuando faltan lecturas, integración de aduana, consentimiento o ubicación suficiente."
      }
    ]
  },
  {
    id: "cosmetica",
    label: "Cosmética",
    icon: Sparkles,
    items: [
      {
        q: "¿El adhesivo o la antena NFC pueden reaccionar químicamente con mi perfume o crema en caso de micro-fugas, arruinando la fórmula?",
        a: "La compatibilidad química no se puede asumir. El carrier, adhesivo y encapsulado deben seleccionarse para cada SKU y ubicación, evitando contacto con la fórmula salvo que exista una evaluación específica. Antes de producir, el proveedor debe entregar fichas técnicas y declaraciones aplicables, y el cliente debe validar migración, resistencia a solventes, envejecimiento y proceso de empaque con su equipo de calidad.",
        ctx: "REACH, ANMAT u otra exigencia depende del material, uso, país y responsabilidad regulatoria. nexID solo debe mostrar una certificación si corresponde al SKU adquirido y existe documentación vigente del proveedor; la homologación final requiere revisión técnica y legal del cliente."
      },
      {
        q: "¿Colocar un microchip NFC no arruinará el diseño visual minimalista e impecable de mis envases de cosmética de lujo?",
        a: "La integración visual depende del espesor real del inlay y del laminado, la geometría de antena, los materiales cercanos —vidrio, metal o líquido— y el proceso del convertidor. Hay opciones bajo etiqueta, en base o integradas en componentes, pero ninguna solución es universal ni puede declararse invisible sin prototipo. El piloto de packaging debe validar relieve, lectura, durabilidad, montaje y experiencia de tap con el SKU final.",
        ctx: "El objetivo es minimizar el impacto visual sin sacrificar rendimiento RF ni fabricación. Espesor, posición y antena se confirman con la ficha del carrier, muestras físicas y pruebas sobre el envase definitivo."
      },
      {
        q: "En cosmética, ¿cómo evito que un falsificador compre mis envases vacíos originales, los rellene con producto falso y los revenda con el chip original marcando 'auténtico'?",
        a: "Un tap válido identifica el chip, no demuestra que el contenido siga intacto. Un carrier TagTamper correctamente diseñado puede registrar el cambio del circuito previsto al abrir el cierre; no todos los envases ni mecanismos de atomizador admiten la misma solución. El evento debe interpretarse como estado registrado del sello y no como análisis de la fórmula o prueba universal contra rellenado.",
        ctx: "El piloto debe comprobar dónde instalar el circuito, qué apertura detecta, su tasa de lectura y los falsos positivos. La experiencia puede advertir que el sello figura abierto o requiere revisión, sin afirmar qué contiene el envase."
      },
      {
        q: "¿Cómo justifico la inversión en chips NFC frente a mis accionistas cuando existen alternativas de trazabilidad mucho más económicas como los códigos QR?",
        a: "Si solo buscas marcar una casilla de trazabilidad básica para el mercado local, un código QR estático es más barato. Pero si tu objetivo es exportar y competir globalmente, el QR por sí solo es débil: cualquiera lo puede fotocopiar y duplicar en envases falsos. Además, la Unión Europea avanza hacia Pasaporte Digital de Producto (DPP), con más presión sobre circularidad y cadena de suministro verificable. Con nexID, el envase físico puede convertirse en un portal D2C para garantía, recompra, soporte y evidencia de lote, sumando capas NFC, Polygon o IOTA solo cuando el caso lo justifica.",
        ctx: "El caso de negocio puede incluir fraude, eficiencia operativa y postventa directa, pero el ROI debe calcularse con datos observados del cliente y no como resultado automático del chip."
      },
      {
        q: "En cosméticos, si un falsificador despega la etiqueta del perfume original para pegarla en un frasco clonado, ¿cómo detectamos el fraude si no usamos adhesivos VOID?",
        a: "La resistencia al despegado depende del inlay, el adhesivo, el sustrato y el envase. Un material VOID o destructible puede aportar evidencia física si el proveedor lo certifica y el piloto demuestra el comportamiento esperado. Sin esa propiedad, el backend solo puede puntuar señales como repeticiones, ventanas temporales o ubicaciones aproximadas incompatibles cuando esos datos existen; una alerta requiere revisión humana y no prueba por sí sola reutilización.",
        ctx: "Con despachos y canales integrados, nexID puede señalar eventos incompatibles con el recorrido esperado. No identifica una fuga de inmediato ni de forma universal: la cobertura depende de checkpoints, calidad de datos, consentimiento, reglas de riesgo y revisión operativa."
      }
    ]
  },
  {
    id: "pharma-agro",
    label: "Farmacéutica & Agro",
    icon: Layers,
    items: [
      {
        q: "¿Qué ventaja tiene sobre el código de barras que exige la regulación de medicamentos?",
        a: "El código de barras es estático y puede copiarse en empaques apócrifos. Un chip NFC seguro compatible genera evidencia criptográfica dinámica que el backend de nexID puede validar. La evidencia histórica de despliegue documenta Vercel y Neon; el estado actual debe confirmarse con health checks durante la demo.",
        ctx: "Si una red copia el empaque, el servidor detecta firma ausente, inválida o patrones geográficos incompatibles, bloquea beneficios sensibles y eleva el caso para revisión operativa."
      },
      {
        q: "En el agro, ¿qué valor tiene colocar chips en bolsas de semillas de autor o agroquímicos?",
        a: "El mercado negro de semillas adulteradas y agroquímicos diluidos genera pérdidas millonarias y daña cosechas enteras. El chip nexID vincula el lote declarado por el criadero o laboratorio oficial directamente en el campo mediante un tap con el celular.",
        ctx: "El productor escanea el bidón o bolsa con su celular y consulta composición, concentración declarada, lote y documentación técnica cargada por la marca."
      }
    ]
  },
  {
    id: "eventos-tickets",
    label: "Eventos & Tickets",
    icon: Smartphone,
    items: [
      {
        q: "Los códigos QR de las entradas se revenden y duplican. ¿Cómo lo soluciona nexID?",
        a: "Podemos complementar o reemplazar el QR digital con pulseras o credenciales VIP físicas equipadas con NFC. Cada ingreso de alto riesgo puede exigir un mensaje NFC fresco y una respuesta confirmada del backend antes de autorizar la acción; la latencia y capacidad objetivo se confirman en el piloto de cada evento.",
        ctx: "Al no exponer la clave criptográfica del chip y exigir tap físico fresco, se reduce fuertemente la entrada duplicada y se bloquean acciones de alto riesgo en eventos VIP y corporativos."
      }
    ]
  },
  {
    id: "inversores",
    label: "Inversores y Trazabilidad Híbrida",
    icon: Coins,
    items: [
      {
        q: "¿Por qué ofrecer una solución híbrida (Servidor Seguro + Blockchain Opcional)?",
        a: "Muchos clientes tradicionales le temen a las tecnologías criptográficas complejas y a las billeteras digitales. Al ofrecer por defecto una base de datos segura hospedada en la nube, logramos un registro e integración inmediatos y sin fricciones.",
        ctx: "Si una marca lanza una edición especial y necesita evidencia pública de ownership para reventa o coleccionistas, activamos una capa digital descentralizada como servicio premium."
      },
      {
        q: "¿Cómo garantizan la seguridad de la base de datos si es centralizada?",
        a: "La seguridad del sistema no depende solo del servidor. Un NTAG 424 correctamente provisionado puede emitir mensajes SUN/CMAC dinámicos que el backend valida con material criptográfico custodiado; QR, NTAG215 y tags no provisionados no generan esa evidencia.",
        ctx: "Incluso ante una intrusión en el servidor de base de datos, un atacante no puede generar respuestas SUN/CMAC válidas de chips físicos porque no posee las claves de validación protegidas."
      },
      {
        q: "¿Cómo escala el modelo SaaS sobre la infraestructura actual?",
        a: "El snapshot de despliegue fechado 2026-07-26 documentó Vercel para aplicaciones y APIs, y Neon para datos operativos; no acredita por sí solo el estado del deploy actual. El modelo comercial combina hardware programado, integración por lote y suscripción SaaS por panel, analítica y automatizaciones determinísticas. Capacidad, redundancia adicional y SLA se dimensionan y validan por contrato.",
        ctx: "El ingreso recurrente y el valor defensivo son una tesis comercial que debe validarse con pilotos, retención y economía unitaria observada."
      }
    ]
  }
];

// Interactive presentation slides array
const slides = [
  {
    title: "1) nexID Thesis",
    tagline: "Propiedad Digital, Evidencia NFC y Controles Físicos",
    bullets: [
      "nexID conecta referencias físicas declaradas con identidad digital, evidencia de mensajes NFC/QR y flujos gobernados; no declara verificado el objeto solo por el registro.",
      "Arquitectura Híbrida: base de datos segura por defecto para una integración sencilla, con opción de activar tecnología blockchain.",
      "Monetización escalable mediante hardware, integración en fábrica, suscripción mensual y licencias del sistema."
    ]
  },
  {
    title: "2) El Problema del Mercado",
    tagline: "Falsificación y Pérdida del Cliente",
    bullets: [
      "Los códigos QR estáticos y hologramas son copiables por cualquier estafador mediante fotos.",
      "Las bodegas y marcas premium pierden el rastro de sus productos tras la venta en vinotecas o exportación.",
      "Hipótesis a validar por cliente: comparar CTR, conversión y recompra del canal actual contra el piloto nexID, con fuente, período y baseline documentados."
    ]
  },
  {
    title: "3) La Solución Híbrida",
    tagline: "Servidor en Nube Segura + Propiedad Digital",
    bullets: [
      "Firma criptográfica dinámica validada contra un backend controlado, con políticas de acceso, rate limits y auditoría.",
      "Integración inmediata para marcas tradicionales sin necesidad de lidiar con criptomonedas o costos de transacción de red.",
      "Registro descentralizado opcional para generar certificados digitales de propiedad o evidencia externa cuando aporta valor."
    ]
  },
  {
    title: "4) Seguridad Criptográfica",
    tagline: "Monitoreo Activo de Claves",
    bullets: [
      "Solo un NTAG 424 correctamente provisionado genera mensajes SUN/SDM dinámicos por lectura; el backend valida mensaje, contador y política. La separación de claves por batch y el uso de KMS/HSM deben describirse según la configuración realmente desplegada.",
      "Señales de riesgo activas: alerta si el mismo chip aparece en ciudades o canales incompatibles.",
      "TagTamper reporta una transición del circuito TT después de integración y QA correctos; esa señal no prueba por sí sola apertura física, contenido ni causa."
    ]
  },
  {
    title: "5) Studio de Contenido nexID",
    tagline: "Automatización y asistencia de tono",
    bullets: [
      "Reescritura de campañas comerciales en 3 perfiles: Sommelier, Club Privado y Modern Web3.",
      "Analítica de contenido: calcula scores internos de tono y claridad; no los presenta como impacto comercial medido sin telemetría.",
      "Traducción semántica inteligente de palabras planas a jerga enológica y tecnológica premium."
    ]
  },
  {
    title: "6) Fidelidad & Gamificación VIP",
    tagline: "Estatus y Cava Digital 3D",
    bullets: [
      "Cava digital interactiva donde los consumidores reclaman la propiedad y coleccionan sus botellas.",
      "Categorías de membresía metálica (Bronce, Plata, Oro) con beneficios y preventas exclusivas.",
      "Gobernanza activa: encuestas de comunidad para decidir cortes del próximo Blend o diseño de etiquetas."
    ]
  },
  {
    title: "7) Tracción y Modelo B2B",
    tagline: "SaaS Recurrente y Alto Margen",
    bullets: [
      "Ingresos recurrentes por SaaS de acceso al CRM, mapa operacional, automatizaciones y portal VIP.",
      "Hipótesis editable del modelo: markup de hardware del 40% antes de descuentos, logística e impuestos; no es un margen observado ni garantizado.",
      "Ecosistema multimercado aplicable a Bodegas, Cosmética, Farmacéutica, Agro y Eventos."
    ]
  },
  {
    title: "8) Runtime Demo Checklist",
    tagline: "Demostración práctica con evidencia en 3 minutos",
    bullets: [
      "1. Hackear QR: Demostrar cómo se clona un QR fotocopiándolo desde una pantalla.",
      "2. Tap NFC: Acercar el móvil a una botella con chip nexID y abrir el Portal VIP sin instalar apps.",
      "3. CRM: Mostrar el tap solo después de confirmar que el evento llegó al stream y conserva su fuente."
    ]
  }
];

const investorAtlasPoints: VectorMapPoint[] = [
  { id: "origin", label: "LATAM", sublabel: "Piloto comercial", lat: -34.6037, lng: -58.3816, scans: 1, risk: 0, tone: "origin", stageLabel: "Entrada", evidence: "QR/NFC según caso" },
  { id: "custody-miami", label: "Miami", sublabel: "Canal export", lat: 25.7617, lng: -80.1918, scans: 1, risk: 0, tone: "hub", stageLabel: "Canal", evidence: "Retail / distribución" },
  { id: "custody-madrid", label: "Madrid", sublabel: "DPP / compliance", lat: 40.4168, lng: -3.7038, scans: 1, risk: 0, tone: "hub", stageLabel: "Europa", evidence: "Passport opcional" },
  { id: "tap", label: "Zurich", sublabel: "Producto premium", lat: 47.3769, lng: 8.5417, scans: 1, risk: 0, tone: "tap", stageLabel: "Tap final", evidence: "Claim controlado" },
];

const investorAtlasRoutes: VectorMapRoute[] = [
  { id: "investor-route-latam-miami", fromLat: -34.6037, fromLng: -58.3816, toLat: 25.7617, toLng: -80.1918, label: "LATAM -> Miami", tone: "info", evidence: "Expansión demo" },
  { id: "investor-route-miami-madrid", fromLat: 25.7617, fromLng: -80.1918, toLat: 40.4168, toLng: -3.7038, label: "Miami -> Madrid", tone: "info", evidence: "DPP / SDK" },
  { id: "investor-route-madrid-zurich", fromLat: 40.4168, fromLng: -3.7038, toLat: 47.3769, toLng: 8.5417, label: "Madrid -> Zurich", tone: "success", evidence: "Tap demo reportado" },
];

function InvestorMobileOutput() {
  const metrics = [
    { label: "SUN", value: "DEMO" },
    { label: "Claim", value: "No emitido" },
    { label: "Offline", value: "Provisional" },
  ];

  return (
    <div className="investor-proof-mobile-card" data-investor-phone="true" aria-label="Salida celular simulada para inversores">
      <div className="investor-proof-mobile-shell">
        <div className="investor-proof-mobile-status">
          <Smartphone className="h-4 w-4" />
          <span>Escenario demo</span>
          <em>Server-side</em>
        </div>
        <div className="investor-proof-mobile-hero">
          <ShieldCheck className="h-9 w-9" />
          <div>
            <p>Salida celular</p>
            <strong>Mensaje NFC validado</strong>
            <span>Escenario demo: SUN dinámico; no autentica el objeto físico</span>
          </div>
        </div>
        <div className="investor-proof-mobile-product">
          <span>N</span>
          <div>
            <strong>Producto demo</strong>
            <p>Atlas, riesgo y claim en una vista</p>
          </div>
        </div>
        <div className="investor-proof-mobile-metrics">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
            </div>
          ))}
        </div>
        <p className="investor-proof-mobile-note">
          Sin conexión, el consumidor ve datos públicos o guardados, y la validación fuerte del mensaje queda pendiente hasta el backend o un verificador autorizado.
        </p>
      </div>
      <div className="investor-proof-mobile-footer">
        <CheckCircle2 className="h-4 w-4" />
        <span>Polygon/IOTA se activan por política, no por cada tap.</span>
      </div>
    </div>
  );
}

function InvestorVerticalMoat() {
  return (
    <section className="grid gap-5 rounded-3xl border border-cyan-300/15 bg-slate-950/72 p-5 shadow-2xl backdrop-blur-md xl:grid-cols-[0.95fr_1.05fr]">
      <div className="v3-space-y-5">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-300">Mercados atacables</p>
          <h2 className="mt-2 text-2xl font-black leading-tight tracking-tight text-white md:text-3xl">La misma infraestructura para muchos rubros, no una demo aislada.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
            QR baja la barrera de entrada, NFC/424 TT protege productos de mayor valor y el SDK conecta POS, CRM, marketplace, webhooks e inteligencia comercial por industria.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {platformVerticals.map((item) => (
            <a key={item.id} href={demoLabHrefForVertical(item.demoVertical)} className="investor-vertical-card group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] transition hover:border-cyan-300/35 hover:bg-cyan-500/10">
              <div className="investor-vertical-card__media h-24 overflow-hidden bg-slate-950">
                <img src={item.image} alt={`${item.title} nexID`} className="investor-vertical-card__image investor-vertical-card__image--dark h-full w-full object-cover opacity-82 transition duration-500 group-hover:scale-105 group-hover:opacity-100" />
                <img src={item.imageLight} alt="" aria-hidden="true" className="investor-vertical-card__image investor-vertical-card__image--light h-full w-full object-cover opacity-0 transition duration-500 group-hover:scale-105" />
              </div>
              <div className="p-3">
                <p className="text-sm font-black text-white">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-400">{item.body}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="rounded-full border border-white/10 bg-slate-950/70 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-cyan-100">{tag}</span>
                  ))}
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
      <div className="investor-proof-atlas">
        <div className="investor-proof-output-grid">
          <div className="investor-proof-atlas-map" aria-label="Diagrama conceptual no geográfico para inversores" data-geographic="false">
            <HeroTrustNetworkDiagram points={investorAtlasPoints} routes={investorAtlasRoutes} selectedPointId="tap" />
          </div>
          <InvestorMobileOutput />
        </div>
        <div className="investor-proof-live-card">
          <span>Salida celular</span>
          <strong>Producto, señales y próximo paso en un solo tap</strong>
          <p>El inversor ve el flujo digital, la política y la próxima acción comercial sin inventar ubicaciones, recorridos ni evidencia física.</p>
        </div>
      </div>
    </section>
  );
}

export function ThreeDProduct({ active, tapping, labelImageUrl, industry, chipModel }: { active: boolean; tapping: boolean; labelImageUrl?: string | null; industry: string; chipModel: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  // Sin WebGL (equipo sin aceleración, GPU bloqueada o demasiados contextos abiertos) se muestra una silueta estática.
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  
  useEffect(() => {
    if (typeof window === "undefined" || !mountRef.current) return;
    
    const container = mountRef.current;
    const width = container.clientWidth || 130;
    const height = container.clientHeight || 240;
    
    // Scene
    const scene = new THREE.Scene();
    
    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 6.2, 20);
    camera.lookAt(0, 5.8, 0);
    
    // Renderer
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      // Antes este error tiraba abajo la página completa; ahora el resto de la presentación sigue funcionando.
      setWebglUnavailable(true);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);
    
    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);
    
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.3);
    mainLight.position.set(6, 12, 10);
    scene.add(mainLight);
    
    const fillLight = new THREE.DirectionalLight(0x06b6d4, 0.75); // Cyan fill
    fillLight.position.set(-6, 5, -5);
    scene.add(fillLight);
    
    const rimLight = new THREE.DirectionalLight(0x8b5cf6, 0.9); // Purple rim
    rimLight.position.set(0, 10, -8);
    scene.add(rimLight);

    // Dynamic Hotspot coordinates and neck lighting
    let hotspotY = 11.0;
    let hotspotX = 0;
    let hotspotZ = 0;
    
    if (industry === "botellas") {
      hotspotY = 5.2;
    } else if (industry === "cosmetica") {
      hotspotY = 4.65;
    } else if (industry === "agro") {
      hotspotX = 0.8;
      hotspotY = 5.15;
    } else if (industry === "pharma") {
      hotspotY = 4.45;
    } else if (industry === "eventos") {
      hotspotY = 2.2;
      hotspotZ = 0.06;
    }

    const hotspotLight = new THREE.PointLight(0x06b6d4, 0, 8);
    hotspotLight.position.set(hotspotX, hotspotY, hotspotZ);
    scene.add(hotspotLight);
    
    // Main Product Group
    const productGroup = new THREE.Group();
    scene.add(productGroup);
    
    let mainGeometry: THREE.BufferGeometry | null = null;
    let mainMaterial: THREE.Material | null = null;
    let labelGeometry: THREE.BufferGeometry | null = null;
    let labelX = 0;
    let labelY = 0;
    let labelZ = 0;
    let labelRotationY = 0;

    // Build Morphing Geometries
    if (industry === "botellas") {
      // Reusable smart bottle / refill container, separate from wine.
      mainGeometry = new THREE.CylinderGeometry(1.35, 1.55, 5.2, 32);
      mainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        roughness: 0.16,
        metalness: 0.04,
        transmission: 0.18,
        thickness: 0.5,
        ior: 1.45,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.84,
      });
      const refillBody = new THREE.Mesh(mainGeometry, mainMaterial);
      refillBody.position.y = 2.6;
      productGroup.add(refillBody);

      const capGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.75, 32);
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xe5e7eb,
        roughness: 0.18,
        metalness: 0.82,
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(0, 5.55, 0);
      productGroup.add(cap);

      const gripGeo = new THREE.CylinderGeometry(1.58, 1.54, 2.2, 32, 1, true);
      const gripMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        roughness: 0.36,
        metalness: 0.02,
        transparent: true,
        opacity: 0.72,
      });
      const grip = new THREE.Mesh(gripGeo, gripMat);
      grip.position.y = 2.55;
      productGroup.add(grip);

      labelGeometry = new THREE.PlaneGeometry(2.4, 2.6);
      labelY = 2.6;
      labelZ = 1.57;
    } else if (industry === "cosmetica") {
      // Rectangular glass perfume bottle
      mainGeometry = new THREE.BoxGeometry(3, 4.5, 1.8);
      mainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.05,
        metalness: 0.1,
        transmission: 0.95,
        thickness: 0.8,
        ior: 1.5,
        clearcoat: 1.0,
      });
      const perfumeBody = new THREE.Mesh(mainGeometry, mainMaterial);
      perfumeBody.position.y = 2.25;
      productGroup.add(perfumeBody);
      
      // Golden collar
      const collarGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.5, 16);
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe2b857,
        roughness: 0.2,
        metalness: 0.9,
      });
      const collar = new THREE.Mesh(collarGeo, goldMat);
      collar.position.set(0, 4.6, 0);
      productGroup.add(collar);
      
      // Spray cap
      const capGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.7, 16);
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(0, 5.2, 0);
      productGroup.add(cap);
      
      labelGeometry = new THREE.PlaneGeometry(2.4, 2.8);
      labelY = 2.25;
      labelZ = 0.91;
      
    } else if (industry === "agro") {
      // Stout plastic chemical canister
      mainGeometry = new THREE.BoxGeometry(3.6, 5.0, 2.6);
      mainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0, // Industrial matte white/gray plastic
        roughness: 0.4,
        metalness: 0.05,
        clearcoat: 0.1,
      });
      const canisterBody = new THREE.Mesh(mainGeometry, mainMaterial);
      canisterBody.position.y = 2.5;
      productGroup.add(canisterBody);
      
      // Offset colored cap
      const capGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.5, 16);
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xd97706, // Orange cap
        roughness: 0.5,
        metalness: 0.1,
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(0.8, 5.15, 0);
      productGroup.add(cap);
      
      // Handle
      const handleGeo = new THREE.BoxGeometry(0.4, 1.8, 0.8);
      const handle = new THREE.Mesh(handleGeo, mainMaterial);
      handle.position.set(-0.8, 5.2, 0);
      productGroup.add(handle);
      
      labelGeometry = new THREE.PlaneGeometry(3.0, 3.4);
      labelY = 2.5;
      labelZ = 1.31;
      
    } else if (industry === "pharma") {
      // Amber glass medicine bottle
      mainGeometry = new THREE.CylinderGeometry(1.4, 1.4, 4.2, 32);
      mainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x451a03, // Amber glass
        roughness: 0.08,
        metalness: 0.1,
        transmission: 0.65,
        thickness: 0.6,
        ior: 1.5,
        clearcoat: 0.8,
      });
      const pharmaBody = new THREE.Mesh(mainGeometry, mainMaterial);
      pharmaBody.position.y = 2.1;
      productGroup.add(pharmaBody);
      
      // White plastic child safety cap
      const capGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.7, 32);
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.6,
        metalness: 0.1,
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(0, 4.45, 0);
      productGroup.add(cap);
      
      labelGeometry = new THREE.CylinderGeometry(1.41, 1.41, 2.8, 32, 1, true);
      labelY = 2.1;
      
    } else if (industry === "eventos") {
      // VIP Pass Smart Card
      mainGeometry = new THREE.BoxGeometry(4.4, 3.0, 0.08);
      mainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x111827, // Matte carbon fiber card
        roughness: 0.15,
        metalness: 0.95,
        clearcoat: 1.0,
      });
      const cardBody = new THREE.Mesh(mainGeometry, mainMaterial);
      cardBody.position.y = 2.2;
      productGroup.add(cardBody);
      
      // Gold circuit chip inlay
      const plateGeo = new THREE.BoxGeometry(0.8, 0.8, 0.02);
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe2b857,
        roughness: 0.1,
        metalness: 0.9,
      });
      const plate = new THREE.Mesh(plateGeo, goldMat);
      plate.position.set(-1.4, 2.2, 0.05);
      productGroup.add(plate);
      
      labelGeometry = new THREE.PlaneGeometry(4.2, 2.8);
      labelY = 2.2;
      labelZ = 0.045;
      
    } else {
      // Default: Wine Bottle
      const points = [];
      points.push(new THREE.Vector2(0, 0));
      points.push(new THREE.Vector2(1.7, 0));
      points.push(new THREE.Vector2(1.8, 0.1));
      points.push(new THREE.Vector2(1.85, 0.4));
      points.push(new THREE.Vector2(1.85, 6.0));
      points.push(new THREE.Vector2(1.75, 6.8));
      points.push(new THREE.Vector2(1.5, 7.5));
      points.push(new THREE.Vector2(1.5, 7.5));
      points.push(new THREE.Vector2(1.1, 8.2));
      points.push(new THREE.Vector2(0.7, 8.8));
      points.push(new THREE.Vector2(0.55, 9.3));
      points.push(new THREE.Vector2(0.55, 12.0));
      points.push(new THREE.Vector2(0.65, 12.1));
      points.push(new THREE.Vector2(0.65, 12.4));
      points.push(new THREE.Vector2(0.5, 12.5));
      points.push(new THREE.Vector2(0, 12.5));
      
      mainGeometry = new THREE.LatheGeometry(points, 32);
      mainMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x061e0e,
        roughness: 0.04,
        metalness: 0.1,
        transmission: 0.8,
        thickness: 0.9,
        ior: 1.5,
        clearcoat: 1.0,
      });
      
      const bottleMesh = new THREE.Mesh(mainGeometry, mainMaterial);
      bottleMesh.position.y = 0.2;
      productGroup.add(bottleMesh);
      
      labelGeometry = new THREE.CylinderGeometry(1.86, 1.86, 3.8, 32, 1, true);
      labelY = 3.6;
    }
    
    // Label Canvas
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    const drawLabel = (bgImage?: HTMLImageElement) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, 512, 512);
      
      if (bgImage) {
        ctx.drawImage(bgImage, 0, 0, 512, 512);
        ctx.fillStyle = "rgba(9, 9, 11, 0.55)";
        ctx.fillRect(0, 0, 512, 512);
      } else {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(0, 0, 512, 512);
      }
      
      // Golden borders
      ctx.strokeStyle = "#e2b857";
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 472, 472);
      ctx.lineWidth = 2;
      ctx.strokeRect(30, 30, 452, 452);
      
      // Tailored Label content based on selected industry
      let title = "N E X I D";
      let subtitle = "Producto demo · ficha pendiente";
      let detail1 = "ORIGEN: DEMO / SIN FUENTE";
      let chipName = chipModel === "tamper" ? "NTAG 424 DNA TT" : chipModel === "dna" ? "NTAG 424 DNA" : "NTAG 215";
      let detail2 = `NFC CHIP: ${chipName}`;
      
      if (industry === "botellas") {
        title = "N E X I D   R E F I L L";
        subtitle = "Envase circular inteligente";
        detail1 = "ORIGEN: DEMO / SIN FUENTE";
      } else if (industry === "cosmetica") {
        title = "N E X I D   A U R A";
        subtitle = "Eau de Parfum Premium";
        detail1 = "ORIGEN: DEMO / SIN FUENTE";
      } else if (industry === "agro") {
        title = "N E X I D   A G R O";
        subtitle = "Producto agro demo · ficha pendiente";
        detail1 = "ORIGEN: DEMO / SIN FUENTE";
      } else if (industry === "pharma") {
        title = "N E X I D   P H A R M A";
        subtitle = "Producto pharma demo · ficha pendiente";
        detail1 = "ORIGEN: DEMO / SIN FUENTE";
      } else if (industry === "eventos") {
        title = "N E X I D   P A S S";
        subtitle = "Credencial demo · política pendiente";
        detail1 = "LUGAR: DEMO / SIN FUENTE";
      }
      
      // Text
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(title, 256, 100);
      
      ctx.fillStyle = "#e2b857";
      ctx.font = "italic 700 24px Georgia, serif";
      ctx.fillText(subtitle, 256, 160);
      
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "600 16px monospace";
      ctx.fillText("SERVIDOR SEGURO Y REGISTRO DIGITAL", 256, 220);
      
      // Shield logo in gold
      ctx.strokeStyle = "#e2b857";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(256, 260);
      ctx.lineTo(300, 280);
      ctx.lineTo(290, 330);
      ctx.quadraticCurveTo(256, 370, 256, 370);
      ctx.quadraticCurveTo(222, 330, 222, 330);
      ctx.lineTo(212, 280);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "#e2b857";
      ctx.fill();
      
      // n inside shield
      ctx.fillStyle = "#000000";
      ctx.font = "900 28px sans-serif";
      ctx.fillText("N", 256, 320);
      
      // Details
      ctx.fillStyle = "#e2b857";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(detail1, 256, 410);
      ctx.fillStyle = "#6b7280";
      ctx.font = "14px monospace";
      ctx.fillText(detail2, 256, 440);
    };
    
    const labelTexture = new THREE.CanvasTexture(canvas);

    if (labelImageUrl) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = labelImageUrl;
      img.onload = () => {
        drawLabel(img);
        labelTexture.needsUpdate = true;
      };
    } else {
      drawLabel();
      labelTexture.needsUpdate = true;
    }
    
    const labelMaterial = new THREE.MeshStandardMaterial({
      map: labelTexture,
      roughness: 0.6,
      metalness: 0.1,
      bumpScale: 0.05,
    });
    
    if (labelGeometry) {
      const labelMesh = new THREE.Mesh(labelGeometry, labelMaterial);
      labelMesh.position.set(labelX, labelY, labelZ);
      labelMesh.rotation.y = labelRotationY;
      productGroup.add(labelMesh);
    }
    
    // NFC Chip hotspot torus
    const hotspotGeometry = new THREE.TorusGeometry(0.6, 0.08, 16, 64);
    const hotspotMaterial = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.7,
    });
    const hotspotMesh = new THREE.Mesh(hotspotGeometry, hotspotMaterial);
    
    // Rotate events card hotspot to lay flat against the face, otherwise standard collar
    if (industry === "eventos") {
      hotspotMesh.position.set(hotspotX, hotspotY, hotspotZ);
    } else {
      hotspotMesh.rotation.x = Math.PI / 2;
      hotspotMesh.position.set(hotspotX, hotspotY, hotspotZ);
    }
    productGroup.add(hotspotMesh);
    
    // Animation loop variables
    let animationFrameId: number;
    let targetRotationY = 0;
    let currentRotationY = 0;
    let isDragging = false;
    let previousMouseX = 0;
    
    // Drag rotation controls
    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMouseX = e.clientX;
    };
    
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - previousMouseX;
      targetRotationY += deltaX * 0.015;
      previousMouseX = e.clientX;
    };
    
    const onMouseUp = () => {
      isDragging = false;
    };
 
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        previousMouseX = e.touches[0].clientX;
      }
    };
 
    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - previousMouseX;
      targetRotationY += deltaX * 0.015;
      previousMouseX = e.touches[0].clientX;
    };
 
    const onTouchEnd = () => {
      isDragging = false;
    };
    
    container.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    container.addEventListener("touchstart", onTouchStart);
    window.addEventListener("touchmove", onTouchMove);
    window.addEventListener("touchend", onTouchEnd);
    
    let clock = new THREE.Clock();
    
    const animate = () => {
      const elapsedTime = clock.getElapsedTime();
      
      // Auto-rotation when not dragging
      if (!isDragging) {
        targetRotationY += 0.003;
      }
      
      // Smooth interpolation for rotation
      currentRotationY += (targetRotationY - currentRotationY) * 0.1;
      productGroup.rotation.y = currentRotationY;
      
      // Floating motion
      productGroup.position.y = Math.sin(elapsedTime * 1.5) * 0.15;
      
      // Handle active state - spin and shine
      if (active) {
        hotspotMaterial.color.setHex(0xa855f7); // Purple success
        hotspotMesh.scale.setScalar(1 + Math.sin(elapsedTime * 6) * 0.15);
        hotspotMaterial.opacity = 0.9;
        hotspotLight.intensity = 2.0 + Math.sin(elapsedTime * 10) * 0.5;
      } else if (tapping) {
        // Blink light rapidly
        hotspotMaterial.color.setHex(0x06b6d4); // Cyan read
        const speed = Math.sin(elapsedTime * 25) > 0 ? 1 : 0;
        hotspotMaterial.opacity = speed * 0.8 + 0.1;
        hotspotLight.intensity = speed * 2.5;
        hotspotMesh.scale.setScalar(1 + speed * 0.25);
      } else {
        // Idle heartbeat glow
        hotspotMaterial.color.setHex(0x06b6d4); // Cyan idle
        hotspotMaterial.opacity = 0.4 + Math.sin(elapsedTime * 3) * 0.25;
        hotspotLight.intensity = 0.4 + Math.sin(elapsedTime * 3) * 0.25;
        hotspotMesh.scale.setScalar(1 + Math.sin(elapsedTime * 3) * 0.08);
      }
      
      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };
    
    const animateRef = animate;
    animateRef();
    
    // Resize handler
    const handleResize = () => {
      const w = container.clientWidth || 130;
      const h = container.clientHeight || 240;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    
    window.addEventListener("resize", handleResize);
    
    // Clean up
    return () => {
      cancelAnimationFrame(animationFrameId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      
      if (mainGeometry) mainGeometry.dispose();
      if (mainMaterial) mainMaterial.dispose();
      if (labelGeometry) labelGeometry.dispose();
      labelMaterial.dispose();
      labelTexture.dispose();
      hotspotGeometry.dispose();
      hotspotMaterial.dispose();
      
      container.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      container.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("resize", handleResize);
    };
  }, [active, tapping, labelImageUrl, industry, chipModel]);
  
  return (
    <div ref={mountRef} className={`w-full h-full relative ${webglUnavailable ? "" : "cursor-grab active:cursor-grabbing"}`}>
      {webglUnavailable ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 text-center" role="img" aria-label="Vista estática del producto: la vista 3D no está disponible en este dispositivo">
          <svg viewBox="0 0 80 200" className="h-[62%] w-auto" aria-hidden="true">
            <defs>
              <linearGradient id="three-d-fallback-body" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#0b3b2e" />
                <stop offset="0.5" stopColor="#14684f" />
                <stop offset="1" stopColor="#072a21" />
              </linearGradient>
            </defs>
            <path d="M33 4h14v34c0 10 15 18 15 38v108a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12V76c0-20 15-28 15-38Z" fill="url(#three-d-fallback-body)" stroke="#67e8f9" strokeOpacity="0.45" strokeWidth="1.5" />
            <rect x="22" y="96" width="36" height="46" rx="3" fill="#f8fafc" fillOpacity="0.92" />
            <circle cx="40" cy="119" r="9" fill="none" stroke="#0e7490" strokeWidth="2" />
            <path d="M36 119a4 4 0 0 1 8 0M33 119a7 7 0 0 1 14 0" fill="none" stroke="#0e7490" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="text-[11px] font-semibold leading-4 text-slate-300">Vista 3D no disponible en este dispositivo</span>
        </div>
      ) : null}
    </div>
  );
}

// Industry ROI presets data structure
export interface IndustryPreset {
  name: string;
  label: string;
  volume: number;
  fraudRate: number;
  icon: string;
  price: number;
  defaultChip: "tamper" | "dna" | "ntag";
  defaultChipCost: number;
}

export const INDUSTRY_PRESETS: IndustryPreset[] = [
  { name: "botellas", label: "Botellas & Refill", volume: 500000, fraudRate: 2.6, icon: "BTL", price: 8, defaultChip: "ntag", defaultChipCost: 0.50 },
  { name: "bodegas", label: "Bodegas Premium", volume: 150000, fraudRate: 4.2, icon: "🍷", price: 45, defaultChip: "tamper", defaultChipCost: 1.00 },
  { name: "cosmetica", label: "Cosmética de Lujo", volume: 300000, fraudRate: 5.5, icon: "💄", price: 75, defaultChip: "tamper", defaultChipCost: 1.00 },
  { name: "agro", label: "Agro Premium", volume: 80000, fraudRate: 6.8, icon: "🌾", price: 60, defaultChip: "dna", defaultChipCost: 0.80 },
  { name: "pharma", label: "Farmacéutica (Alto Costo)", volume: 50000, fraudRate: 3.5, icon: "🧪", price: 120, defaultChip: "tamper", defaultChipCost: 1.00 },
  { name: "eventos", label: "Eventos & Tickets VIP", volume: 25000, fraudRate: 8.5, icon: "🎫", price: 50, defaultChip: "ntag", defaultChipCost: 0.50 },
];

export const INDUSTRY_SIM_DETAILS: Record<string, {
  productName: string;
  location: string;
  authText: string;
  selloText: string;
  nodes: string[];
  iot: string[];
  steps: Array<{ title: string; desc: string }>;
  detailsTitle: string;
  detailsTagline: string;
  detailsGrid: Array<{ label: string; val: string }>;
  detailsQuote: string;
  mintTitle: string;
  mintDesc: string;
  mintSuccess: string;
  reward1Title: string;
  reward1Sub: string;
  reward2Title: string;
  reward2Sub: string;
  marketTitle: string;
  marketDesc: string;
  tabLabels: string[];
  chatPrompts: Array<{ label: string; q: string }>;
}> = {
  bodegas: {
    productName: "Producto demo · vino premium",
    location: "Origen no cargado · DEMO",
    authText: "Evidencia NFC simulada",
    selloText: "Estado TT reportado · no físico",
    nodes: ["ORG", "HUB", "DEST", "TAP"],
    iot: ["Temp: DEMO / sin fuente", "Hum: DEMO / sin fuente", "Fuente: pendiente"],
    steps: [
      { title: "1. Origen declarado", desc: "Dato demo · cargar ficha aprobada" },
      { title: "2. Logística reportada", desc: "Sin eventos reales cargados en esta demo" },
      { title: "3. Señal TT", desc: "Estado demo; no prueba el sello físico" }
    ],
    detailsTitle: "Ficha Enológica",
    detailsTagline: "DEMO · SIN FUENTE",
    detailsGrid: [
      { label: "Varietal:", val: "No cargado" },
      { label: "Crianza:", val: "No cargada" },
      { label: "Crítica:", val: "Sin fuente" },
      { label: "Servicio:", val: "Ver ficha aprobada" }
    ],
    detailsQuote: '"Dato demo no verificado: cargá la ficha enológica aprobada para mostrar varietal, servicio y notas de cata."',
    mintTitle: "Registrar en Blockchain",
    mintDesc: "Generá un certificado de ownership o claim transferible cuando la marca habilita Polygon para esta línea.",
    mintSuccess: "Certificado de ownership generado en modo Polygon demo.",
    reward1Title: "Copa de Degustación",
    reward1Sub: "Beneficio demo · no habilitado",
    reward2Title: "Tour VIP Bodega",
    reward2Sub: "Beneficio demo · sin convenio",
    marketTitle: "Marketplace Cava VIP",
    marketDesc: "Cava de compra y venta entre coleccionistas",
    tabLabels: ["Sello", "Web3", "Premios", "Cava", "Chat"],
    chatPrompts: [
      { label: "🍷 Maridaje", q: "¿Con qué comida marida este blend?" },
      { label: "🍇 Notas de Cata", q: "¿Cuáles son sus notas de cata?" },
      { label: "🏔️ Origen", q: "¿Cuál es el origen de este viñedo?" }
    ]
  },
  botellas: {
    productName: "Envase circular · DEMO",
    location: "Red no cargada · DEMO",
    authText: "Evidencia de ciclo simulada",
    selloText: "Estado operativo no verificado",
    nodes: ["PLT", "DIST", "POS", "RET"],
    iot: ["Temp: DEMO / sin fuente", "GS1: ejemplo no verificado", "Retorno: sin evento real"],
    steps: [
      { title: "1. Producción y serialización", desc: "Flujo demo; requiere manifiesto aprobado" },
      { title: "2. Distribución y venta", desc: "Canal demo; requiere eventos de la marca" },
      { title: "3. Retorno o refill", desc: "Sin operación real ni incentivo habilitado" }
    ],
    detailsTitle: "Ficha de envase",
    detailsTagline: "DEMO · SIN FUENTE",
    detailsGrid: [
      { label: "Formato:", val: "Ejemplo demo" },
      { label: "Ciclo:", val: "Política no cargada" },
      { label: "Carrier:", val: "Configuración pendiente" },
      { label: "Estado:", val: "No verificado" }
    ],
    detailsQuote: '"Dato demo no verificado: cargá manifiesto, política y eventos del operador para mostrar el ciclo real."',
    mintTitle: "Registrar evidencia de ciclo",
    mintDesc: "Notariza hitos relevantes del envase cuando aportan valor operativo y deja la trazabilidad diaria en nexID.",
    mintSuccess: "Evidencia de ciclo preparada para auditoria.",
    reward1Title: "Deposito retornable",
    reward1Sub: "Credito por devolver envase",
    reward2Title: "Refill autorizado",
    reward2Sub: "Beneficio en punto de recarga",
    marketTitle: "Red circular",
    marketDesc: "Operadores, puntos de recarga e incentivos conectados",
    tabLabels: ["Envase", "Evidencia", "Incentivos", "Red", "Chat"],
    chatPrompts: [
      { label: "Retorno", q: "Como se valida el retorno de este envase?" },
      { label: "Refill", q: "Que puntos de recarga estan autorizados?" },
      { label: "ESG", q: "¿Qué evidencia queda para auditoría circular?" }
    ]
  },
  cosmetica: {
    productName: "Producto demo · perfumería",
    location: "Origen no cargado · DEMO",
    authText: "Evidencia NFC simulada",
    selloText: "Estado TT reportado · no físico",
    nodes: ["ORG", "HUB", "DEST", "TAP"],
    iot: ["Temp: DEMO / sin fuente", "UV: DEMO / sin fuente", "Sello: estado demo"],
    steps: [
      { title: "1. Origen declarado", desc: "Dato demo · cargar ficha aprobada" },
      { title: "2. Importación y fraccionado", desc: "Sin eventos reales cargados en esta demo" },
      { title: "3. Señal de apertura", desc: "Estado TT demo; no prueba contenido o cierre físico" }
    ],
    detailsTitle: "Ficha de Fragancia",
    detailsTagline: "DEMO · SIN FUENTE",
    detailsGrid: [
      { label: "Familia:", val: "No cargada" },
      { label: "Concentración:", val: "No cargada" },
      { label: "Formulador:", val: "Sin fuente" },
      { label: "Volumen:", val: "Ver ficha aprobada" }
    ],
    detailsQuote: '"Dato demo no verificado: cargá la ficha aprobada para mostrar composición, origen y notas olfativas."',
    mintTitle: "Certificado de Lujo Opcional",
    mintDesc: "Registrá ownership o certificado premium cuando la marca habilita Polygon para esta colección.",
    mintSuccess: "Certificado premium emitido en modo Polygon demo.",
    reward1Title: "Masterclass de Perfumería",
    reward1Sub: "Acceso digital exclusivo",
    reward2Title: "Muestra Exclusiva",
    reward2Sub: "Beneficio demo · no habilitado",
    marketTitle: "Colección Fragance VIP",
    marketDesc: "Intercambio exclusivo de frascos numerados",
    tabLabels: ["Sello", "Web3", "Regalos", "Club", "Chat"],
    chatPrompts: [
      { label: "💄 Fragancia", q: "¿Cuáles son las notas olfativas de este perfume?" },
      { label: "✨ Cuidado", q: "¿Es seguro para pieles sensibles?" },
      { label: "🇫🇷 Origen", q: "¿De dónde proviene la esencia?" }
    ]
  },
  agro: {
    productName: "Producto demo · agro",
    location: "Lote no cargado · DEMO",
    authText: "Evidencia NFC simulada",
    selloText: "Contenido no verificado",
    nodes: ["ORG", "HUB", "DEST", "TAP"],
    iot: ["Temp: DEMO / sin fuente", "Presión: DEMO / sin fuente", "Sello: estado demo"],
    steps: [
      { title: "1. Lote declarado", desc: "Dato demo · cargar ficha y documentos aprobados" },
      { title: "2. Despacho reportado", desc: "Sin eventos reales cargados en esta demo" },
      { title: "3. Señal TT", desc: "Estado demo; no prueba integridad ni contenido del bidón" }
    ],
    detailsTitle: "Ficha Fitosanitaria",
    detailsTagline: "DEMO · SIN FUENTE",
    detailsGrid: [
      { label: "Compuesto:", val: "No cargado" },
      { label: "Pureza:", val: "No cargada" },
      { label: "Vencimiento:", val: "Ver ficha aprobada" },
      { label: "Aplicación:", val: "Ver etiqueta aprobada" }
    ],
    detailsQuote: '"Dato demo no verificado: cargá la etiqueta, ficha técnica y fuente regulatoria antes de mostrar composición o uso."',
    mintTitle: "Prueba Fitosanitaria Opcional",
    mintDesc: "Anclá evidencia agregada de trazabilidad o cumplimiento cuando el cliente necesita auditoría externa.",
    mintSuccess: "Resumen verificable del lote preparado para capa de prueba.",
    reward1Title: "Asesoramiento Agrónomo",
    reward1Sub: "Canal demo · no habilitado",
    reward2Title: "Descuento Reabastecimiento",
    reward2Sub: "Beneficio demo · sin convenio",
    marketTitle: "Trazabilidad de Lotes",
    marketDesc: "Trazabilidad de carbono y transferencia de lotes",
    tabLabels: ["Sello", "Web3", "Beneficios", "Lotes", "Chat"],
    chatPrompts: [
      { label: "🌾 Dosificación", q: "¿Cuál es la dosis recomendada por hectárea?" },
      { label: "🚜 Aplicación", q: "¿En qué condiciones climáticas se debe aplicar?" },
      { label: "🧪 Fitosanitario", q: "¿Qué hongos o plagas controla?" }
    ]
  },
  pharma: {
    productName: "Producto demo · pharma",
    location: "Cadena de frío · DEMO",
    authText: "Evidencia de lote simulada",
    selloText: "Temperatura y contenido no verificados",
    nodes: ["ORG", "HUB", "DEST", "TAP"],
    iot: ["Temp: DEMO / sin fuente", "Hum: DEMO / sin fuente", "Alertas: fuente pendiente"],
    steps: [
      { title: "1. Fabricación declarada", desc: "Dato demo · cargar ficha y fuente aprobadas" },
      { title: "2. Logística reportada", desc: "Sin telemetría ni eventos reales cargados" },
      { title: "3. Señal TT", desc: "Estado demo; no prueba cadena de frío ni contenido" }
    ],
    detailsTitle: "Ficha del Medicamento",
    detailsTagline: "DEMO · SIN FUENTE",
    detailsGrid: [
      { label: "Principio A.:", val: "No cargado" },
      { label: "Concentración:", val: "No cargada" },
      { label: "Temperatura:", val: "Sin telemetría" },
      { label: "Lote ID:", val: "Demo · no verificado" }
    ],
    detailsQuote: '"Dato demo no verificado: consultá el prospecto, la ficha técnica y la fuente regulatoria aprobadas."',
    mintTitle: "Pasaporte de Salud Auditable",
    mintDesc: "Prepará un resumen verificable de cadena de frío y lote cuando la política regulatoria lo permite.",
    mintSuccess: "Resumen médico verificable preparado para auditoría.",
    reward1Title: "Soporte al Paciente",
    reward1Sub: "Canal demo · no habilitado",
    reward2Title: "Rebaja Deducible",
    reward2Sub: "Verificar con prepaga",
    marketTitle: "Registro de Cadena de Frío",
    marketDesc: "Portal de verificación y auditoría médica de lotes",
    tabLabels: ["Sello", "Web3", "Auditoría", "Historial", "Chat"],
    chatPrompts: [
      { label: "❄️ Cadena de Frío", q: "¿Cuál fue el registro histórico de temperatura?" },
      { label: "🇩🇪 Procedencia", q: "¿Dónde se fabricó este lote?" },
      { label: "🛡️ Normativas", q: "¿Cumple con regulaciones FDA o EMA?" }
    ]
  },
  eventos: {
    productName: "Credencial demo · evento",
    location: "Ubicación no cargada · DEMO",
    authText: "Mensaje NFC simulado",
    selloText: "Acceso sujeto a política",
    nodes: ["SIST", "PROD", "ENTR", "VIP"],
    iot: ["Hora: DEMO / sin fuente", "Sector: no cargado", "Acceso: no verificado"],
    steps: [
      { title: "1. Ticket demo", desc: "Sin ticket real ni identidad asociada" },
      { title: "2. Credencial demo", desc: "Asignación simulada; requiere manifiesto" },
      { title: "3. Acceso demo", desc: "Sin evento de puerta ni permiso confirmado" }
    ],
    detailsTitle: "Detalles del Pase",
    detailsTagline: "DEMO · SIN FUENTE",
    detailsGrid: [
      { label: "Categoría:", val: "No cargada" },
      { label: "Ubicación:", val: "No cargada" },
      { label: "Catering:", val: "Sin fuente" },
      { label: "Beneficios:", val: "Política pendiente" }
    ],
    detailsQuote: '"Dato demo no verificado: cargá ticket, agenda, servicios y política aprobados por el organizador."',
    mintTitle: "Coleccionable Digital Opcional",
    mintDesc: "Convertí tu credencial física en un recuerdo digital transferible solo si el evento habilita esa política.",
    mintSuccess: "Coleccionable digital emitido en modo demo.",
    reward1Title: "Acceso Afterparty",
    reward1Sub: "Beneficio demo · no habilitado",
    reward2Title: "Preventa Summit 2027",
    reward2Sub: "Beneficio demo · sin convenio",
    marketTitle: "Marketplace de Entradas",
    marketDesc: "Canal seguro de transferencia P2P de pases",
    tabLabels: ["Ingreso", "Ticket", "Premios", "Market", "Chat"],
    chatPrompts: [
      { label: "🔑 Mis Accesos", q: "¿Qué áreas me permite ingresar este VIP Pass?" },
      { label: "🥂 Catering", q: "¿Qué incluye el catering Founders?" },
      { label: "⏱️ Horarios", q: "¿Cuál es la agenda de charlas y afterparty?" }
    ]
  }
};

// Backward-compatible wrapper for demo-lab
export function ThreeDBottle({ active, tapping, labelImageUrl }: { active: boolean; tapping: boolean; labelImageUrl?: string | null }) {
  return <ThreeDProduct active={active} tapping={tapping} labelImageUrl={labelImageUrl} industry="bodegas" chipModel="tamper" />;
}

// Interactive ROI & Financial Impact Calculator Component
interface RoiCalculatorProps {
  selectedPreset: string;
  setSelectedPreset: (v: string) => void;
  volume: number;
  setVolume: (v: number) => void;
  fraudRate: number;
  setFraudRate: (v: number) => void;
  retailPrice: number;
  setRetailPrice: (v: number) => void;
  selectedChipModel: "tamper" | "dna" | "ntag";
  setSelectedChipModel: (v: "tamper" | "dna" | "ntag") => void;
  chipCost: number;
  setChipCost: (v: number) => void;
  resellPrice: number;
  setResellPrice: (v: number) => void;
  businessProfile: "direct" | "reseller";
  setBusinessProfile: (v: "direct" | "reseller") => void;
  exportRegion: "latam" | "europe_usa" | "asia" | "grey_market";
  setExportRegion: (v: "latam" | "europe_usa" | "asia" | "grey_market") => void;
}

const REGION_ASSUMPTIONS = {
  latam: {
    source: "Preset de planificación editable",
    text: "Hipótesis inicial para LATAM. Debe reemplazarse por datos de merma, fraude y desvío observados por el cliente.",
    rate: 6.5
  },
  europe_usa: {
    source: "Preset de planificación editable",
    text: "Hipótesis inicial para Europa y EE.UU. No representa una tasa sectorial verificada ni una promesa de resultado.",
    rate: 4.2
  },
  asia: {
    source: "Preset de planificación editable",
    text: "Hipótesis inicial para Asia-Pacífico. Requiere evidencia del mercado, canal y vertical antes de una decisión comercial.",
    rate: 10.0
  },
  grey_market: {
    source: "Escenario de estrés editable",
    text: "Hipótesis de alta exposición a desvíos. Se usa para sensibilidad financiera, no como dato observado del cliente.",
    rate: 12.0
  }
};

export function RoiCalculator({
  selectedPreset,
  setSelectedPreset,
  volume,
  setVolume,
  fraudRate,
  setFraudRate,
  retailPrice,
  setRetailPrice,
  selectedChipModel,
  setSelectedChipModel,
  chipCost,
  setChipCost,
  resellPrice,
  setResellPrice,
  businessProfile,
  setBusinessProfile,
  exportRegion,
  setExportRegion
}: RoiCalculatorProps) {

  const [protectionRate, setProtectionRate] = useState(50);
  const [engagementRate, setEngagementRate] = useState(15);
  const protectionFactor = protectionRate / 100;
  const engagementFactor = engagementRate / 100;

  const handleChipModelChange = (model: "tamper" | "dna" | "ntag") => {
    setSelectedChipModel(model);
    let baseCost = 1.00;
    if (model === "dna") baseCost = 0.80;
    else if (model === "ntag") baseCost = 0.50;
    setChipCost(baseCost);
    setResellPrice(baseCost * 1.5);
  };

  const handleRegionChange = (region: "latam" | "europe_usa" | "asia" | "grey_market") => {
    setExportRegion(region);
    setFraudRate(REGION_ASSUMPTIONS[region].rate);
  };

  // Tiered SaaS Billing calculation (from User Feedback)
  // Base rate: $0.05 / bottle per month. Decrements by $0.01 per bottle every 5,000 monthly bottles (min $0.01 cap).
  // Minimum monthly volume to work is 1000 bottles/month. Maximum monthly SaaS fee is capped at $1000/month.
  const rawMonthlyVolume = volume / 12;
  const monthlyVolume = Math.max(1000, rawMonthlyVolume); // 1000 bottles/month minimum
  const pricePerBottle = Math.max(0.01, 0.05 - Math.floor(Math.max(0, monthlyVolume - 5000) / 5000) * 0.01);
  const nexIdSaaSMonthly = Math.min(1000, monthlyVolume * pricePerBottle); // Capped at $1000/month
  const nexIdSaaSYearly = nexIdSaaSMonthly * 12;

  // Direct B2B calculations
  const grossLoss = volume * retailPrice * (fraudRate / 100);
  const modeledAvoidedLoss = grossLoss * protectionFactor;
  const nexIdChipsCost = volume * chipCost;
  const totalDirectCost = nexIdChipsCost + nexIdSaaSYearly;
  const directNetSavings = modeledAvoidedLoss - totalDirectCost;

  // Reseller B2B2B calculations
  const hardwareCostToReseller = volume * chipCost;
  const hardwareRevenueFromClient = volume * resellPrice;
  const hardwareProfit = hardwareRevenueFromClient - hardwareCostToReseller;
  const saasReferralCommission = nexIdSaaSYearly * 0.20; // 20% setup & ongoing SaaS referral commission
  const totalResellerProfit = hardwareProfit + saasReferralCommission;

  // Output mappings based on business profile
  const isReseller = businessProfile === "reseller";
  const finalInvestment = isReseller ? hardwareCostToReseller : totalDirectCost;
  const finalNetGain = isReseller ? totalResellerProfit : directNetSavings;
  const roiMultiplier = finalInvestment > 0 ? (finalNetGain / finalInvestment) : 0;
  const dtcClients = Math.round(volume * engagementFactor);

  const [activeQuestion, setActiveQuestion] = useState("");
  const [aiThinking, setAiThinking] = useState(false);
  const [customQuery, setCustomQuery] = useState("");

  const getAiAnswer = (qId: string) => {
    const regionName = exportRegion === 'latam' ? 'Mendoza / Mercosur' : exportRegion === 'europe_usa' ? 'Europa / EE.UU.' : exportRegion === 'asia' ? 'Asia / Pacífico' : 'Mercado Gris Global';
    const regionSource = REGION_ASSUMPTIONS[exportRegion]?.source || "Preset editable";
    
    if (qId.startsWith("custom:")) {
      const userQuestion = qId.substring(7).toLowerCase();
      
      if (userQuestion.includes("gris") || userQuestion.includes("grey") || userQuestion.includes("mercado gris") || userQuestion.includes("desvio") || userQuestion.includes("desvío")) {
        return `El **Mercado Gris** (o distribución paralela) ocurre cuando tus productos originales son desviados fuera del canal de venta autorizado por la marca (por ejemplo, para ser vendidos en otro país o a través de plataformas online informales) aprovechando el arbitraje de precios.

¿Por qué es dañino para tu marca?
1. **Canibalización de precios**: Destruye la estructura de precios de tus distribuidores oficiales locales, desincentivando su inversión comercial.
2. **Pérdida de trazabilidad**: Al salir del canal oficial, no sabes dónde ni en qué condiciones de almacenamiento (temperatura, luz) se encuentra el producto.
3. **Riesgo de falsificación**: Facilita que intermediarios deshonestos mezclen botellas falsificadas con el stock original desviado.

¿Cómo lo soluciona nexID?
Al incorporar chips NFC seguros con firma criptográfica en el tapón, nexID asocia cada botella a un destino de exportación específico. Si una botella configurada para el mercado de "Mendoza / Mercosur" es escaneada por un consumidor final en "Londres / Europa", el sistema detecta la anomalía usando país, ciudad aproximada, canal, hora y contexto del tap. Esto permite abrir una investigación operativa sobre qué distribuidor podría estar rompiendo el acuerdo de exclusividad de canal.`;
      }
      
      if (userQuestion.includes("2.87") || userQuestion.includes("ahorra") || userQuestion.includes("perdida") || userQuestion.includes("pérdida") || userQuestion.includes("cómo se calcula") || userQuestion.includes("calcula") || userQuestion.includes("formula") || userQuestion.includes("fórmula")) {
        const lossVal = (retailPrice * (fraudRate / 100)).toFixed(2);
        const preventedVal = (retailPrice * (fraudRate / 100) * protectionFactor).toFixed(2);
        return `La pérdida potencial evitada de $${preventedVal} USD por unidad es el resultado de este escenario editable, no un ahorro observado. Se calcula con la siguiente fórmula:

Pérdida potencial evitada = Precio del Producto ($${retailPrice}.00 USD) × Tasa de Pérdida asumida (${fraudRate.toFixed(1)}%) × Efectividad asumida (${protectionRate.toFixed(0)}%).

Es decir: $${retailPrice}.00 × ${(fraudRate / 100).toFixed(3)} × ${protectionFactor.toFixed(2)} = $${preventedVal} USD.

El modelo supone una exposición de $${lossVal} USD por unidad y una pérdida potencial evitada de $${preventedVal} USD. El ratio hipotético frente al costo del chip es ${(chipCost > 0 ? (retailPrice * (fraudRate / 100) * protectionFactor / chipCost) : 0).toFixed(1)}x. Para convertirlo en ROI defendible hay que cargar merma real, grupo de control, tasa de adopción y costos completos del piloto.`;
      }
      
      if (userQuestion.includes("reutili") || userQuestion.includes("nuevo") || userQuestion.includes("lote") || userQuestion.includes("consumible")) {
        return `Para reducir el riesgo de reutilización, nexID valida el mensaje criptográfico asociado al UID del chip NFC. Cuando el carrier y el packaging integran TagTamper correctamente, TT puede reportar un cambio de estado después de la apertura; ese dato sigue siendo evidencia del tag y no certifica por sí solo el contenido, origen o custodia física. El impacto real sobre rellenado y mercado gris debe medirse en cada piloto según vertical, carrier, integración, adopción y política operativa.`;
      }
      
      if (userQuestion.includes("costo") || userQuestion.includes("precio") || userQuestion.includes("invert") || userQuestion.includes("plata") || userQuestion.includes("dinero") || userQuestion.includes("inversión")) {
        return `La inversión anual modelada es de $${finalInvestment.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD (incluye $${nexIdChipsCost.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD en chips y $${nexIdSaaSYearly.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD de suscripción SaaS). Con los supuestos editables actuales, la pérdida potencial evitada sería $${modeledAvoidedLoss.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD anuales y el balance hipotético $${finalNetGain.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD. No es ahorro garantizado: debe contrastarse con datos reales del piloto.`;
      }
      
      if (userQuestion.includes("tiempo") || userQuestion.includes("recuper") || userQuestion.includes("mes") || userQuestion.includes("dia") || userQuestion.includes("amorti")) {
        const paybackDays = modeledAvoidedLoss > 0 ? ((nexIdChipsCost / modeledAvoidedLoss) * 365) : 0;
        return `El escenario arroja un plazo teórico de ${paybackDays.toFixed(1)} días para cubrir solo el hardware con la pérdida potencial evitada. El costo mensual de chips sería $${Math.round(nexIdChipsCost / 12).toLocaleString(INVESTOR_NUMBER_LOCALE)} USD para unas ${Math.round(volume / 12).toLocaleString(INVESTOR_NUMBER_LOCALE)} unidades mensuales. Este plazo no es una promesa de recuperación: excluye variaciones de adopción, integración, operación y atribución, que deben medirse en el piloto.`;
      }
      
      if (userQuestion.includes("blockchain") || userQuestion.includes("web3") || userQuestion.includes("nft") || userQuestion.includes("seguridad") || userQuestion.includes("seguro") || userQuestion.includes("nube")) {
        return `La arquitectura de nexID utiliza un modelo híbrido: el backend valida la evidencia NFC, el CRM conserva eventos con su fuente y Polygon se usa cuando la marca necesita ownership, certificado transferible, NFT o claim público. El estado del stream se confirma en la interfaz; no se presume tiempo real extremo a extremo. La operación transaccional queda en backend/CRM y no publicamos datos sensibles. Para auditoría avanzada, se pueden anclar hashes agregados en Polygon/IOTA sin convertir cada lectura en una transacción.`;
      }

      if (userQuestion.includes("ayuda") || userQuestion.includes("como") || userQuestion.includes("plataforma") || userQuestion.includes("que es") || userQuestion.includes("explic")) {
        return `Esta herramienta construye un escenario financiero hipotético antes de comprar hardware. Configura volumen, precio, pérdida actual, efectividad esperada y adopción post-tap con datos propios. El motor aplica fórmulas determinísticas y transparentes; no usa inteligencia artificial ni convierte los supuestos en resultados reales.`;
      }
      
      return `Con las variables actuales, el escenario asigna $${(retailPrice * (fraudRate / 100) * protectionFactor).toFixed(2)} USD de pérdida potencial evitada por unidad y un balance anual hipotético de $${finalNetGain.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD. Son supuestos de planificación, no desempeño observado. Puedes evaluar sensibilidad cambiando pérdida, efectividad y adopción.`;
    }

    switch (qId) {
      case "non-reusable":
        return `Para reducir el riesgo de reutilización, nexID valida el mensaje criptográfico asociado al UID del chip NFC. Cuando el carrier y el packaging integran TagTamper correctamente, TT puede reportar un cambio de estado después de la apertura; ese dato sigue siendo evidencia del tag y no certifica por sí solo el contenido, origen o custodia física. El impacto real sobre rellenado y mercado gris debe medirse en cada piloto según vertical, carrier, integración, adopción y política operativa.`;
      
      case "tagtamper-cost":
        const extraInvestment = volume * 1.00;
        const baseInvestment = volume * 0.50;
        const diffCost = extraInvestment - baseInvestment;
        return `TagTamper representa una inversión modelada de $${extraInvestment.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD frente a $${baseInvestment.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD para un chip de $0.50: una diferencia de $${diffCost.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD. La detección física de apertura agrega una señal que el chip básico no ofrece, pero su impacto económico no puede inferirse sin medir tipos de fraude, carrier, adhesivo, instalación y tasa de apertura del caso real. La decisión debe salir de un piloto comparativo, no de una efectividad universal.`;
      
      case "payback-period":
        const monthlyChips = Math.round(nexIdChipsCost / 12);
        const monthlyGain = Math.round(finalNetGain / 12);
        const paybackDays = modeledAvoidedLoss > 0 ? ((nexIdChipsCost / modeledAvoidedLoss) * 365) : 0;
        const coverageRatio = chipCost > 0 ? ((retailPrice * (fraudRate / 100) * protectionFactor) / chipCost) : 0;
        return `Los chips son un insumo físico consumible por lote. En este escenario, cuestan $${nexIdChipsCost.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD anuales ($${monthlyChips.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD/mes), el balance hipotético es $${finalNetGain.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD anuales ($${monthlyGain.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD/mes), el plazo teórico es ${paybackDays.toFixed(1)} días y el ratio unitario ${coverageRatio.toFixed(1)}x. Ninguno es retorno observado: dependen de los supuestos editables y deben validarse contra un piloto y costos completos.`;
      
      case "region-influence":
        return `La región seleccionada (${regionName}) carga una hipótesis editable de pérdida del ${fraudRate.toFixed(1)}% desde el preset "${regionSource}". A $${retailPrice} USD por unidad, el modelo asigna $${(retailPrice * (fraudRate / 100)).toFixed(2)} USD de exposición potencial por unidad y ${dtcClients.toLocaleString(INVESTOR_NUMBER_LOCALE)} contactos post-tap con una adopción asumida del ${engagementRate.toFixed(0)}%. Reemplaza ambos valores por telemetría y datos financieros del cliente antes de presentar ROI al directorio.`;
      
      default:
        return "";
    }
  };

  const handleQuestionSelect = (qId: string) => {
    setAiThinking(true);
    setActiveQuestion(qId);
    setTimeout(() => {
      setAiThinking(false);
    }, 650);
  };

  const handleCustomQuerySubmit = () => {
    if (!customQuery.trim()) return;
    setAiThinking(true);
    const query = customQuery.toLowerCase();
    
    let foundId = `custom:${customQuery}`;
    
    setActiveQuestion(foundId);
    setCustomQuery("");
    setTimeout(() => {
      setAiThinking(false);
    }, 850);
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-8 lg:p-10 shadow-2xl relative overflow-hidden backdrop-blur-md">
      <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full filter blur-[100px] pointer-events-none" />
      
      <div className="v3-space-y-8">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 border-b border-white/5 pb-6">
          <div className="v3-space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-cyan-300">
              ⚡ Simulador Financiero B2B
            </div>
            <h2 className="text-2xl lg:text-3xl font-black text-white uppercase tracking-tight leading-none">
              Escenario de Pérdidas y ROI Hipotético
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Modelá sensibilidad financiera con supuestos editables. Los resultados no son ahorro observado, predicción ni garantía: un piloto debe validar merma, efectividad, adopción y costos reales.
            </p>
          </div>
          
          {/* Business Profile Selection */}
          <div className="flex gap-2 bg-slate-900/80 p-1 rounded-xl border border-white/10 shrink-0">
            <button
              onClick={() => setBusinessProfile("direct")}
              className={`px-3 py-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                !isReseller
                  ? "bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 shadow-lg"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Marca Directa (B2B)
            </button>
            <button
              onClick={() => setBusinessProfile("reseller")}
              className={`px-3 py-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${
                isReseller
                  ? "bg-purple-500/20 border border-purple-500/30 text-purple-300 shadow-lg"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Revendedor / Imprenta (B2B2B)
            </button>
          </div>
        </div>

        {/* Sliders + Graph Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Left Column: Sliders */}
          <div className="lg:col-span-4 v3-space-y-5 bg-slate-900/30 p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
            <div className="v3-space-y-4">
              <h3 className="text-xs font-black text-white uppercase tracking-widest border-b border-white/5 pb-2">
                Ajustar Variables de Marca
              </h3>
              
              {/* Chip Model Dropdown */}
              <div className="v3-space-y-1">
                <label className="text-[9px] font-mono text-slate-400 uppercase block">Modelo de Chip NFC:</label>
                <select
                  aria-label="Modelo de Chip NFC"
                  value={selectedChipModel}
                  onChange={(e) => handleChipModelChange(e.target.value as any)}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-hidden focus:border-cyan-500 transition-colors"
                >
                  <option value="tamper">NTAG 424 DNA TagTamper ($1.00 base)</option>
                  <option value="dna">NTAG 424 DNA ($0.80 base)</option>
                  <option value="ntag">NTAG 215 ($0.50 base)</option>
                </select>
              </div>

              {/* Region Selector Dropdown */}
              <div className="v3-space-y-1">
                <label className="text-[9px] font-mono text-slate-400 uppercase block">Región de Exportación:</label>
                <select
                  aria-label="Región de Exportación"
                  value={exportRegion}
                  onChange={(e) => handleRegionChange(e.target.value as any)}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-hidden focus:border-cyan-500 transition-colors"
                >
                  <option value="europe_usa">Europa / EE.UU. (hipótesis 4.2%)</option>
                  <option value="latam">Mendoza / Mercosur (hipótesis 6.5%)</option>
                  <option value="asia">Asia / Pacífico (hipótesis 10%)</option>
                  <option value="grey_market">Mercado Gris Global (estrés 12%)</option>
                </select>
              </div>

              {/* Slider 1: Volume */}
              <div className="v3-space-y-1">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase">Volumen Anual</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      aria-label="Volumen Anual, valor exacto"
                      value={volume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        setSelectedPreset(""); // custom
                      }}
                      className="w-[85px] bg-slate-950/80 border border-white/10 rounded px-1.5 py-0.5 text-right font-mono text-white text-xs outline-hidden focus:border-cyan-500/50"
                    />
                    <span className="text-slate-400 font-mono text-[9px]">uds</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Volumen Anual"
                  min="10000"
                  max="1500000"
                  step="10000"
                  value={volume}
                  onChange={(e) => {
                    setVolume(Number(e.target.value));
                    setSelectedPreset(""); // custom
                  }}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                  <span>10K (Mín 1K/mes)</span>
                  <span>1.5M</span>
                </div>
              </div>

              {/* Slider 2: Fraud Rate (Only visible or editable for direct) */}
              <div className="v3-space-y-1">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase">Tasa de Fraude / Pérdida</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      aria-label="Tasa de Fraude / Pérdida, valor exacto"
                      step="0.1"
                      value={fraudRate}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFraudRate(val);
                        setSelectedPreset(""); // custom
                      }}
                      className="w-[50px] bg-slate-950/80 border border-white/10 rounded px-1.5 py-0.5 text-right font-mono text-rose-400 text-xs outline-hidden focus:border-rose-500/50"
                    />
                    <span className="text-rose-400 font-mono text-[9px]">%</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Tasa de Fraude / Pérdida"
                  min="0.5"
                  max="20.0"
                  step="0.1"
                  value={fraudRate}
                  onChange={(e) => {
                    setFraudRate(Number(e.target.value));
                    setSelectedPreset(""); // custom
                  }}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-rose-400"
                />
                <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                  <span>0.5%</span>
                  <span>20%</span>
                </div>
              </div>

              <div className="v3-space-y-1">
                <div className="flex justify-between items-center text-xs font-bold">
                  <label htmlFor="investor-protection-rate" className="text-slate-400 uppercase">Efectividad asumida</label>
                  <span className="text-emerald-400 font-mono text-[10px]">{protectionRate}%</span>
                </div>
                <input
                  id="investor-protection-rate"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={protectionRate}
                  onChange={(event) => setProtectionRate(Number(event.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
                <p className="text-[8px] text-slate-500 leading-tight">Hipótesis: porcentaje de la pérdida actual que el piloto podría evitar. No es una eficacia medida de nexID.</p>
              </div>

              <div className="v3-space-y-1">
                <div className="flex justify-between items-center text-xs font-bold">
                  <label htmlFor="investor-engagement-rate" className="text-slate-400 uppercase">Adopción post-tap asumida</label>
                  <span className="text-cyan-400 font-mono text-[10px]">{engagementRate}%</span>
                </div>
                <input
                  id="investor-engagement-rate"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={engagementRate}
                  onChange={(event) => setEngagementRate(Number(event.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <p className="text-[8px] text-slate-500 leading-tight">Hipótesis de contactos post-tap. Debe sustituirse por telemetría del piloto.</p>
              </div>

              {/* Slider 3: Price */}
              <div className="v3-space-y-1">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase">Precio de Venta Producto</span>
                  <div className="flex items-center gap-1">
                    <span className="text-cyan-400 font-mono text-[9px]">$</span>
                    <input
                      type="number"
                      aria-label="Precio de Venta Producto, valor exacto"
                      value={retailPrice}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setRetailPrice(val);
                        setSelectedPreset(""); // custom
                      }}
                      className="w-[50px] bg-slate-950/80 border border-white/10 rounded px-1.5 py-0.5 text-right font-mono text-cyan-400 text-xs outline-hidden focus:border-cyan-500/50"
                    />
                    <span className="text-cyan-400 font-mono text-[9px]">USD</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Precio de Venta Producto"
                  min="15"
                  max="300"
                  step="5"
                  value={retailPrice}
                  onChange={(e) => {
                    setRetailPrice(Number(e.target.value));
                    setSelectedPreset(""); // custom
                  }}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                  <span>$15</span>
                  <span>$300</span>
                </div>
              </div>

              {/* Slider 4: Chip Cost */}
              <div className="v3-space-y-1">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase">Costo Base del Chip</span>
                  <div className="flex items-center gap-1">
                    <span className="text-amber-400 font-mono text-[9px]">$</span>
                    <input
                      type="number"
                      aria-label="Costo Base del Chip, valor exacto"
                      step="0.05"
                      value={chipCost}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setChipCost(val);
                      }}
                      className="w-[60px] bg-slate-950/80 border border-white/10 rounded px-1.5 py-0.5 text-right font-mono text-amber-400 text-xs outline-hidden focus:border-amber-500/50"
                    />
                    <span className="text-amber-400 font-mono text-[9px]">USD</span>
                  </div>
                </div>
                <input
                  type="range"
                  aria-label="Costo Base del Chip"
                  min="0.10"
                  max="2.00"
                  step="0.05"
                  value={chipCost}
                  onChange={(e) => setChipCost(Number(e.target.value))}
                  className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
                <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                  <span>$0.10</span>
                  <span>$2.00</span>
                </div>
              </div>

              {/* Slider 5: Resell Price (Reseller only) */}
              {isReseller && (
                <div className="v3-space-y-1">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-slate-400 uppercase">Precio Reventa del Chip</span>
                    <div className="flex items-center gap-1">
                      <span className="text-purple-400 font-mono text-[9px]">$</span>
                      <input
                        type="number"
                        aria-label="Precio Reventa del Chip, valor exacto"
                        step="0.05"
                        value={resellPrice}
                        onChange={(e) => setResellPrice(Number(e.target.value))}
                        className="w-[60px] bg-slate-950/80 border border-white/10 rounded px-1.5 py-0.5 text-right font-mono text-purple-400 text-xs outline-hidden focus:border-purple-500/50"
                      />
                      <span className="text-purple-400 font-mono text-[9px]">USD</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    aria-label="Precio Reventa del Chip"
                    min={chipCost + 0.05}
                    max="3.00"
                    step="0.05"
                    value={resellPrice}
                    onChange={(e) => setResellPrice(Number(e.target.value))}
                    className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-purple-400"
                  />
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono">
                    <span>${(chipCost + 0.05).toFixed(2)}</span>
                    <span>$3.00</span>
                  </div>
                </div>
              )}
            </div>
            
            {/* Cost breakdown */}
            <div className="pt-3 border-t border-white/5 v3-space-y-1.5 text-[9px] text-slate-400 leading-none font-mono">
              <div className="flex justify-between">
                <span>Volumen Mensual Promedio:</span>
                <span className="text-slate-200">{Math.round(monthlyVolume).toLocaleString(INVESTOR_NUMBER_LOCALE)} uds/mes</span>
              </div>
              <div className="flex justify-between">
                <span>Precio SaaS/unidad:</span>
                <span className="text-emerald-400 font-bold">${pricePerBottle.toFixed(3)} USD/mes</span>
              </div>
              <div className="flex justify-between">
                <span>Suscripción SaaS:</span>
                <span className="text-slate-200">${Math.round(nexIdSaaSMonthly).toLocaleString(INVESTOR_NUMBER_LOCALE)} USD/mes (${Math.round(nexIdSaaSYearly).toLocaleString(INVESTOR_NUMBER_LOCALE)}/año)</span>
              </div>
              
              {!isReseller ? (
                <>
                  <div className="flex justify-between">
                    <span>Inversión en Chips:</span>
                    <span className="text-slate-200">${nexIdChipsCost.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</span>
                  </div>
                  <div className="flex justify-between border-t border-white/5 pt-2 text-xs font-bold leading-none">
                    <span>Inversión Anual Total:</span>
                    <span className="text-white">${finalInvestment.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span>Costo Compra Chips:</span>
                    <span className="text-slate-200">${hardwareCostToReseller.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Reventa Chips a Cliente:</span>
                    <span className="text-slate-200">${hardwareRevenueFromClient.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</span>
                  </div>
                  <div className="flex justify-between border-t border-white/5 pt-2 text-xs font-bold leading-none">
                    <span>Inversión Anual (Chips):</span>
                    <span className="text-white">${finalInvestment.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Graphs */}
          <div className="lg:col-span-8 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1">
              
              {/* Card 1: Comparative bar chart */}
              <div className="bg-slate-900/30 border border-white/5 rounded-2xl p-5 flex flex-col justify-between h-[310px]">
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-500 block">
                    {!isReseller ? "Costo vs pérdida evitada modelada" : "Costo vs ingresos modelados"}
                  </span>
                  <h4 className="text-xs font-black text-white uppercase mt-1 leading-tight">Mapeo de Capital</h4>
                </div>
                
                {/* SVG Bar Chart */}
                <div className="h-[160px] flex items-end justify-around relative pt-4">
                  <div className="absolute inset-x-0 bottom-0 h-[120px] border-b border-white/5 pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-[60px] h-0 border-b border-dashed border-white/5 pointer-events-none" />
                  
                  {/* Bar 1: Loss / Cost */}
                  <div className="flex flex-col items-center w-[40px] z-10 group">
                    <div className="text-[9px] font-mono font-bold text-rose-400 mb-1 leading-none group-hover:scale-105 transition-transform">
                      -${(!isReseller ? grossLoss : hardwareCostToReseller) >= 1000000 
                        ? `${((!isReseller ? grossLoss : hardwareCostToReseller)/1000000).toFixed(1)}M` 
                        : `${Math.round((!isReseller ? grossLoss : hardwareCostToReseller)/1000)}k`}
                    </div>
                    <motion.div
                      className="w-full bg-gradient-to-t from-rose-600 to-rose-400 rounded-t-lg shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                      initial={{ height: 0 }}
                      animate={{ height: Math.min(120, ((!isReseller ? grossLoss : hardwareCostToReseller) / Math.max(!isReseller ? grossLoss : hardwareCostToReseller, finalNetGain)) * 120) || 5 }}
                      transition={{ type: "spring", stiffness: 85, damping: 15 }}
                    />
                    <span className="text-[8px] font-black text-slate-500 uppercase mt-2">
                      {!isReseller ? "Pérdida" : "Compra"}
                    </span>
                  </div>
                  
                  {/* Bar 2: Net Savings / Reseller Profit */}
                  <div className="flex flex-col items-center w-[40px] z-10 group">
                    <div className="text-[9px] font-mono font-bold text-emerald-400 mb-1 leading-none group-hover:scale-105 transition-transform">
                      +${finalNetGain >= 1000000 
                        ? `${(finalNetGain/1000000).toFixed(1)}M` 
                        : `${Math.round(finalNetGain/1000)}k`}
                    </div>
                    <motion.div
                      className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-lg shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                      initial={{ height: 0 }}
                      animate={{ height: Math.min(120, (finalNetGain / Math.max(!isReseller ? grossLoss : hardwareCostToReseller, finalNetGain)) * 120) || 5 }}
                      transition={{ type: "spring", stiffness: 85, damping: 15 }}
                    />
                    <span className="text-[8px] font-black text-slate-500 uppercase mt-2">
                      {!isReseller ? "Balance hipotético" : "Ganancia modelada"}
                    </span>
                  </div>
                </div>
                
                <p className="text-[9px] text-slate-400 text-center italic leading-tight">
                  {!isReseller 
                    ? `*Escenario con ${protectionRate}% de efectividad asumida; validar en piloto.`
                    : "*SaaS setup ref + comisión de hardware."}
                </p>
              </div>

              {/* Card 2: Cumulative Area Chart (DTC Client growth) */}
              <div className="bg-slate-900/30 border border-white/5 rounded-2xl p-5 flex flex-col justify-between h-[310px]">
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-500 block">Clientes Conectados DTC</span>
                  <h4 className="text-xs font-black text-white uppercase mt-1 leading-tight">Fidelización Directa</h4>
                </div>
                
                {/* Dynamic SVG Line/Area graph */}
                <div className="h-[140px] w-full relative pt-4 overflow-hidden">
                  <svg className="w-full h-full" viewBox="0 0 100 60" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    
                    {/* Grid Lines */}
                    <line x1="0" y1="15" x2="100" y2="15" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                    <line x1="0" y1="35" x2="100" y2="35" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                    <line x1="0" y1="55" x2="100" y2="55" stroke="rgba(255,255,255,0.03)" strokeWidth="0.5" />
                    
                    {/* Gradient area */}
                    <path
                      d="M0 60 L10 50 L30 42 L60 28 L100 10 L100 60 Z"
                      fill="url(#areaGrad)"
                    />
                    
                    {/* Glowing line */}
                    <motion.path
                      d="M0 60 L10 50 L30 42 L60 28 L100 10"
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="2"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                    />
                    
                    {/* Nodes */}
                    <circle cx="100" cy="10" r="2" fill="#ffffff" />
                    <circle cx="100" cy="10" r="4" fill="none" stroke="#06b6d4" strokeWidth="1" className="animate-ping origin-center" style={{ transformBox: "fill-box", transformOrigin: "center" }} />
                  </svg>
                  
                  {/* Year indicators */}
                  <div className="flex justify-between text-[8px] text-slate-500 font-mono mt-1 px-1">
                    <span>Año 1</span>
                    <span>Año 3</span>
                    <span>Año 5</span>
                  </div>
                </div>
                
                <div className="v3-space-y-1.5">
                  <div className="flex justify-between items-end">
                    <span className="text-[10px] text-slate-400">Nuevos Clientes:</span>
                    <span className="text-xs font-black text-white font-mono">{dtcClients.toLocaleString(INVESTOR_NUMBER_LOCALE)} /año</span>
                  </div>
                  <div className="w-full bg-slate-950 h-1 rounded overflow-hidden">
                    <div className="bg-cyan-400 h-full" style={{ width: `${engagementRate}%` }} />
                  </div>
                  <span className="text-[8px] text-slate-500 block leading-tight">
                    Adopción post-tap asumida del {engagementRate}%; requiere telemetría real.
                  </span>
                </div>
              </div>

              {/* Card 3: ROI Multiplier Card */}
              <div className="bg-slate-900/30 border border-white/5 rounded-2xl p-5 flex flex-col justify-between h-[310px] text-center relative overflow-hidden group hover:border-cyan-500/20 transition duration-300">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full filter blur-[40px] pointer-events-none" />
                
                <div>
                  <span className="text-[9px] font-black uppercase text-slate-500 block">Sensibilidad de Inversión</span>
                  <h4 className="text-xs font-black text-white uppercase mt-1 leading-tight">ROI hipotético</h4>
                </div>
                
                {/* Gold Multiplier Circle */}
                <div className="my-auto py-2">
                  <div className="w-28 h-28 rounded-full border-4 border-amber-400/20 bg-amber-500/5 flex flex-col items-center justify-center mx-auto relative shadow-[0_0_30px_rgba(245,158,11,0.05)] group-hover:scale-105 group-hover:border-amber-400/40 transition duration-300">
                    <div className="absolute inset-0 rounded-full border border-dashed border-amber-400/30 animate-spin" style={{ animationDuration: "35s" }} />
                    
                    <span className="text-[8px] font-bold text-amber-300 uppercase tracking-widest leading-none">Múltiplo</span>
                    <span className="text-3xl font-black text-white font-mono mt-0.5 tracking-tighter">
                      {roiMultiplier.toFixed(1)}x
                    </span>
                    <span className="text-[8px] text-emerald-400 font-bold uppercase mt-0.5">Escenario hipotético</span>
                  </div>
                </div>
                
                <div className="v3-space-y-1.5">
                  <div className="flex justify-between items-center text-[9px] text-slate-400 px-1 font-mono">
                    <span>{!isReseller ? "Inversión:" : "Costo Compra:"}</span>
                    <span className="text-slate-200 font-bold">${finalInvestment.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</span>
                  </div>
                  <div className="flex justify-between items-center text-[9px] text-slate-400 px-1 font-mono">
                    <span>{!isReseller ? "Balance modelado:" : "Ganancia modelada:"}</span>
                    <span className="text-emerald-400 font-bold">${finalNetGain.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Citations Card */}
            <div className="w-full p-4 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 text-slate-300 text-[10px] leading-relaxed flex flex-col md:flex-row gap-3 items-start md:items-center">
              <span className="text-cyan-400 text-xs font-mono font-black shrink-0 border border-cyan-400/30 px-1.5 py-0.5 rounded bg-cyan-400/10">
                SUPUESTO REGIONAL
              </span>
              <div>
                <strong className="text-white block uppercase tracking-wide text-[9px]">{REGION_ASSUMPTIONS[exportRegion].source}</strong>
                <span className="text-slate-400 italic">"{REGION_ASSUMPTIONS[exportRegion].text}"</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================== */}
        {/* Deterministic scenario explanation */}
        {/* ========================================== */}
        <div className="mt-8 pt-8 border-t border-white/5 v3-space-y-6 relative">
          <div className="absolute top-0 left-1/4 w-72 h-72 bg-cyan-500/5 rounded-full filter blur-[80px] pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="v3-space-y-1">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                </span>
                <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                  <Bot className="w-4 h-4 text-cyan-400" /> Explicador de Escenario Financiero
                </h3>
              </div>
              <p className="text-xs lg:text-sm text-slate-300 leading-normal">
                Fórmulas determinísticas sobre las variables visibles. No es IA, predicción ni asesoramiento financiero.
              </p>
            </div>
            
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-1.5 text-xs font-mono text-slate-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              Modelo editable · sin datos observados
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
            {/* Col 1: Metrics summary */}
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 v3-space-y-4">
              <span className="text-xs lg:text-sm font-black uppercase text-slate-400 block tracking-wider">Métricas de Amortización</span>
              
              <div className="v3-space-y-3">
                {/* Metric 1 */}
                <div className="bg-slate-950/50 border border-white/10 rounded-xl p-4 shadow-inner">
                  <span className="text-xs lg:text-sm font-bold text-slate-200 uppercase tracking-wide">Costo de Chips (Consumible)</span>
                  <div className="text-2xl font-black text-white font-mono mt-1">${nexIdChipsCost.toLocaleString(INVESTOR_NUMBER_LOCALE, { maximumFractionDigits: 0 })} USD</div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-normal">
                    *Gasto operativo anual. Chips nuevos no reutilizables por lote.
                  </p>
                </div>

                {/* Metric 2 */}
                <div className="bg-slate-950/50 border border-white/10 rounded-xl p-4 shadow-inner">
                  <span className="text-xs lg:text-sm font-bold text-slate-200 uppercase tracking-wide">Ratio de Cobertura Unitario</span>
                  <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                    {(chipCost > 0 ? ((retailPrice * (fraudRate / 100) * protectionFactor) / chipCost) : 0).toFixed(1)}x
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-normal">
                    Ratio hipotético con {protectionRate}% de efectividad asumida; no es ahorro observado.
                  </p>
                </div>

                {/* Metric 3 */}
                <div className="bg-slate-950/50 border border-white/10 rounded-xl p-4 shadow-inner">
                  <span className="text-xs lg:text-sm font-bold text-slate-200 uppercase tracking-wide">Amortización por Lote</span>
                  <div className="text-2xl font-black text-amber-400 font-mono mt-1">
                    {modeledAvoidedLoss > 0 ? ((nexIdChipsCost / modeledAvoidedLoss) * 365).toFixed(1) : "0"} días
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-normal">
                    Plazo teórico para cubrir hardware; validar costos y atribución en piloto.
                  </p>
                </div>
              </div>
            </div>

            {/* Col 2: deterministic scenario guidance */}
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 v3-space-y-4 h-full min-h-[190px] flex flex-col justify-between">
              <div>
                <span className="text-xs lg:text-sm font-black uppercase text-slate-400 block tracking-wider">Recomendación Estratégica</span>
                <p className="text-sm lg:text-base text-slate-200 leading-relaxed mt-2.5 font-medium">
                  {fraudRate > 8.0 ? (
                    `⚠️ El escenario usa una pérdida alta del ${fraudRate.toFixed(1)}%. Antes de elegir TagTamper, valida esa hipótesis y compara en piloto la señal de apertura, carrier, adhesivo y costo total frente a una alternativa básica.`
                  ) : roiMultiplier > 2.5 ? (
                    `⚡ Los supuestos actuales producen un ratio hipotético de ${roiMultiplier.toFixed(1)}x. Usalo para diseñar un piloto con grupo de control y criterios de éxito; no para prometer viabilidad o retorno antes de medir resultados.`
                  ) : (
                    `📈 El modelo devuelve ${roiMultiplier.toFixed(1)}x y ${dtcClients.toLocaleString(INVESTOR_NUMBER_LOCALE)} contactos potenciales con ${engagementRate}% de adopción asumida. Probá escenarios conservador, base y exigente antes de definir el piloto.`
                  )}
                </p>
              </div>
              <div className="text-xs text-cyan-300 font-mono flex items-center gap-1.5 border-t border-white/10 pt-3">
                <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
                Guía determinística basada solo en las variables visibles.
              </div>
            </div>

            {/* Col 3: Interactive Q&A simulator */}
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 v3-space-y-4 flex flex-col justify-between min-h-[310px]">
              <div>
                <span className="text-xs lg:text-sm font-black uppercase text-slate-400 block tracking-wider mb-2.5">Preguntas sobre el modelo</span>
                
                {/* Custom Open-ended query input field */}
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Escribe tu pregunta personalizada..."
                    value={customQuery}
                    onChange={(e) => setCustomQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && customQuery.trim()) {
                        handleCustomQuerySubmit();
                      }
                    }}
                    className="flex-1 bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 text-xs lg:text-sm text-white placeholder-slate-500 outline-hidden focus:border-cyan-500/40 transition-colors"
                  />
                  <button
                    onClick={handleCustomQuerySubmit}
                    disabled={!customQuery.trim() || aiThinking}
                    className="bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 rounded-xl px-3 py-2 text-xs lg:text-sm font-bold hover:bg-cyan-500/35 disabled:opacity-40 transition-all shrink-0"
                  >
                    Consultar
                  </button>
                </div>

                <span className="text-[10px] lg:text-xs font-bold uppercase text-slate-400 block mb-1.5 tracking-wide">Sugerencias predefinidas:</span>
                <div className="v3-space-y-2">
                  {[
                    { id: "non-reusable", q: "¿Por qué cada lote requiere chips nuevos?" },
                    { id: "tagtamper-cost", q: "¿Es rentable TagTamper ($1.00) vs Estándar ($0.50)?" },
                    { id: "payback-period", q: "¿Cómo se calcula la recuperación de inversión?" },
                    { id: "region-influence", q: "¿Por qué influye la tasa de fraude regional?" }
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleQuestionSelect(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs lg:text-sm font-bold transition-all border ${
                        activeQuestion === item.id 
                          ? "bg-cyan-500/10 border-cyan-500/35 text-cyan-300"
                          : "bg-slate-950/40 border-white/5 text-slate-300 hover:border-white/10 hover:text-slate-200"
                      }`}
                    >
                      {item.q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat answer display area */}
              <div className="mt-3 p-4 rounded-xl bg-slate-950/80 border border-white/10 min-h-[120px] flex flex-col justify-center">
                {activeQuestion === "" ? (
                  <p className="text-xs lg:text-sm text-slate-400 italic text-center leading-normal">
                    Selecciona una pregunta para ver cómo se interpretan las fórmulas y supuestos.
                  </p>
                ) : aiThinking ? (
                  <div className="flex flex-col items-center justify-center v3-space-y-2 py-4">
                    <div className="flex v3-space-x-1.5">
                      <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className="text-[10px] lg:text-xs font-mono text-cyan-400/80 tracking-widest uppercase">Calculando escenario...</span>
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25 }}
                    className="v3-space-y-2"
                  >
                    <div className="text-[10px] lg:text-xs font-mono text-cyan-400 uppercase tracking-widest font-black leading-none">
                      Explicación del modelo:
                    </div>
                    <p className="text-xs lg:text-sm text-slate-200 leading-relaxed font-normal">
                      {getAiAnswer(activeQuestion)}
                    </p>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

type PhoneChatMessage = {
  sender: "user" | "bot";
  text: string;
  provenance?: InvestorAiProvenance;
};

type CrmQuery = {
  id: string;
  query: string;
  answer: string;
  timestamp: string;
  tag: string;
  status: "respondido" | "procesando";
  provenance?: InvestorAiProvenance;
};

const DEFAULT_CRM_QUERIES: Record<string, CrmQuery[]> = {
  bodegas: [
    {
      id: "q-b1",
      query: "Tengo una cena con carne asada y quiero quedar bien. ¿Este blend de Mendoza va bien o me recomiendan el Cabernet Sauvignon de su bodega?",
      answer: "Respuesta demo · sin ficha enológica ni convenio verificados. Cargá la ficha aprobada del producto y la política comercial vigente para mostrar maridaje, alternativas o beneficios.",
      timestamp: "19:42:10",
      tag: "Venta Directa",
      status: "respondido"
    },
    {
      id: "q-b2",
      query: "¿Tienen convenios o alianzas con otras bodegas como Catena Zapata o Rutini para visitas guiadas en Luján de Cuyo?",
      answer: "Sin un convenio cargado por contrato, nexID no afirma alianzas con terceros. La marca puede ofrecer beneficios propios o habilitar una red autorizada donde cada bodega aprueba descuento, cupo y vigencia antes de publicarlo.",
      timestamp: "19:15:30",
      tag: "Alianza B2B",
      status: "respondido"
    },
    {
      id: "q-b3",
      query: "¿Se puede guardar esta botella en cava por más de 8 años o ya está lista para consumo?",
      answer: "Respuesta demo · sin ficha enológica verificada. La guarda, temperatura y momento de consumo deben provenir de una ficha aprobada por la bodega; cargá esa fuente antes de recomendarlos.",
      timestamp: "18:02:45",
      tag: "Enología",
      status: "respondido"
    }
  ],
  botellas: [
    {
      id: "q-r1",
      query: "Donde puedo devolver este envase y recuperar el depósito?",
      answer: "El portal muestra puntos de retorno solo si la marca los cargo como operadores autorizados. nexID valida identidad del envase, estado del ciclo y política de incentivo antes de liberar el beneficio.",
      timestamp: "19:41:18",
      tag: "Retorno",
      status: "respondido"
    },
    {
      id: "q-r2",
      query: "Este envase sirve para refill o ya cumplio su ciclo?",
      answer: "La ficha del envase puede mostrar si el lote esta apto para refill, pendiente de sanitización o retirado del circuito. La decisión final depende de la política operativa cargada por la marca.",
      timestamp: "18:58:03",
      tag: "Refill",
      status: "respondido"
    },
    {
      id: "q-r3",
      query: "¿Qué evidencia queda para reportes ESG o auditoría circular?",
      answer: "nexID puede registrar retornos, puntos de recarga, lote, operador y evidencia de ciclo. Los hitos relevantes pueden enviarse a una capa de prueba opcional y la operación diaria queda en nexID.",
      timestamp: "18:12:44",
      tag: "ESG",
      status: "respondido"
    }
  ],
  cosmetica: [
    {
      id: "q-c1",
      query: "¿Qué otros productos parecidos recomiendan si tengo piel extremadamente seca y sensible?",
      answer: "Respuesta demo · sin catálogo, ficha dermatológica ni beneficio verificados. Cargá una fuente aprobada por la marca antes de recomendar productos o habilitar cupones; para piel sensible corresponde consulta profesional.",
      timestamp: "19:50:22",
      tag: "Venta Cruzada",
      status: "respondido"
    },
    {
      id: "q-c2",
      query: "¿Tienen convenios de distribución o alianzas exclusivas con cadenas como Sephora o Juleriaque en Latam?",
      answer: "Sin contrato cargado, nexID no presenta a ninguna cadena como distribuidor oficial. La marca puede cargar retailers autorizados y beneficios por sucursal; el CRM valida stock, puntos y permisos antes de mostrarlos al consumidor.",
      timestamp: "18:22:12",
      tag: "Distribución",
      status: "respondido"
    },
    {
      id: "q-c3",
      query: "¿Los componentes y esencias que usan para el fijador cumplen con normativas veganas y libres de crueldad?",
      answer: "La ficha puede mostrar certificaciones cruelty-free, veganas, REACH u otras solo si la marca cargó documentos aprobados. nexID no inventa certificaciones ni claims dermatológicos.",
      timestamp: "17:40:05",
      tag: "Sostenibilidad",
      status: "respondido"
    }
  ],
  agro: [
    {
      id: "q-a1",
      query: "Si llueve en unas dos horas, ¿el BioGuard Max 500 resiste el lavado o pierdo la aplicación en el cultivo?",
      answer: "Las condiciones de lluvia, lavado y eficacia deben salir de la etiqueta o ficha técnica aprobada. nexID puede mostrar esa información y registrar consultas por lote, zona y operador.",
      timestamp: "19:33:04",
      tag: "Soporte Técnico",
      status: "respondido"
    },
    {
      id: "q-a2",
      query: "¿Tienen convenios con cooperativas locales en Pergamino o Santa Fe para compras a granel de este lote?",
      answer: "Las compras a granel y convenios cooperativos se publican solo si la marca los carga como canales autorizados. nexID valida lote, zona, stock y condiciones antes de mostrar la oferta al productor.",
      timestamp: "19:10:15",
      tag: "B2B Lead",
      status: "respondido"
    },
    {
      id: "q-a3",
      query: "¿Qué dosis por hectárea recomiendan para un ataque severo de roya en soja?",
      answer: "La dosis por hectárea se informa desde la ficha técnica aprobada por el fabricante o distribuidor autorizado. nexID no reemplaza criterio agronómico ni etiqueta regulatoria.",
      timestamp: "18:14:50",
      tag: "Uso de Producto",
      status: "respondido"
    }
  ],
  pharma: [
    {
      id: "q-p1",
      query: "Tengo un resfrío fuerte con fiebre. ¿Este medicamento OncoCure es compatible con analgésicos comunes como el paracetamol?",
      answer: "Respuesta demo · sin prospecto ni composición verificados. No uses esta pantalla para decisiones médicas ni combinaciones de fármacos: consultá el prospecto oficial y a un profesional de salud.",
      timestamp: "19:48:19",
      tag: "Médico",
      status: "respondido"
    },
    {
      id: "q-p2",
      query: "¿Tienen alianza o convenio con laboratorios internacionales para asegurar la entrega si hay falta de stock local?",
      answer: "La red de suministro se muestra solo si la marca cargó laboratorios, distribuidores y stock autorizado. nexID puede reservar prioridad operativa cuando la política de la marca y la validación del lote lo permitan.",
      timestamp: "19:05:32",
      tag: "Cadena de Suministro",
      status: "respondido"
    },
    {
      id: "q-p3",
      query: "¿Este lote ON-88392-A cuenta con cobertura y convenios directos de prepagas como OSDE o Swiss Medical?",
      answer: "La cobertura se muestra solo si la marca o pagador cargó convenios vigentes, reglas aprobadas y documentación del lote. nexID puede validar estado y trazabilidad antes de mostrar beneficios.",
      timestamp: "17:55:40",
      tag: "Descuento VIP",
      status: "respondido"
    }
  ],
  eventos: [
    {
      id: "q-e1",
      query: "¿Este VIP Pass me da acceso a la zona de networking con los speakers principales durante el afterparty de cierre?",
      answer: "Respuesta demo · sin ticket, agenda ni política de acceso verificados. Cargá la fuente aprobada por el organizador antes de confirmar sectores, invitados o servicios.",
      timestamp: "19:51:02",
      tag: "Acceso VIP",
      status: "respondido"
    },
    {
      id: "q-e2",
      query: "¿Tienen convenios de alojamiento o tarifas corporativas con hoteles cercanos para asistentes que viajamos desde el interior?",
      answer: "Respuesta demo · no hay hoteles, tarifas ni convenios verificados. Cargá el contrato o la fuente aprobada por el organizador antes de publicar alojamiento o descuentos.",
      timestamp: "19:20:40",
      tag: "Logística",
      status: "respondido"
    },
    {
      id: "q-e3",
      query: "¿El catering premium Founders de la tarde incluye opciones libres de gluten (apto celíacos) y opciones veganas?",
      answer: "Respuesta demo · sin menú ni certificaciones verificados. Cargá la ficha de catering aprobada por el organizador y confirmá alérgenos directamente con el proveedor.",
      timestamp: "18:44:15",
      tag: "Servicios",
      status: "respondido"
    }
  ]
};

const detectTag = (query: string, industry: string): string => {
  const q = query.toLowerCase();
  if (industry === "bodegas") {
    if (q.includes("cena") || q.includes("comida") || q.includes("marida") || q.includes("comer") || q.includes("llevar") || q.includes("quedar bien") || q.includes("precio") || q.includes("comprar")) return "Venta Directa";
    if (q.includes("convenio") || q.includes("alianza") || q.includes("catena") || q.includes("rutini") || q.includes("socios")) return "Alianza B2B";
    return "Enología";
  } else if (industry === "botellas") {
    if (q.includes("devolver") || q.includes("retorno") || q.includes("deposito") || q.includes("punto")) return "Retorno";
    if (q.includes("refill") || q.includes("recarga") || q.includes("ciclo") || q.includes("sanitizacion")) return "Refill";
    return "ESG";
  } else if (industry === "cosmetica") {
    if (q.includes("parecido") || q.includes("crema") || q.includes("otro") || q.includes("rutina") || q.includes("combinar")) return "Venta Cruzada";
    if (q.includes("convenio") || q.includes("distrib") || q.includes("sephora") || q.includes("juleriaque") || q.includes("tienda")) return "Distribución";
    return "Sostenibilidad";
  } else if (industry === "agro") {
    if (q.includes("lluvia") || q.includes("viento") || q.includes("clima") || q.includes("lavado")) return "Soporte Técnico";
    if (q.includes("convenio") || q.includes("cooperativa") || q.includes("pergamino") || q.includes("compras") || q.includes("granel")) return "B2B Lead";
    return "Uso de Producto";
  } else if (industry === "pharma") {
    if (q.includes("resfrio") || q.includes("gripe") || q.includes("tos") || q.includes("tomar") || q.includes("dosis") || q.includes("medico") || q.includes("paracetamol")) return "Médico";
    if (q.includes("laboratorio") || q.includes("falta") || q.includes("stock") || q.includes("entrega")) return "Cadena de Suministro";
    return "Descuento VIP";
  } else {
    if (q.includes("orador") || q.includes("vip") || q.includes("networking") || q.includes("charla") || q.includes("entrar")) return "Acceso VIP";
    if (q.includes("hotel") || q.includes("alojamiento") || q.includes("viaje") || q.includes("donde")) return "Logística";
    return "Servicios";
  }
};

export function InvestorSnapshotClient() {
  const [activeTab, setActiveTab] = useState<"slides" | "playbook" | "downloads">("slides");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [openFaq, setOpenFaq] = useState<string | null>("bodegas-0");
  const [faqCatFilter, setFaqCatFilter] = useState("bodegas");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Mouse tilt states for 3D card parallax
  const [tiltX, setTiltX] = useState(0);
  const [tiltY, setTiltY] = useState(0);
  const tiltRef = useRef<HTMLDivElement>(null);

  // Lifted Multimercado Industry Selector states
  const [selectedIndustry, setSelectedIndustry] = useState<string>("bodegas");
  const [selectedChipModel, setSelectedChipModel] = useState<"tamper" | "dna" | "ntag">("tamper");
  const [volume, setVolume] = useState<number>(150000);
  const [fraudRate, setFraudRate] = useState<number>(4.0);
  const [retailPrice, setRetailPrice] = useState<number>(45);
  const [chipCost, setChipCost] = useState<number>(1.00);
  const [resellPrice, setResellPrice] = useState<number>(1.50);
  const [businessProfile, setBusinessProfile] = useState<"direct" | "reseller">("direct");
  const [exportRegion, setExportRegion] = useState<"latam" | "europe_usa" | "asia" | "grey_market">("latam");

  // Phone Simulator states
  const [simStep, setSimStep] = useState<"idle" | "tapping" | "loading" | "active">("idle");
  const [phoneTab, setPhoneTab] = useState<"validate" | "mint" | "rewards" | "market" | "chat">("validate");
  const [isMinted, setIsMinted] = useState(false);
  const [minting, setMinting] = useState(false);
  const [claimedRewards, setClaimedRewards] = useState<Record<string, boolean>>({});

  // Custom AI label states (Demo Preventa Customizer)
  const [customLabelUrl, setCustomLabelUrl] = useState<string | null>(null);
  const [labelPrompt, setLabelPrompt] = useState("");
  const [generatingLabel, setGeneratingLabel] = useState(false);
  const [labelGenError, setLabelGenError] = useState<string | null>(null);
  const [showAiCustomizer, setShowAiCustomizer] = useState(false);

  // Phone Assistant Chat states
  const [phoneChatMessages, setPhoneChatMessages] = useState<PhoneChatMessage[]>([
    { sender: "bot", text: "¡Hola! Soy tu Sommelier AI de Cava. ¿En qué varietal o cata te puedo asesorar hoy?" }
  ]);
  const [phoneChatInput, setPhoneChatInput] = useState("");
  const [phoneChatTyping, setPhoneChatTyping] = useState(false);

  // CRM B2B Real-time Queries states
  const [studioTab, setStudioTab] = useState<"designer" | "crm">("designer");
  const [crmQueries, setCrmQueries] = useState<CrmQuery[]>([]);
  const [unreadCrmCount, setUnreadCrmCount] = useState(0);

  // Mobile responsiveness and PWA state
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Hugging Face config states
  const [showHfySettings, setShowHfySettings] = useState(false);
  const [hfTokenInput, setHfTokenInput] = useState("");
  const [lastAiProvenance, setLastAiProvenance] = useState<InvestorAiProvenance>({ mode: "idle" });
  const [labelProvenance, setLabelProvenance] = useState<InvestorAiProvenance>({ mode: "idle" });
  const aiStatus = describeInvestorAiProvenance(lastAiProvenance, Boolean(hfTokenInput.trim()));

  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedToken = localStorage.getItem("hf_api_token");
      if (storedToken) {
        setHfTokenInput(storedToken);
      }
    }
  }, []);

  const getIndustryDefaultChat = (ind: string) => {
    if (ind === "botellas") {
      return [{ sender: "bot" as const, text: "Hola. Soy tu asistente de circularidad nexID. Puedo ayudarte con retorno, refill, puntos autorizados y evidencia ESG del envase." }];
    } else if (ind === "cosmetica") {
      return [{ sender: "bot" as const, text: "¡Hola! Soy tu Asistente de Estilo Aura. ¿En qué fragancia te puedo asesorar hoy?" }];
    } else if (ind === "agro") {
      return [{ sender: "bot" as const, text: "¡Hola! Soy tu Inspector de Lotes nexID. ¿Qué consulta de trazabilidad tenés sobre el lote?" }];
    } else if (ind === "pharma") {
      return [{ sender: "bot" as const, text: "¡Hola! Soy tu Asistente Validante Médico. ¿Qué lote o medicamento deseas verificar hoy?" }];
    } else if (ind === "eventos") {
      return [{ sender: "bot" as const, text: "¡Hola! Soy tu Coordinador de Accesos. ¿Qué duda tenés sobre tu VIP Pass?" }];
    } else {
      return [{ sender: "bot" as const, text: "¡Hola! Soy tu Sommelier AI de Cava. ¿En qué varietal o cata te puedo asesorar hoy?" }];
    }
  };

  // Synchronize preset inputs
  const applyIndustryPreset = (industryName: string) => {
    const preset = INDUSTRY_PRESETS.find(p => p.name === industryName);
    if (preset) {
      setSelectedIndustry(industryName);
      setVolume(preset.volume);
      setFraudRate(preset.fraudRate);
      setRetailPrice(preset.price);
      setSelectedChipModel(preset.defaultChip);
      setChipCost(preset.defaultChipCost);
      setResellPrice(preset.defaultChipCost * 1.5);
      
      if (industryName === "eventos" || industryName === "botellas") {
        setExportRegion("latam");
      } else if (industryName === "bodegas" || industryName === "cosmetica") {
        setExportRegion("europe_usa");
      } else if (industryName === "agro") {
        setExportRegion("latam");
      } else {
        setExportRegion("europe_usa");
      }
    }
  };

  useEffect(() => {
    setPhoneChatMessages(getIndustryDefaultChat(selectedIndustry));
    setCustomLabelUrl(null);
    setLabelPrompt("");
    setLabelGenError(null);
    setCrmQueries(DEFAULT_CRM_QUERIES[selectedIndustry] || []);
    setUnreadCrmCount(0);
  }, [selectedIndustry]);

  const renderAiStudio = () => {
    const labelStatus = describeInvestorAiProvenance(labelProvenance, Boolean(hfTokenInput.trim()));

    return (
      <div className="flex flex-col h-full justify-between">
        <div className="v3-space-y-3 flex flex-col flex-1 overflow-hidden">
          <div className="flex items-center gap-1.5 border-b border-white/5 pb-2">
            <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
            <div>
              <span className="text-[10px] font-black text-white uppercase tracking-wider block leading-none">nexID AI Studio</span>
              <span className="text-[7px] text-slate-500 uppercase tracking-widest block mt-0.5">Control Panel</span>
            </div>
          </div>

          {/* CRM vs. Diseñador Tabs */}
          <div className="flex gap-1 bg-slate-900 p-0.5 rounded-lg border border-white/5">
            <button
              type="button"
              onClick={() => {
                setStudioTab("designer");
                setUnreadCrmCount(0);
              }}
              className={`flex-1 py-1 rounded-md text-[7.5px] font-black uppercase tracking-wider transition ${
                studioTab === "designer" 
                  ? "bg-slate-950 text-amber-400 border border-white/5" 
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              🎨 Arte AI
            </button>
            <button
              type="button"
              onClick={() => {
                setStudioTab("crm");
                setUnreadCrmCount(0);
              }}
              className={`flex-1 py-1 rounded-md text-[7.5px] font-black uppercase tracking-wider transition relative ${
                studioTab === "crm" 
                  ? "bg-slate-950 text-cyan-400 border border-white/5" 
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              📊 CRM Consultas
              {unreadCrmCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                </span>
              )}
            </button>
          </div>

          {studioTab === "designer" ? (
            <div className="v3-space-y-3 flex-1 flex flex-col justify-between overflow-y-auto pr-1">
              <div className="v3-space-y-3">
                <div className="v3-space-y-1">
                  <label className="text-[8px] font-mono text-slate-400 uppercase block">Diseño de Etiqueta / Arte:</label>
                  <textarea
                    value={labelPrompt}
                    onChange={(e) => setLabelPrompt(e.target.value)}
                    placeholder={
                      selectedIndustry === "bodegas"
                        ? "Ej: Un fénix dorado volando sobre viñas de Mendoza, estilo art decó..."
                        : selectedIndustry === "botellas"
                        ? "Ej: Envase refill minimalista con textura aqua, icono GS1/QR y fondo limpio..."
                        : selectedIndustry === "cosmetica"
                        ? "Ej: Flores silvestres y rocío matutino sobre vidrio dorado, abstracto..."
                        : selectedIndustry === "agro"
                        ? "Ej: Hojas de maíz digitalizadas de neón verde sobre fondo oscuro..."
                        : selectedIndustry === "pharma"
                        ? "Ej: Moléculas flotantes en tonos azules y plateados, estilo laboratorio..."
                        : "Ej: Un pase VIP holográfico con estrellas doradas y patrón geométrico..."
                    }
                    rows={3}
                    className="w-full bg-slate-900 border border-white/5 rounded-lg p-2 text-[9px] text-white outline-hidden focus:border-cyan-500 transition-colors resize-none leading-normal font-sans"
                  />
                </div>

                {/* Styles list */}
                <div className="v3-space-y-1">
                  <span className="text-[7.5px] font-mono text-slate-500 uppercase block">Estilos Sugeridos:</span>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { name: "⚡ Cyberpunk", prompt: "A futuristic glowing neon cyber design with holographic elements, 8k" },
                      { name: "👑 Art Decó", prompt: "A minimalist luxury design with golden geometric lines, art deco style" },
                      { name: "🍂 Clásico", prompt: "A vintage traditional premium style, elegant texture, high resolution" },
                      { name: "✨ Abstracto", prompt: "Luxury abstract organic shapes with gold foil, premium modern aesthetic" }
                    ].map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLabelPrompt(item.prompt)}
                        className="text-[7.5px] bg-slate-900 hover:bg-slate-800 border border-white/5 rounded py-1 text-slate-400 text-center transition truncate"
                        title={item.prompt}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>

                {labelGenError && (
                  <p className="text-[7px] text-amber-400 font-semibold italic bg-amber-500/5 p-1.5 rounded border border-amber-500/10 leading-normal">
                    {labelGenError}. Se usó un patrón determinístico de contingencia.
                  </p>
                )}

                <div className={`rounded border p-1.5 text-[7px] leading-normal ${labelStatus.tone === "live" ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-300" : labelStatus.tone === "checking" ? "border-cyan-500/20 bg-cyan-500/5 text-cyan-300" : "border-amber-500/20 bg-amber-500/5 text-amber-300"}`}>
                  <span className="block font-black uppercase tracking-wide">{labelStatus.badge}</span>
                  <span className="text-slate-400">{labelStatus.detail}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleGenerateLabel(labelPrompt)}
                disabled={generatingLabel || !labelPrompt.trim()}
                className="w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 disabled:opacity-40 disabled:pointer-events-none text-slate-950 font-black text-[9.5px] uppercase py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.15)] border border-amber-400/20 mt-2 shrink-0 animate-fade-in"
              >
                {generatingLabel ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>Diseñando Arte...</span>
                  </>
                ) : (
                  <>
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Generar diseño</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="flex flex-col justify-between flex-1 overflow-hidden mt-1">
              <div className="v3-space-y-2 flex-1 overflow-y-auto pr-1 max-h-[310px] scrollbar-thin scrollbar-thumb-slate-800">
                <div className="flex justify-between items-center text-[7.5px] font-mono text-slate-500 uppercase tracking-wider border-b border-white/5 pb-1">
                  <span>Feed de Consultas</span>
                  <span className="text-cyan-400 font-bold animate-pulse flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                    Sesión demo
                  </span>
                </div>

                {crmQueries.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-[8px] italic leading-normal">
                    Ninguna consulta registrada.<br />
                    Usa el chat del celular simulado para enviar una pregunta.
                  </div>
                ) : (
                  crmQueries.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-900/70 border border-white/5 rounded-lg p-2 v3-space-y-1 text-[8.5px] hover:border-slate-800 transition"
                    >
                      <div className="flex justify-between items-center">
                        <span className={`px-1 rounded-[3px] text-[6.5px] font-mono font-bold leading-none py-0.5 border ${
                          item.tag === "Venta Directa" || item.tag === "Venta Cruzada"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : item.tag === "Alianza B2B" || item.tag === "Distribución" || item.tag === "B2B Lead"
                            ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
                            : item.tag === "Médico" || item.tag === "Soporte Técnico" || item.tag === "Acceso VIP"
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                        }`}>
                          {item.tag}
                        </span>
                        <span className="text-[7px] text-slate-500 font-mono">{item.timestamp}</span>
                      </div>
                      <div className="v3-space-y-1">
                        <p className="text-slate-300 font-semibold leading-snug">
                          💬 {item.query}
                        </p>
                        <div className="pl-1.5 border-l border-cyan-500/20 text-slate-400 text-[8px] leading-snug v3-space-y-0.5">
                          <span className="text-cyan-400 font-bold block text-[7px] uppercase tracking-wider">
                            {shortInvestorAiProvenanceLabel(item.provenance)}
                          </span>
                          {item.status === "procesando" ? (
                            <span className="text-cyan-400/70 italic animate-pulse block">Verificando proveedor y modelo...</span>
                          ) : (
                            <span className="block">{item.answer}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-lg p-2 text-[7.5px] text-slate-400 leading-normal mt-2 shrink-0">
                💡 <strong>CRM B2B Telemetry:</strong> Almacena al instante lo que tus clientes preguntan al escanear, cruzando recompra, canales autorizados y beneficios aprobados por contrato.
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const handleGenerateLabel = async (promptText: string) => {
    if (!promptText.trim()) return;
    setGeneratingLabel(true);
    setLabelGenError(null);
    const checkingProvenance: InvestorAiProvenance = { mode: "checking" };
    setLabelProvenance(checkingProvenance);
    setLastAiProvenance(checkingProvenance);
    triggerNfcBeep();

    try {
      const response = await fetch("/api/generate-label", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptText,
          customToken: hfTokenInput,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate label");
      }

      const data = await response.json();
      if (!data.imageUrl) {
        throw new Error("No image URL returned from API");
      }
      const responseProvenance = classifyInvestorAiResponse(data);
      setLabelProvenance(responseProvenance);
      setLastAiProvenance(responseProvenance);
      if (responseProvenance.mode !== "live") {
        setLabelGenError("El proveedor live no quedó confirmado");
      }
      setCustomLabelUrl(data.imageUrl);
      triggerSuccessChime();
    } catch (err: any) {
      console.warn("Hugging Face Image Generation failed, falling back to local canvas pattern:", err);
      setLabelGenError(err.message || "Error al conectar con Hugging Face");
      const localProvenance: InvestorAiProvenance = {
        mode: "local-fallback",
        reason: err instanceof Error ? err.message : "label_generation_error",
      };
      setLabelProvenance(localProvenance);
      setLastAiProvenance(localProvenance);
      
      // Local premium Malbec gradient pattern fallback
      setTimeout(() => {
        const localCanvas = document.createElement("canvas");
        localCanvas.width = 512;
        localCanvas.height = 512;
        const localCtx = localCanvas.getContext("2d");
        if (localCtx) {
          const grad = localCtx.createLinearGradient(0, 0, 512, 512);
          grad.addColorStop(0, "#4a121a"); // Deep Malbec Red
          grad.addColorStop(0.5, "#180408"); // Grape Black
          grad.addColorStop(1, "#6b21a8"); // Web3 Purple
          localCtx.fillStyle = grad;
          localCtx.fillRect(0, 0, 512, 512);
          
          localCtx.strokeStyle = "rgba(226, 184, 87, 0.2)";
          localCtx.lineWidth = 1;
          for (let i = 0; i < 9; i++) {
            localCtx.beginPath();
            localCtx.arc(256, 256, 40 + i * 20, 0, Math.PI * 2);
            localCtx.stroke();
          }
          
          setCustomLabelUrl(localCanvas.toDataURL("image/jpeg"));
          triggerSuccessChime();
        }
      }, 1200);
    } finally {
      setGeneratingLabel(false);
    }
  };

  const handleSaveToken = (val: string) => {
    setHfTokenInput(val);
    setLastAiProvenance({ mode: "idle" });
    setLabelProvenance({ mode: "idle" });
    if (typeof window !== "undefined") {
      localStorage.setItem("hf_api_token", val);
    }
  };

  // Interactive bidding and marketplace states
  const [bidsCount, setBidsCount] = useState(3);
  const [myBidAmount, setMyBidAmount] = useState<number | null>(null);
  const [currentBasePrice, setCurrentBasePrice] = useState(0.18);

  // Web Audio Synth for NFC Tap Beep & Success chime
  const playSound = (freq: number, type: "sine" | "triangle" | "sawtooth", duration: number) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      // Audio context blocked
    }
  };

  const triggerNfcBeep = () => {
    playSound(880, "sine", 0.15); // high B5 note
  };

  const triggerSuccessChime = () => {
    playSound(523.25, "triangle", 0.1); // C5
    setTimeout(() => {
      playSound(659.25, "triangle", 0.1); // E5
    }, 100);
    setTimeout(() => {
      playSound(783.99, "triangle", 0.2); // G5
    }, 200);
  };

  const startTapSimulation = () => {
    if (simStep !== "idle") return;
    setSimStep("tapping");
    
    // Tap event contact beep
    setTimeout(() => {
      triggerNfcBeep();
      setSimStep("loading");
    }, 700);

    // Active state and success chime
    setTimeout(() => {
      setSimStep("active");
      triggerSuccessChime();
    }, 2000);
  };

  const resetSimulation = () => {
    setSimStep("idle");
    setPhoneTab("validate");
    setIsMinted(false);
    setMinting(false);
    setClaimedRewards({});
    setBidsCount(3);
    setMyBidAmount(null);
    setCurrentBasePrice(0.18);
    setPhoneChatInput("");
    setPhoneChatTyping(false);
    setCustomLabelUrl(null);
    setLabelPrompt("");
    setLabelGenError(null);
    setSelectedIndustry("bodegas");
    setSelectedChipModel("tamper");
    setVolume(150000);
    setFraudRate(4.0);
    setRetailPrice(45);
    setChipCost(1.00);
    setResellPrice(1.50);
    setBusinessProfile("direct");
    setExportRegion("latam");
    setShowAiCustomizer(false);
    setPhoneChatMessages(getIndustryDefaultChat("bodegas"));
  };

  const handlePlaceBid = () => {
    const nextBid = Number((currentBasePrice + 0.01).toFixed(3));
    setCurrentBasePrice(nextBid);
    setBidsCount(prev => prev + 1);
    setMyBidAmount(nextBid);
    triggerSuccessChime();
  };

  const handleSendPhoneMessage = async (msgText: string) => {
    if (!msgText.trim()) return;
    
    const userMsg = { sender: "user" as const, text: msgText };
    setPhoneChatMessages(prev => [...prev, userMsg]);
    setPhoneChatInput("");
    setPhoneChatTyping(true);
    const checkingProvenance: InvestorAiProvenance = { mode: "checking" };
    setLastAiProvenance(checkingProvenance);
    triggerNfcBeep();

    // Create a new CRM query entry in real-time
    const newQueryId = `q-user-${Math.random().toString(36).substr(2, 9)}`;
    const timeStr = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const tag = detectTag(msgText, selectedIndustry);
    
    const newCrmEntry = {
      id: newQueryId,
      query: msgText,
      answer: "Verificando proveedor y modelo...",
      timestamp: timeStr,
      tag: tag,
      status: "procesando" as const,
      provenance: checkingProvenance,
    };
    
    setCrmQueries(prev => [newCrmEntry, ...prev]);
    if (studioTab !== "crm") {
      setUnreadCrmCount(prev => prev + 1);
    }
    
    try {
      const response = await fetch("/api/cognitive-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: msgText,
          tone: "sommelier-chat",
          industry: selectedIndustry,
          customToken: hfTokenInput
        })
      });
      
      if (!response.ok) throw new Error("API call failed");
      const data = await response.json();
      if (typeof data.optimizedText !== "string" || !data.optimizedText.trim()) {
        throw new Error("API response did not include text");
      }
      const responseProvenance = classifyInvestorAiResponse(data);
      setLastAiProvenance(responseProvenance);

      setPhoneChatMessages(prev => [...prev, { sender: "bot", text: data.optimizedText, provenance: responseProvenance }]);
      setCrmQueries(prev => prev.map(q => q.id === newQueryId ? { ...q, answer: data.optimizedText, status: "respondido", provenance: responseProvenance } : q));
      triggerSuccessChime();
    } catch (err) {
      console.warn("Hugging Face API failed or token not set, using local parser:", err);
      const localProvenance: InvestorAiProvenance = {
        mode: "local-fallback",
        reason: err instanceof Error ? err.message : "chat_provider_error",
      };
      setLastAiProvenance(localProvenance);
      
      // Local Industry Chat Fallback
      setTimeout(() => {
        const q = msgText.toLowerCase();
        let reply = "";
        
        if (selectedIndustry === "botellas") {
          reply = "Respuesta demo · no hay manifiesto, estado de ciclo ni operador verificados. Cargá la ficha y la política aprobadas para consultar retorno, refill, puntos o evidencia ESG.";
          if (q.includes("devolver") || q.includes("retorno") || q.includes("deposito") || q.includes("punto")) {
            reply = "Este demo no confirma un retorno ni un punto autorizado. Cargá manifiesto, evento del operador y política vigente antes de liberar depósito, cupón o crédito.";
          } else if (q.includes("refill") || q.includes("recarga") || q.includes("ciclo") || q.includes("sanitizacion")) {
            reply = "No hay estado de refill verificado en este demo. Cargá la ficha, la sanitización registrada y la decisión del operador autorizado para mostrarlo.";
          } else if (q.includes("esg") || q.includes("auditoria") || q.includes("evidencia") || q.includes("impacto")) {
            reply = "Este demo no contiene hitos reales. Con eventos de retorno, refill, operador y lote cargados, nexID puede generar evidencia; cargá la fuente operativa antes de reportarla.";
          }
        } else if (selectedIndustry === "cosmetica") {
          reply = "Respuesta demo · no hay ficha, composición, origen ni retailers verificados. Cargá fuentes aprobadas por la marca antes de responder sobre notas, cuidado o distribución.";
          if (q.includes("nota") || q.includes("aroma") || q.includes("olfativa") || q.includes("olor")) {
            reply = "Dato demo no verificado. Cargá la ficha de fragancia aprobada por la marca para informar notas olfativas o concentración.";
          } else if (q.includes("cuidado") || q.includes("piel") || q.includes("crema") || q.includes("sensible")) {
            reply = "Puedo mostrar ingredientes, advertencias y documentos cargados por la marca. Las afirmaciones dermatologicas deben venir de la ficha aprobada de la marca.";
          } else if (q.includes("origen") || q.includes("grasse") || q.includes("donde")) {
            reply = "El origen no está verificado en este demo. Cargá la ficha de trazabilidad y la fuente aprobada por la marca antes de mostrar procedencia o laboratorios.";
          } else if (q.includes("parecido") || q.includes("crema") || q.includes("otro") || q.includes("rutina") || q.includes("combinar")) {
            reply = "Este fallback no recomienda productos ni cuidado dermatológico. Cargá catálogo, ficha aprobada y retailers autorizados; para piel sensible corresponde consulta profesional.";
          } else if (q.includes("convenio") || q.includes("distrib") || q.includes("sephora") || q.includes("juleriaque") || q.includes("tienda")) {
            reply = "Los convenios se muestran solo si están cargados y aprobados por contrato. La marca puede habilitar retailers autorizados, puntos y beneficios por sucursal desde el CRM.";
          }
        } else if (selectedIndustry === "agro") {
          reply = "Respuesta demo · no hay lote, composición, origen ni canal verificados. Cargá etiqueta, ficha técnica y documentos aprobados antes de responder.";
          if (q.includes("dosis") || q.includes("aplicar") || q.includes("uso") || q.includes("hectarea")) {
            reply = "La dosis debe leerse desde la ficha técnica aprobada de la marca y ajustarse por cultivo, zona y operador autorizado.";
          } else if (q.includes("origen") || q.includes("lote") || q.includes("rosario")) {
            reply = "La ficha puede mostrar laboratorio, despacho, SENASA u otros documentos solo si fueron cargados y aprobados por la marca.";
          } else if (q.includes("plaga") || q.includes("hongo") || q.includes("enfermedad")) {
            reply = "Las plagas objetivo, degradación y restricciones se muestran según documentación técnica aprobada; nexID no inventa claims agronomicos.";
          } else if (q.includes("lluvia") || q.includes("viento") || q.includes("clima") || q.includes("lavado")) {
            reply = "Las condiciones de lluvia, viento y lavado deben salir de la etiqueta/ficha técnica cargada por el fabricante o distribuidor autorizado.";
          } else if (q.includes("convenio") || q.includes("cooperativa") || q.includes("pergamino") || q.includes("compras") || q.includes("granel")) {
            reply = "Este demo no confirma entregas ni convenios. Cargá contrato, canal, lote, zona, stock y condiciones aprobadas antes de mostrar una oferta al productor.";
          }
        } else if (selectedIndustry === "pharma") {
          reply = "Respuesta demo · no hay composición, origen, temperatura ni lote verificados. Cargá prospecto, telemetría y fuentes regulatorias aprobadas antes de auditar.";
          if (q.includes("temperatura") || q.includes("frio") || q.includes("grados") || q.includes("cadena")) {
            reply = "Dato demo no verificado: no hay telemetría histórica cargada. Incorporá la fuente del sensor y el rango aprobado del producto antes de informar temperatura o alertas.";
          } else if (q.includes("lote") || q.includes("origen") || q.includes("frankfurt")) {
            reply = "El lote y el origen no están verificados en este demo. Cargá manifiesto, documentos aduaneros y fuente regulatoria aprobada antes de mostrar procedencia.";
          } else if (q.includes("seguridad") || q.includes("fda") || q.includes("ema")) {
            reply = "Este demo no certifica cumplimiento FDA, EMA ni otra norma. Cargá la documentación regulatoria vigente y obtené revisión legal antes de afirmar cumplimiento.";
          } else if (q.includes("resfrio") || q.includes("gripe") || q.includes("tos") || q.includes("tomar") || q.includes("dosis") || q.includes("medico") || q.includes("paracetamol")) {
            reply = "ALERTA: este producto y su composición son datos demo no verificados. No doy indicaciones médicas; consultá el prospecto oficial y a un profesional de salud.";
          } else if (q.includes("convenio") || q.includes("prepaga") || q.includes("cobertura") || q.includes("osde")) {
            reply = "La cobertura solo se muestra si la marca o pagador cargo convenios vigentes y reglas aprobadas. nexID puede validar documentación y estado del lote.";
          }
        } else if (selectedIndustry === "eventos") {
          reply = "Respuesta demo · no hay ticket, agenda, accesos ni servicios verificados. Cargá la fuente aprobada por el organizador antes de responder.";
          if (q.includes("acceso") || q.includes("sector") || q.includes("entrar") || q.includes("donde")) {
            reply = "Este demo no confirma sectores ni permisos. Cargá el ticket y la política de acceso aprobada por el organizador antes de habilitar una puerta.";
          } else if (q.includes("catering") || q.includes("comida") || q.includes("bebida")) {
            reply = "No hay catering, horario ni menú verificados en este demo. Cargá la ficha aprobada por el organizador y confirmá alérgenos con el proveedor.";
          } else if (q.includes("agenda") || q.includes("charla") || q.includes("horario")) {
            reply = "No hay agenda verificada en este demo. Cargá la fuente oficial del organizador antes de informar horarios o actividades.";
          } else if (q.includes("hotel") || q.includes("alojamiento") || q.includes("viaje")) {
            reply = "No hay hoteles, tarifas ni convenios verificados en este demo. Cargá el contrato o la fuente aprobada por el organizador antes de publicarlos.";
          }
        } else {
          reply = "Respuesta demo · no hay ficha enológica, origen ni notas de cata verificados. Cargá una fuente aprobada por la bodega antes de responder.";
          if (q.includes("maridaje") || q.includes("comida") || q.includes("comer") || q.includes("marida")) {
            reply = "Dato demo no verificado. Cargá la ficha enológica aprobada por la bodega para informar maridaje o temperatura de servicio.";
          } else if (q.includes("cata") || q.includes("notas") || q.includes("sabor") || q.includes("olor") || q.includes("aroma")) {
            reply = "Dato demo no verificado. Cargá la nota de cata aprobada por la bodega antes de describir color, aroma o sabor.";
          } else if (q.includes("origen") || q.includes("mendoza") || q.includes("viñedo") || q.includes("donde")) {
            reply = "El origen no está verificado en este demo. Cargá la ficha de trazabilidad y la fuente aprobada por la bodega antes de mostrar viñedo, ubicación o cosecha.";
          } else if (q.includes("blockchain") || q.includes("token") || q.includes("nft") || q.includes("web3")) {
            reply = "La marca puede habilitar un certificado u ownership en Polygon cuando aporta valor. La blockchain no certifica por sí sola el contenido físico: la evidencia operativa sigue en nexID y en el carrier.";
          } else if (q.includes("cena") || q.includes("quedar bien") || q.includes("llevar") || q.includes("impresionar")) {
            reply = "Este fallback no recomienda una botella sin ficha aprobada. Cargá la ficha enológica y la red comercial autorizada para sugerir opciones o beneficios.";
          } else if (q.includes("convenio") || q.includes("alianza") || q.includes("catena") || q.includes("rutini")) {
            reply = "nexID no afirma alianzas sin contrato cargado. La red de bodegas autorizadas puede configurarse desde el CRM con beneficios, cupos, vigencia y trazabilidad de cada canje.";
          }
        }
        
        setPhoneChatMessages(prev => [...prev, { sender: "bot", text: reply, provenance: localProvenance }]);
        setCrmQueries(prev => prev.map(q => q.id === newQueryId ? { ...q, answer: reply, status: "respondido", provenance: localProvenance } : q));
        triggerSuccessChime();
      }, 1200);
    } finally {
      setPhoneChatTyping(false);
    }
  };

  const handleMintNft = () => {
    if (minting || isMinted) return;
    setMinting(true);
    playSound(440, "sawtooth", 0.5); // processing rumble
    
    setTimeout(() => {
      setMinting(false);
      setIsMinted(true);
      triggerSuccessChime();
    }, 2200);
  };

  const handleClaimReward = (id: string) => {
    if (claimedRewards[id]) return;
    setClaimedRewards(prev => ({ ...prev, [id]: true }));
    triggerSuccessChime();
  };

  // Card Parallax Tilt handler
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tiltRef.current) return;
    const rect = tiltRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    // Cap rotation to 8 degrees
    setTiltY((x / (rect.width / 2)) * 8);
    setTiltX(-(y / (rect.height / 2)) * 8);
  };

  const handleMouseLeave = () => {
    setTiltX(0);
    setTiltY(0);
  };

  return (
    <div className="investor-snapshot-shell max-w-7xl mx-auto px-4 py-8 lg:py-16 v3-space-y-12 relative">
      
      {/* Background Neon Orbs */}
      <div className="absolute top-[10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[150px] pointer-events-none" />

      {/* Premium Header */}
      <header className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 border-b border-white/5 pb-10 relative">
        <div className="v3-space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-black uppercase tracking-widest text-cyan-300">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
            </span>
            Interactive Investor Hub
          </div>
          <h1 className="text-4xl lg:text-5xl font-black tracking-tight text-white uppercase leading-none bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
            nexID: Ecosistema Híbrido
          </h1>
          <p className="text-sm lg:text-base text-slate-400 max-w-3xl leading-relaxed">
            Una plataforma de trazabilidad de alto rendimiento. Base de datos centralizada segura por defecto, con opción de registro digital para colecciones exclusivas.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-slate-950/80 p-2 rounded-2xl border border-white/10 gap-1.5 shrink-0 self-stretch lg:self-auto shadow-2xl backdrop-blur-md">
          {[
            { id: "slides", label: "Slides Pitch", icon: Layers },
            { id: "playbook", label: "Playbook Objeciones", icon: HelpIcon },
            { id: "downloads", label: "PDFs", icon: Download }
          ].map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  triggerNfcBeep();
                }}
                className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition-all ${
                  isActive 
                    ? "bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/40 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.15)]" 
                    : "text-slate-400 hover:text-white border border-transparent hover:bg-white/[0.03]"
                }`}
              >
                <TabIcon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <InvestorVerticalMoat />

      {/* Split Interactive Screen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch relative">
        
        {/* Left Column (Content Canvas) */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            {activeTab === "slides" && (
              <motion.div
                key="slides"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="v3-space-y-6 flex-1 flex flex-col justify-between"
              >
                <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950/90 to-slate-900/60 p-8 lg:p-10 min-h-[460px] flex flex-col justify-between shadow-2xl relative overflow-hidden backdrop-blur-md">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/5 rounded-full filter blur-[100px] pointer-events-none" />
                  
                  {/* Slide header info */}
                  <div className="flex justify-between items-center text-[10px] uppercase font-black tracking-widest text-slate-500 border-b border-white/5 pb-4">
                    <span>{slides[currentSlide].title}</span>
                    <span className="text-cyan-400">Slide {currentSlide + 1} de {slides.length}</span>
                  </div>

                  {/* Slide core layout */}
                  <div className="my-auto py-6 v3-space-y-6">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-400 block">
                      {slides[currentSlide].tagline}
                    </span>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tight leading-none">
                      {slides[currentSlide].title.split(") ")[1] || slides[currentSlide].title}
                    </h2>
                    
                    <div className="grid gap-4 pt-2">
                      {slides[currentSlide].bullets.map((bullet, idx) => (
                        <div key={idx} className="flex items-start gap-4 text-sm text-slate-300 leading-relaxed group">
                          <span className="h-6 w-6 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-xs font-black flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-110 transition-transform">
                            {idx + 1}
                          </span>
                          <span className="group-hover:text-white transition-colors">{bullet}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Slide controls */}
                  <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-4">
                    <button
                      onClick={() => {
                        setCurrentSlide(prev => Math.max(0, prev - 1));
                        triggerNfcBeep();
                      }}
                      disabled={currentSlide === 0}
                      className="text-xs font-black uppercase tracking-wider text-slate-400 hover:text-white transition disabled:opacity-30 disabled:pointer-events-none flex items-center gap-2"
                    >
                      <ChevronLeft className="w-4 h-4" /> Anterior
                    </button>

                    <div className="flex gap-0.5">
                      {slides.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Ir a la diapositiva ${idx + 1}`}
                          aria-current={currentSlide === idx ? "step" : undefined}
                          onClick={() => {
                            setCurrentSlide(idx);
                            triggerNfcBeep();
                          }}
                          className="group grid h-6 min-w-6 place-items-center rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-300"
                        >
                          {/* El punto conserva su tamaño; el botón que lo contiene mide 24 px para poder tocarlo. */}
                          <span
                            aria-hidden="true"
                            className={`block h-2.5 rounded-full transition-all ${
                              currentSlide === idx
                                ? "w-6 bg-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.6)]"
                                : "w-2.5 bg-white/40 group-hover:bg-white/60"
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => {
                        setCurrentSlide(prev => Math.min(slides.length - 1, prev + 1));
                        triggerNfcBeep();
                      }}
                      disabled={currentSlide === slides.length - 1}
                      className="text-xs font-black uppercase tracking-wider text-slate-400 hover:text-white transition disabled:opacity-30 disabled:pointer-events-none flex items-center gap-2"
                    >
                      Siguiente <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Additional Pitch Metrics Widget */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { title: "Arquitectura", value: "Capa Híbrida", desc: "Nube default + Registro Digital" },
                    { title: "Runtime verificado", value: "Vercel + Neon", desc: "Apps/APIs + datos operativos" },
                    { title: "Costo por Unidad", value: "Cotizable", desc: "Depende de tag, volumen y servicio" }
                  ].map((item, idx) => (
                    <div key={idx} className="rounded-2xl border border-white/5 bg-slate-900/10 hover:bg-slate-900/30 p-4 text-center transition duration-200">
                      <span className="text-[9px] uppercase tracking-widest text-slate-500 font-bold block">{item.title}</span>
                      <strong className="text-base text-white font-black mt-1 block">{item.value}</strong>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">{item.desc}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === "playbook" && (
              <motion.div
                key="playbook"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="v3-space-y-6 flex-1 flex flex-col justify-between"
              >
                {/* FAQ categories grid selector */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  {faqCategories.map((cat) => {
                    const CatIcon = cat.icon;
                    const isSelected = faqCatFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setFaqCatFilter(cat.id);
                          setOpenFaq(`${cat.id}-0`);
                          triggerNfcBeep();
                        }}
                        className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all gap-2 ${
                          isSelected 
                            ? "bg-purple-500/10 border-purple-500/40 text-purple-300 shadow-lg" 
                            : "bg-slate-900/40 border-white/5 text-slate-400 hover:text-white hover:border-white/10"
                        }`}
                      >
                        <CatIcon className="w-5 h-5" />
                        <span className="text-[10px] font-black uppercase tracking-wider leading-none">{cat.label.split(" & ")[0]}</span>
                      </button>
                    );
                  })}
                </div>

                {/* FAQs Container */}
                <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-8 shadow-2xl v3-space-y-4 flex-1 backdrop-blur-md">
                  <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2 border-b border-white/5 pb-4 mb-4">
                    <BookOpen className="w-4 h-4 text-purple-400" /> Respuestas Argumentativas de Venta
                  </h3>

                  <div className="v3-space-y-3">
                    {faqCategories.find(c => c.id === faqCatFilter)?.items.map((item, idx) => {
                      const uniqueId = `${faqCatFilter}-${idx}`;
                      const isOpen = openFaq === uniqueId;
                      return (
                        <div 
                          key={idx}
                          className={`rounded-xl border transition-all duration-300 ${
                            isOpen ? "border-purple-500/40 bg-purple-950/10" : "border-white/5 bg-slate-900/10 hover:border-white/10"
                          }`}
                        >
                          <button
                            onClick={() => {
                              setOpenFaq(isOpen ? null : uniqueId);
                              triggerNfcBeep();
                            }}
                            className="w-full flex items-center justify-between gap-4 p-4 text-left font-black text-xs uppercase text-white tracking-wide"
                          >
                            <span>{item.q}</span>
                            <span className="shrink-0 text-slate-500 font-bold transition-transform duration-300" style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0)" }}>
                              ▼
                            </span>
                          </button>
                          
                          {isOpen && (
                            <div className="p-4 pt-0 border-t border-white/5 v3-space-y-3 text-xs text-slate-300 leading-relaxed">
                              <p>{item.a}</p>
                              {item.ctx && (
                                <div className="rounded-xl bg-slate-950/80 p-3.5 border-l-2 border-cyan-400/40 flex gap-3 items-start shadow-inner">
                                  <span className="text-cyan-400 shrink-0 text-xs font-mono font-black">ℹ</span>
                                  <p className="text-[11px] text-slate-400 italic leading-relaxed">{item.ctx}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "downloads" && (
              <motion.div
                key="downloads"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="v3-space-y-6 flex-1 flex flex-col justify-center"
              >
                <div className="rounded-3xl border border-white/10 bg-slate-950/85 p-10 shadow-2xl text-center v3-space-y-8 backdrop-blur-md max-w-xl mx-auto w-full">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 flex items-center justify-center text-3xl mx-auto shadow-[0_0_30px_rgba(6,182,212,0.1)]">
                    📂
                  </div>
                  <div className="v3-space-y-2">
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight">Descarga de PDFs Premium</h2>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      Material oficial exportado con las mejores herramientas vectoriales. Listo para adjuntar en correos comerciales o presentar en reuniones.
                    </p>
                  </div>

                  <div className="grid gap-4 max-w-md mx-auto pt-2">
                    <a
                      href="/nexid_pitch_deck.pdf"
                      download="nexid_pitch_deck.pdf"
                      onClick={triggerSuccessChime}
                      className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-slate-900/40 hover:bg-slate-900 text-xs font-bold uppercase tracking-wider text-white hover:border-cyan-500/30 hover:shadow-lg transition-all"
                    >
                      <span className="flex items-center gap-3">
                        <span className="p-2.5 rounded-lg bg-cyan-500/10 text-cyan-300">📊</span>
                        <span>nexID Pitch Deck (Apaisado)</span>
                      </span>
                      <Download className="w-4 h-4 text-cyan-400" />
                    </a>

                    <a
                      href="/nexid_sales_playbook.pdf"
                      download="nexid_sales_playbook.pdf"
                      onClick={triggerSuccessChime}
                      className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-slate-900/40 hover:bg-slate-900 text-xs font-bold uppercase tracking-wider text-white hover:border-purple-500/30 hover:shadow-lg transition-all"
                    >
                      <span className="flex items-center gap-3">
                        <span className="p-2.5 rounded-lg bg-purple-500/10 text-purple-300">📖</span>
                        <span>Playbook & FAQs (Retrato)</span>
                      </span>
                      <Download className="w-4 h-4 text-purple-400" />
                    </a>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column (The 3D Parallax NFC Simulator Arena) */}
        <div className="lg:col-span-5 flex">
          <div 
            ref={tiltRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="w-full rounded-3xl border border-white/10 bg-slate-950/80 p-6 lg:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between backdrop-blur-md transition-transform duration-200"
            style={{ 
              transform: `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
            }}
          >
            {/* Glossy overlay reflection */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.01] to-white/[0.03] pointer-events-none" />

            {/* Arena Header */}
            <div className="w-full flex items-center justify-between border-b border-white/5 pb-4 mb-4 z-10">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-400 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
                Interactive Demo Arena
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-bold text-slate-500 uppercase">Audio</span>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className="p-1.5 rounded-lg border border-white/10 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition"
                  title="Activar/Desactivar Audio"
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setShowHfySettings(!showHfySettings)}
                  className={`p-1.5 rounded-lg border transition ${showHfySettings ? "border-purple-500/50 bg-purple-500/10 text-purple-300 shadow-md" : "border-white/10 bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800"}`}
                  title="Configurar Hugging Face API"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Collapsible Hugging Face Settings Card */}
            {showHfySettings && (
              <div className="w-full mb-4 p-4 rounded-2xl border border-purple-500/25 bg-purple-950/10 text-slate-300 v3-space-y-2.5 z-10 shadow-lg relative">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                    🤗 Configuración Hugging Face API
                  </span>
                  <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded font-mono ${aiStatus.tone === "live" ? "bg-emerald-500/10 text-emerald-400" : aiStatus.tone === "checking" ? "bg-cyan-500/10 text-cyan-400" : "bg-amber-500/10 text-amber-400"}`}>
                    {aiStatus.badge}
                  </span>
                </div>
                <p className="text-[9px] text-slate-400 leading-normal">
                  {aiStatus.detail} Un token guardado solo configura la próxima llamada; el estado live exige que la respuesta confirme proveedor, modelo y ausencia de fallback.
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="hf_..."
                    value={hfTokenInput}
                    onChange={(e) => handleSaveToken(e.target.value)}
                    className="flex-1 bg-slate-950/70 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white outline-hidden focus:border-purple-500 transition-colors font-mono"
                  />
                  {hfTokenInput && (
                    <button
                      onClick={() => handleSaveToken("")}
                      className="text-[10px] px-2.5 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition font-bold"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Industry Preset Selector Tabs */}
            <div className="flex flex-wrap gap-1 bg-slate-900/60 p-1 rounded-xl border border-white/5 mb-4 shrink-0 z-10">
              {INDUSTRY_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => applyIndustryPreset(preset.name)}
                  className={`flex-1 min-w-[70px] py-2 px-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                    selectedIndustry === preset.name
                      ? "bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 text-cyan-300 shadow-lg"
                      : "text-slate-400 hover:text-white border border-transparent"
                  }`}
                >
                  <span>{preset.icon}</span>
                  <span>{preset.label.split(" ")[0]}</span>
                </button>
              ))}
            </div>

            {/* Tap Stage */}
            <div className="w-full h-[520px] relative border border-white/5 bg-slate-950/60 rounded-2xl overflow-hidden flex items-center justify-center z-10 shadow-inner">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:14px_14px] pointer-events-none" />

              {/* nexID AI Studio (Administrative B2B Customizer) */}
              <AnimatePresence>
                {!isMobile && simStep === "active" && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ type: "spring", stiffness: 120, damping: 15 }}
                    className="absolute right-4 top-4 bottom-4 w-[220px] bg-slate-950/95 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md z-20 shadow-2xl"
                  >
                    {renderAiStudio()}
                  </motion.div>
                )}
              </AnimatePresence>
              
              {/* Bottle floating container */}
              <div className={
                isMobile
                  ? simStep === "active"
                    ? "absolute top-2 left-4 w-[60px] h-[90px] flex items-center justify-center bg-white/[0.01] border border-white/5 rounded-xl opacity-20 pointer-events-none transition-all duration-300 z-10"
                    : "absolute top-4 left-1/2 -translate-x-1/2 w-[140px] h-[220px] flex items-center justify-center bg-white/[0.01] border border-white/5 rounded-3xl backdrop-blur-xs transition-all duration-300 z-10"
                  : "absolute left-[4%] w-[160px] h-[450px] flex items-center justify-center bg-white/[0.01] border border-white/5 rounded-3xl backdrop-blur-xs shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] overflow-hidden transition-all duration-300"
              }>
                <div className="absolute inset-0 bg-gradient-to-t from-cyan-500/5 via-transparent to-transparent pointer-events-none" />
                <ThreeDProduct 
                  active={simStep === "active"} 
                  tapping={simStep === "tapping" || simStep === "loading"} 
                  labelImageUrl={customLabelUrl}
                  industry={selectedIndustry}
                  chipModel={selectedChipModel}
                />
                
                {/* Contact Ripple point */}
                {simStep === "loading" && (
                  <motion.div 
                    initial={{ scale: 0.1, opacity: 1 }}
                    animate={{ scale: 5, opacity: 0 }}
                    transition={{ duration: 0.8, repeat: 1 }}
                    className={
                      isMobile 
                        ? "absolute top-[35%] w-6 h-6 rounded-full border-2 border-cyan-400 bg-cyan-400/20 z-20"
                        : "absolute top-[22%] w-10 h-10 rounded-full border-2 border-cyan-400 bg-cyan-400/20 z-20"
                    }
                  />
                )}
              </div>

              {/* Simulated iPhone Frame */}
              <motion.div
                animate={
                  isMobile
                    ? simStep === "idle"
                      ? { x: 0, y: 110, rotate: 0, scale: 0.85 }
                      : simStep === "tapping"
                      ? { x: 0, y: -40, rotate: 0, scale: 0.95 }
                      : { x: 0, y: 0, rotate: 0, scale: 1.05 } // Centered on mobile
                    : simStep === "idle"
                    ? { x: 105, y: -10, rotate: 8, scale: 0.95 }
                    : simStep === "tapping"
                    ? { x: -20, y: -70, rotate: -20, scale: 1.02 }
                    : { x: 45, y: 0, rotate: 0, scale: 1.1 } // Centered & zoomed in active state
                }
                transition={
                  simStep === "tapping"
                    ? { type: "spring", stiffness: 220, damping: 14 }
                    : { type: "spring", stiffness: 100, damping: 18 }
                }
                className="investor-demo-phone-frame absolute right-[8%] w-[270px] h-[460px] border-[8px] border-slate-800 rounded-[40px] bg-slate-950 shadow-2xl z-20 flex flex-col items-center justify-between overflow-hidden shadow-cyan-500/5"
              >
                {simStep === "idle" && (
                  <div className="text-center p-4 my-auto v3-space-y-4">
                    <Smartphone className="w-14 h-14 mx-auto text-slate-500 animate-pulse" />
                    <span className="text-xs font-black uppercase text-slate-400 block tracking-widest leading-none">Acercá para Tap</span>
                  </div>
                )}

                {simStep === "tapping" && (
                  <div className="text-center p-4 my-auto">
                    <Zap className="w-12 h-12 mx-auto text-cyan-400 animate-pulse" />
                    <span className="text-xs font-black uppercase text-cyan-300 block tracking-widest mt-2">Leyendo Chip</span>
                  </div>
                )}

                {simStep === "loading" && (
                  <div className="text-center my-auto v3-space-y-2">
                    <RefreshCw className="w-10 h-10 mx-auto text-purple-400 animate-spin" />
                    <span className="text-[10px] font-mono text-slate-400 block uppercase">Verificando...</span>
                  </div>
                )}

                {simStep === "active" && (() => {
                  const simData = INDUSTRY_SIM_DETAILS[selectedIndustry] || INDUSTRY_SIM_DETAILS.bodegas;
                  return (
                    <div className="investor-demo-phone-screen w-full h-full flex flex-col justify-between p-4 pt-10 relative select-none">
                      
                      {/* Status bar */}
                      <div className="absolute top-1.5 left-4 right-4 flex justify-between items-center text-[8px] text-slate-500 font-mono">
                        <span>12:00</span>
                        <div className="flex gap-1.5 items-center">
                          <span>5G</span>
                          <div className="w-3.5 h-2.5 border border-slate-600 rounded-xs bg-emerald-500" />
                        </div>
                      </div>

                      <div className="text-center shrink-0 border-b border-white/5 pb-2">
                        <span className="text-[10px] font-black tracking-widest text-cyan-400 block uppercase">nexID VIP PORTAL</span>
                        <strong className="text-[14px] text-white block mt-0.5 uppercase truncate leading-none">{simData.productName}</strong>
                        <span className="text-[9px] text-slate-500 uppercase font-mono tracking-wider mt-0.5 block">{simData.location}</span>
                      </div>

                      {/* Sim Phone Screen Content */}
                      <div className="investor-demo-phone-panel flex-1 my-3 rounded-lg bg-slate-900/60 p-3 flex flex-col justify-between text-xs leading-relaxed text-slate-300 overflow-y-auto">
                        {phoneTab === "validate" && (
                          <div className="v3-space-y-3.5 w-full text-left my-auto">
                            <div className="flex items-center gap-2 border-b border-white/5 pb-2 justify-center">
                              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 filter drop-shadow-[0_0_5px_rgba(16,185,129,0.3)]" />
                              <div>
                                <span className="text-[11px] font-black text-white uppercase block leading-none">{simData.authText}</span>
                                <span className="text-[9px] text-emerald-400 uppercase font-bold leading-none mt-0.5 block">{simData.selloText}</span>
                              </div>
                            </div>
                            
                            {/* Legacy route drawing kept hidden; the visible surface is an event chain, not a geographic map. */}
                            <div className="hidden">
                              <div className="flex justify-between items-center px-1 text-[7.5px] text-slate-500 uppercase font-black tracking-wider z-10">
                                  <span>Eventos de ruta declarados</span>
                                <span className="text-cyan-400 animate-pulse flex items-center gap-1">
                                  <span className="w-1 h-1 rounded-full bg-cyan-400 animate-ping" />
                                   Ruta demo · no verificada
                                </span>
                              </div>
                              <svg className="w-full h-[40px] relative z-10" viewBox="0 0 160 40" preserveAspectRatio="none">
                                <defs>
                                  {/* Grid pattern */}
                                  <pattern id="phone-map-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                                    <path d="M 10 0 H 0 V 10" fill="none" stroke="rgba(6,182,212,0.08)" strokeWidth="0.45" />
                                  </pattern>
                                  <pattern id="phone-map-grid-fine" width="4" height="4" patternUnits="userSpaceOnUse">
                                    <path d="M 4 0 H 0 V 4" fill="none" stroke="rgba(148,163,184,0.035)" strokeWidth="0.35" />
                                  </pattern>
                                  {/* Radar Sweep Gradient */}
                                  <linearGradient id="phone-radar-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
                                    <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.12" />
                                    <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                                  </linearGradient>
                                  <linearGradient id="phone-route-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
                                    <stop offset="48%" stopColor="#22d3ee" stopOpacity="0.95" />
                                    <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.82" />
                                  </linearGradient>
                                  <radialGradient id="phone-comet-gradient" cx="40%" cy="40%" r="70%">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                                    <stop offset="45%" stopColor="#22d3ee" stopOpacity="0.88" />
                                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                                  </radialGradient>
                                  {/* Soft Glow Filter */}
                                  <filter id="phone-soft-glow" x="-20%" y="-20%" width="140%" height="140%">
                                    <feGaussianBlur stdDeviation="1.5" result="blur" />
                                    <feMerge>
                                      <feMergeNode in="blur" />
                                      <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                  </filter>
                                </defs>

                                {/* Background Grid */}
                                <rect width="160" height="40" fill="url(#phone-map-grid)" />
                                <rect width="160" height="40" fill="url(#phone-map-grid-fine)" opacity="0.8" />

                                {/* Radar Sweep Bar */}
                                <rect width="40" height="40" fill="url(#phone-radar-gradient)">
                                  <animate attributeName="x" values="-40;160" dur="2.5s" repeatCount="indefinite" />
                                </rect>

                                <g transform="translate(86 20)" opacity="0.42">
                                  <circle r="17" fill="none" stroke="#22d3ee" strokeWidth="0.4" strokeDasharray="2 4" />
                                  <line x1="-22" x2="22" y1="0" y2="0" stroke="#22d3ee" strokeWidth="0.35" />
                                  <line x1="0" x2="0" y1="-22" y2="22" stroke="#22d3ee" strokeWidth="0.35" />
                                  <g>
                                    <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite" />
                                    <line x1="0" y1="0" x2="21" y2="0" stroke="#67e8f9" strokeWidth="0.7" strokeLinecap="round" opacity="0.85" />
                                  </g>
                                </g>

                                {/* Grid lines */}
                                <line x1="0" y1="20" x2="160" y2="20" stroke="rgba(255,255,255,0.02)" strokeWidth="0.5" />
                                <line x1="80" y1="0" x2="80" y2="40" stroke="rgba(255,255,255,0.025)" strokeWidth="0.5" />
                                
                                {/* Route Path */}
                                <path id="sim-phone-path" d="M20 30 Q50 10 90 25 T140 10" fill="none" stroke="url(#phone-route-gradient)" strokeWidth="1.35" strokeDasharray="3,3" opacity="0.86">
                                  <animate attributeName="stroke-dashoffset" values="0;-36" dur="2.4s" repeatCount="indefinite" />
                                </path>
                                
                                {/* Glowing path segment for current transit */}
                                <path d="M20 30 Q50 10 70 17" fill="none" stroke="#f59e0b" strokeWidth="1.8" filter="url(#phone-soft-glow)" opacity="0.78">
                                  <animate attributeName="opacity" values="0.32;0.86;0.32" dur="2.2s" repeatCount="indefinite" />
                                </path>
                                
                                {/* Animated Comet/Particle gliding along the route path */}
                                <circle r="4.4" fill="url(#phone-comet-gradient)" filter="url(#phone-soft-glow)">
                                  <animateMotion dur="3.5s" repeatCount="indefinite">
                                    <mpath href="#sim-phone-path" />
                                  </animateMotion>
                                </circle>
                                <circle r="1.8" fill="#f59e0b" opacity="0.5">
                                  <animateMotion dur="3.5s" begin="-0.18s" repeatCount="indefinite">
                                    <mpath href="#sim-phone-path" />
                                  </animateMotion>
                                </circle>
                                <circle r="1.2" fill="#a78bfa" opacity="0.45">
                                  <animateMotion dur="3.5s" begin="-0.34s" repeatCount="indefinite">
                                    <mpath href="#sim-phone-path" />
                                  </animateMotion>
                                </circle>

                                {/* Intermediate Nodes */}
                                {[{ x: 60, y: 18, c: "#f59e0b" }, { x: 100, y: 22, c: "#06b6d4" }].map((node, nodeIdx) => (
                                  <g key={`phone-relay-${nodeIdx}`}>
                                    <circle cx={node.x} cy={node.y} r="2.5" fill={node.c} />
                                    <circle cx={node.x} cy={node.y} r="3" fill="none" stroke={node.c} strokeWidth="0.65">
                                      <animate attributeName="r" values="3;8;3" dur="2.2s" begin={`${nodeIdx * 0.55}s`} repeatCount="indefinite" />
                                      <animate attributeName="opacity" values="0.72;0;0.72" dur="2.2s" begin={`${nodeIdx * 0.55}s`} repeatCount="indefinite" />
                                    </circle>
                                  </g>
                                ))}
                                
                                {/* Pulse rings for Origin */}
                                <circle cx="20" cy="30" r="3" fill="#f59e0b" />
                                <circle cx="20" cy="30" r="3" fill="none" stroke="#f59e0b" strokeWidth="0.8">
                                  <animate attributeName="r" values="3;9" dur="1.8s" repeatCount="indefinite" />
                                  <animate attributeName="opacity" values="1;0" dur="1.8s" repeatCount="indefinite" />
                                </circle>

                                {/* Pulse rings for Destination */}
                                <circle cx="140" cy="10" r="3" fill="#06b6d4" />
                                <circle cx="140" cy="10" r="3" fill="none" stroke="#06b6d4" strokeWidth="0.8">
                                  <animate attributeName="r" values="3;9" dur="1.8s" repeatCount="indefinite" />
                                  <animate attributeName="opacity" values="1;0" dur="1.8s" repeatCount="indefinite" />
                                </circle>
                                {[{ x: 36, y: 11, dx: 13, dy: 7, c: "#22d3ee" }, { x: 121, y: 29, dx: -16, dy: -5, c: "#a78bfa" }, { x: 74, y: 33, dx: 10, dy: -12, c: "#34d399" }].map((particle, pidx) => (
                                  <circle key={`phone-particle-${pidx}`} cx={particle.x} cy={particle.y} r="1.05" fill={particle.c} opacity="0.28">
                                    <animate attributeName="cx" values={`${particle.x};${particle.x + particle.dx};${particle.x}`} dur={`${3.1 + pidx * 0.6}s`} begin={`${pidx * 0.4}s`} repeatCount="indefinite" />
                                    <animate attributeName="cy" values={`${particle.y};${particle.y + particle.dy};${particle.y}`} dur={`${3.1 + pidx * 0.6}s`} begin={`${pidx * 0.4}s`} repeatCount="indefinite" />
                                    <animate attributeName="opacity" values="0.08;0.64;0.08" dur={`${3.1 + pidx * 0.6}s`} begin={`${pidx * 0.4}s`} repeatCount="indefinite" />
                                  </circle>
                                ))}
                              </svg>
                              <div className="flex justify-between text-[6.5px] text-slate-400 font-mono leading-none px-1">
                                <span>{simData.nodes[0]}</span>
                                <span>{simData.nodes[1]}</span>
                                <span>{simData.nodes[2]}</span>
                                <span>{simData.nodes[3]}</span>
                              </div>
                            </div>

                            <div className="rounded-lg border border-cyan-500/15 bg-slate-950/75 p-2.5" data-investor-event-chain="simulated">
                              <div className="mb-2 flex items-center justify-between text-[8px] font-black uppercase tracking-[0.14em] text-slate-400">
                                <span>Cadena de eventos</span>
                                <span className="text-cyan-300">Demo · no geográfica</span>
                              </div>
                              <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 text-center text-[8px] font-bold">
                                <span className="rounded-md border border-amber-300/20 bg-amber-500/10 px-1 py-2 text-amber-100">{simData.nodes[0]}</span>
                                <span aria-hidden="true" className="text-cyan-300">→</span>
                                <span className="rounded-md border border-cyan-300/20 bg-cyan-500/10 px-1 py-2 text-cyan-100">{simData.nodes[1]}</span>
                                <span aria-hidden="true" className="text-cyan-300">→</span>
                                <span className="rounded-md border border-violet-300/20 bg-violet-500/10 px-1 py-2 text-violet-100">{simData.nodes[3]}</span>
                              </div>
                            </div>
                            
                            {/* Live Telemetry Info ticker */}
                            <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-md p-1.5 text-[8px] font-mono text-cyan-300 flex justify-between items-center leading-none">
                              <span>{simData.iot[0]}</span>
                              <span>{simData.iot[1]}</span>
                              <span>{simData.iot[2]}</span>
                            </div>
                            
                            {/* Timeline steps */}
                            <div className="v3-space-y-2 relative pl-3 border-l border-white/10 ml-2 text-[9px] leading-tight">
                              <div className="relative">
                                <span className="absolute -left-[16.5px] top-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-slate-950 flex items-center justify-center text-[6px] text-white font-bold">✓</span>
                                <span className="font-bold text-slate-300 uppercase block leading-none">{simData.steps[0].title}</span>
                                <span className="text-slate-400 block mt-0.5 leading-none">{simData.steps[0].desc}</span>
                              </div>
                              
                              <div className="relative">
                                <span className="absolute -left-[16.5px] top-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-slate-950 flex items-center justify-center text-[6px] text-white font-bold">✓</span>
                                <span className="font-bold text-slate-300 uppercase block leading-none">{simData.steps[1].title}</span>
                                <span className="text-slate-400 block mt-0.5 leading-none">{simData.steps[1].desc}</span>
                              </div>
                              
                              <div className="relative">
                                <span className="absolute -left-[16.5px] top-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-slate-950 flex items-center justify-center text-[6px] text-white font-bold">✓</span>
                                <span className="font-bold text-slate-300 uppercase block leading-none">{simData.steps[2].title}</span>
                                <span className="text-emerald-400 font-bold block mt-0.5 leading-none">{simData.steps[2].desc}</span>
                              </div>
                            </div>

                            {/* Details card */}
                            <div className="pt-2 border-t border-white/5 text-[9px] bg-slate-950/50 p-2 rounded-lg v3-space-y-1.5">
                              <div className="flex justify-between items-center text-[8px] text-slate-500 font-bold uppercase tracking-wider">
                                <span>{simData.detailsTitle}</span>
                                <span className="text-amber-400">{simData.detailsTagline}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[8.5px]">
                                {simData.detailsGrid.map((gridItem, gidx) => (
                                  <div key={gidx}>
                                    <span className="text-slate-500 block">{gridItem.label}</span>
                                    <span className="text-slate-200 font-bold">{gridItem.val}</span>
                                  </div>
                                ))}
                              </div>
                              <p className="text-[7.5px] text-slate-400 leading-tight italic border-t border-white/5 pt-1">
                                {simData.detailsQuote}
                              </p>
                            </div>
                          </div>
                        )}

                        {phoneTab === "mint" && (
                          <div className="v3-space-y-3.5 w-full text-center my-auto">
                            {isMinted ? (
                              <div className="v3-space-y-2.5 p-1 bg-slate-950/40 rounded-xl border border-white/5">
                                <Award className="w-8 h-8 mx-auto text-purple-400 filter drop-shadow-[0_0_8px_rgba(168,85,247,0.3)]" />
                                <div>
                                  <p className="font-black text-white text-[11px] uppercase leading-none">Propiedad Digital Registrada</p>
                                  <span className="text-[8px] text-emerald-400 font-bold mt-1 block">Ownership · Polygon opcional</span>
                                </div>
                                <div className="text-[8px] font-mono text-slate-300 bg-slate-950 p-2 rounded border border-white/5 text-left v3-space-y-1">
                                  <div className="flex justify-between">
                                    <span>Token ID:</span>
                                    <span className="text-purple-300">#84920</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Billetera:</span>
                                    <span className="text-slate-400 truncate w-[100px] text-right">0x8a92...11d9</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Tx Hash:</span>
                                    <span className="text-cyan-400 truncate w-[100px] text-right cursor-pointer hover:underline">0xbc79...2fa8</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Bloque:</span>
                                    <span className="text-slate-400">#38104822</span>
                                  </div>
                                </div>
                                <span className="text-[7.5px] text-slate-500 block leading-tight">
                                  {simData.mintSuccess}
                                </span>
                              </div>
                            ) : (
                              <div className="v3-space-y-3 p-1">
                                <Coins className="w-9 h-9 mx-auto text-purple-400" />
                                <div>
                                  <p className="font-black text-[12px] text-white uppercase leading-none">{simData.mintTitle}</p>
                                  <p className="text-[9px] text-slate-400 mt-2 max-w-[190px] mx-auto leading-relaxed font-semibold">
                                    {simData.mintDesc}
                                  </p>
                                </div>
                                <button 
                                  onClick={handleMintNft}
                                  disabled={minting}
                                  className="w-full bg-purple-600 hover:bg-purple-500 text-[10px] text-white font-black uppercase rounded-xl py-3 transition flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.3)] border border-purple-500/20"
                                >
                                  {minting ? (
                                    <>
                                      <RefreshCw className="w-4 h-4 animate-spin" />
                                      <span>Generando Gemelo...</span>
                                    </>
                                  ) : (
                                    <span>Crear Gemelo Digital</span>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {phoneTab === "rewards" && (
                          <div className="v3-space-y-3.5 w-full text-center my-auto">
                            <Gift className="w-9 h-9 mx-auto text-amber-400" />
                            <div>
                              <p className="font-black text-white text-[12px] uppercase leading-none">Premios del Club VIP</p>
                              <p className="text-[8.5px] text-slate-400 mt-1">Beneficios exclusivos para propietarios</p>
                            </div>
                            
                            <div className="v3-space-y-2.5 pt-1 border-t border-white/5 max-h-[180px] overflow-y-auto">
                              {/* Reward 1 */}
                              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-white/5">
                                <div className="text-left v3-space-y-0.5">
                                  <span className="text-slate-200 font-bold text-[9px] block leading-none">{simData.reward1Title}</span>
                                  <span className="text-slate-500 text-[7px] block leading-none">{simData.reward1Sub}</span>
                                </div>
                                {claimedRewards["wine"] ? (
                                  <span className="text-emerald-400 font-mono font-bold uppercase text-[9px] bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                    CUPON-MDZ-99B
                                  </span>
                                ) : (
                                  <button 
                                    onClick={() => handleClaimReward("wine")}
                                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 rounded text-[8px] font-black uppercase transition-all shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                                  >
                                    Canjear
                                  </button>
                                )}
                              </div>

                              {/* Reward 2 */}
                              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-white/5">
                                <div className="text-left v3-space-y-0.5">
                                  <span className="text-slate-200 font-bold text-[9px] block leading-none">{simData.reward2Title}</span>
                                  <span className="text-slate-500 text-[7px] block leading-none">{simData.reward2Sub}</span>
                                </div>
                                {claimedRewards["tour"] ? (
                                  <span className="text-emerald-400 font-mono font-bold uppercase text-[9px] bg-emerald-500/10 px-1.5 py-0.5 rounded">
                                    TOUR-ANDES-44X
                                  </span>
                                ) : (
                                  <button 
                                    onClick={() => handleClaimReward("tour")}
                                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 rounded text-[8px] font-black uppercase transition-all shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                                  >
                                    Canjear
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {phoneTab === "market" && (
                          <div className="v3-space-y-3.5 w-full text-center my-auto">
                            <ShoppingBag className="w-9 h-9 mx-auto text-cyan-400" />
                            <div>
                              <p className="font-black text-white text-[12px] uppercase leading-none">{simData.marketTitle}</p>
                              <p className="text-[8px] text-slate-400 mt-1">{simData.marketDesc}</p>
                            </div>
                            
                            <div className="pt-2.5 border-t border-white/5 text-left v3-space-y-1.5 text-[9px] font-mono bg-slate-950/40 p-2.5 rounded-lg">
                              <div className="flex justify-between">
                                <span className="text-slate-500">VALOR ESTIMADO:</span>
                                <span className="text-white font-bold">{currentBasePrice.toFixed(3)} ETH</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">OFERTAS TOTALES:</span>
                                <span className="text-cyan-400 font-bold">{bidsCount} Ofertas</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-slate-500">VARIACIÓN:</span>
                                <span className="text-emerald-400 font-bold">+14.5% este mes</span>
                              </div>
                              {myBidAmount && (
                                <div className="flex justify-between border-t border-white/5 pt-1.5 text-purple-300 font-bold">
                                  <span>TU OFERTA LIVE:</span>
                                  <span>{myBidAmount.toFixed(3)} ETH</span>
                                </div>
                              )}
                            </div>
                            
                            <button 
                              onClick={handlePlaceBid}
                              className="w-full bg-slate-900 border border-cyan-500/30 text-cyan-300 font-black text-[9px] uppercase py-2.5 rounded-xl hover:bg-slate-800 transition shadow-[0_0_10px_rgba(6,182,212,0.1)]"
                            >
                              Hacer Oferta (+0.01 ETH)
                            </button>
                          </div>
                        )}



                        {phoneTab === "chat" && (
                          <div className="flex flex-col h-full justify-between">
                            {/* Chat Messages */}
                            <div className="flex-1 v3-space-y-2 overflow-y-auto mb-2 pr-1 max-h-[160px] text-[8.5px] leading-tight text-left">
                              {phoneChatMessages.map((msg, idx) => (
                                <div 
                                  key={idx} 
                                  className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                                >
                                  <div className={`rounded-lg p-2 max-w-[85%] ${
                                    msg.sender === "user" 
                                      ? "bg-purple-600/35 border border-purple-500/20 text-white rounded-tr-none" 
                                      : "bg-slate-950/70 border border-white/5 text-amber-300 rounded-tl-none"
                                  }`}>
                                    {msg.sender === "bot" && (
                                      <span className="mb-1 block text-[6.5px] font-black uppercase tracking-wide text-cyan-400">
                                        {shortInvestorAiProvenanceLabel(msg.provenance)}
                                      </span>
                                    )}
                                    {msg.text}
                                  </div>
                                </div>
                              ))}
                              {phoneChatTyping && (
                                <div className="flex justify-start">
                                  <div className="rounded-lg p-2 bg-slate-950/70 border border-white/5 text-slate-500 rounded-tl-none animate-pulse">
                                    Verificando proveedor y modelo...
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            {/* Chat Prompts */}
                            <div className="flex flex-wrap gap-1 mb-2 pt-1 border-t border-white/5 justify-center">
                              {simData.chatPrompts.map((prompt, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => handleSendPhoneMessage(prompt.q)}
                                  className="text-[7.5px] bg-slate-950 border border-white/5 rounded px-1.5 py-0.5 text-slate-400 hover:text-white transition"
                                >
                                  {prompt.label}
                                </button>
                              ))}
                            </div>
                            
                            {/* Chat Input */}
                            <form 
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleSendPhoneMessage(phoneChatInput);
                              }}
                              className="flex gap-1 border-t border-white/5 pt-2"
                            >
                              <input
                                type="text"
                                value={phoneChatInput}
                                onChange={(e) => setPhoneChatInput(e.target.value)}
                                placeholder={
                                  selectedIndustry === "bodegas" ? "Preguntale al Sommelier..." :
                                  selectedIndustry === "botellas" ? "Preguntale sobre refill..." :
                                  selectedIndustry === "cosmetica" ? "Preguntale a Aura..." :
                                  selectedIndustry === "agro" ? "Preguntale al Inspector..." :
                                  selectedIndustry === "pharma" ? "Preguntale al Validador..." :
                                  "Preguntale al Coordinador..."
                                }
                                className="flex-1 bg-slate-950/80 border border-white/10 rounded-md px-2 py-1 text-[8.5px] text-white outline-hidden focus:border-cyan-500 transition-colors"
                              />
                              <button
                                type="submit"
                                className="bg-cyan-600 hover:bg-cyan-500 text-slate-950 rounded px-2 py-1 text-[8.5px] font-black uppercase transition-all"
                              >
                                Enviar
                              </button>
                            </form>
                          </div>
                        )}
                      </div>

                      {/* Sim Phone Tabs */}
                      <div className="grid grid-cols-5 gap-0.5 border-t border-white/10 pt-2 shrink-0">
                        {simData.tabLabels.map((label, lidx) => {
                          const tabIds = ["validate", "mint", "rewards", "market", "chat"] as const;
                          const tid = tabIds[lidx];
                          return (
                            <button
                              key={tid}
                              onClick={() => {
                                setPhoneTab(tid);
                                triggerNfcBeep();
                              }}
                              className={`text-[8.5px] font-black uppercase rounded py-1 transition ${
                                phoneTab === tid 
                                  ? "bg-cyan-500/20 text-cyan-300" 
                                  : "text-slate-500 hover:text-slate-355"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </motion.div>
            </div>

            {/* Action Buttons */}
            <div className="w-full grid grid-cols-2 gap-3 z-10">
              {simStep === "idle" ? (
                <Button
                  onClick={startTapSimulation}
                  variant="primary"
                  className="col-span-2 gap-2.5 text-xs py-3 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-black tracking-widest uppercase border border-cyan-400/30 shadow-[0_0_30px_rgba(6,182,212,0.25)] rounded-2xl"
                >
                  <Smartphone className="w-4 h-4 text-white" />
                  Simular NFC Tap
                </Button>
              ) : (
                <Button
                  onClick={resetSimulation}
                  variant="secondary"
                  className="col-span-2 gap-2 text-xs py-3 border border-white/10 text-slate-300 rounded-2xl"
                >
                  <RefreshCw className="w-4 h-4 text-slate-400" />
                  Reiniciar Simulador
                </Button>
              )}
            </div>

            {/* Sim Info Box */}
            <div className="w-full mt-4 p-4 rounded-2xl border border-white/5 bg-slate-900/30 text-[10px] text-slate-400 leading-relaxed v3-space-y-1.5 z-10">
              {simStep === "idle" && (
                <p>💡 <strong>Cómo probar:</strong> Haz clic en <strong>Simular NFC Tap</strong>. Observa el arco de traslación del móvil y escucha el \"bip\" dinámico al conectar.</p>
              )}
              {simStep === "active" && (
                <p>🚀 <strong>Interactúa:</strong> Navega por las pestañas del celular simulado en el centro. Intenta preparar una solicitud Polygon o reclamar beneficios en el club.</p>
              )}
            </div>

            {/* Responsive Mobile nexID AI Studio */}
            <AnimatePresence>
              {isMobile && simStep === "active" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.3 }}
                  className="w-full bg-slate-950/95 border border-white/10 rounded-2xl p-4 shadow-2xl mt-4 relative backdrop-blur-md min-h-[360px]"
                >
                  {renderAiStudio()}
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>
      </div>

      {/* Interactive ROI Calculator Section */}
      <RoiCalculator 
        selectedPreset={selectedIndustry}
        setSelectedPreset={applyIndustryPreset}
        volume={volume}
        setVolume={setVolume}
        fraudRate={fraudRate}
        setFraudRate={setFraudRate}
        retailPrice={retailPrice}
        setRetailPrice={setRetailPrice}
        selectedChipModel={selectedChipModel}
        setSelectedChipModel={setSelectedChipModel}
        chipCost={chipCost}
        setChipCost={setChipCost}
        resellPrice={resellPrice}
        setResellPrice={setResellPrice}
        businessProfile={businessProfile}
        setBusinessProfile={setBusinessProfile}
        exportRegion={exportRegion}
        setExportRegion={setExportRegion}
      />

      {/* Slide 6 VIP metal card parallax feature overlay (Premium aesthetic showcase & Innovar LATAM Ecosistema) */}
      <section className="rounded-3xl border border-white/10 bg-slate-950 p-8 lg:p-10 shadow-2xl relative overflow-hidden backdrop-blur-md v3-space-y-10">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full filter blur-[120px] pointer-events-none" />
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 v3-space-y-4">
            <span className="text-xs font-black uppercase tracking-[0.25em] text-cyan-400 block">Fidelización, Gamificación y Ecosistema Digital</span>
            <h2 className="text-2xl lg:text-3xl font-black text-white uppercase tracking-tight">Tarjeta VIP Gold: Fidelización Activa desde el Chip NFC</h2>
            
            <div className="v3-space-y-3 text-sm lg:text-base text-slate-300 leading-relaxed">
              <p>
                <strong>¿Para qué sirve esta tarjeta Gold digital?</strong> Si hoy vendés únicamente a través de Instagram, dependés de responder mensajes directos y de interacciones manuales. Al incorporar el chip NFC de nexID, cada botella se convierte en un punto de contacto automatizado.
              </p>
              <p>
                Al escanear el chip con su celular, el consumidor consulta evidencia del producto y activa su <strong>Pasaporte de Fidelidad</strong>. Suma puntos según política de la marca y sube de rango en la cava digital. Esto desbloquea beneficios exclusivos, catas privadas o prioridad en preventas de cosechas limitadas, creando un <strong>canal de recompra directa B2C medible</strong> sin depender de comisiones de distribuidores.
              </p>
              <p className="border-l-2 border-cyan-500/40 pl-3 italic text-slate-400 text-xs lg:text-sm">
                No vendés solo un producto físico; vendés una membresía y estatus dentro de tu comunidad.
              </p>
            </div>
            
            <div className="flex gap-4 pt-2">
              <div className="bg-slate-900/60 p-4 rounded-xl border border-white/10">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Rango en la Cava</span>
                <span className="text-base text-amber-400 font-black">Cofradía Activa</span>
              </div>
              <div className="bg-slate-900/60 p-4 rounded-xl border border-white/10">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Retención B2C</span>
                <span className="text-base text-purple-400 font-black">Recompra Medible</span>
              </div>
              <div className="bg-slate-900/60 p-4 rounded-xl border border-white/10">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Canal Directo</span>
                <span className="text-base text-cyan-400 font-black">Escaneo Directo</span>
              </div>
            </div>
          </div>

          {/* Interactive VIP metal card mockup */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center v3-space-y-4">
            <motion.div 
              whileHover={{ rotateY: 15, rotateX: -10 }}
              transition={{ type: "spring", stiffness: 150, damping: 15 }}
              className="w-[320px] h-[190px] rounded-2xl bg-gradient-to-br from-amber-300/35 via-amber-600/15 to-slate-900 border-2 border-amber-400/40 p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(251,191,36,0.15)] relative overflow-hidden group cursor-pointer"
            >
              {/* Card glossy shine */}
              <div className="absolute -inset-full bg-gradient-to-tr from-transparent via-white/[0.05] to-transparent group-hover:left-full duration-1000 transition-all pointer-events-none" />
              
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[8px] font-bold text-amber-300 uppercase tracking-widest block">NEXID PRESTIGE</span>
                  <span className="text-sm font-black text-white uppercase tracking-tight mt-1 block">VIP GOLD MEMBER</span>
                </div>
                <div className="w-8 h-8 rounded bg-gradient-to-tr from-amber-400 to-amber-200 border border-amber-300/30 flex items-center justify-center text-slate-950 font-black text-sm">
                  N
                </div>
              </div>

              <div className="flex justify-between items-end">
                <div className="v3-space-y-1">
                  <span className="text-[8px] text-slate-400 block uppercase">Cuenta demo</span>
                  <span className="text-xs text-white font-mono leading-none">DEMO-SIN-OWNER</span>
                </div>
                <span className="text-xs font-bold text-amber-400/90 tracking-wider">ESCENARIO DEMO</span>
              </div>
            </motion.div>
            <span className="text-xs text-slate-500 font-mono">Vista interactiva de la credencial digital del cliente</span>
          </div>
        </div>

        {/* Separator line */}
        <div className="h-px bg-white/10 w-full" />

        {/* Innovar LATAM ecosystem services section */}
        <div className="v3-space-y-6">
          <div className="v3-space-y-2">
            <span className="text-xs font-black uppercase tracking-[0.25em] text-cyan-400 block">Tu socio tecnológico estratégico</span>
            <h3 className="text-xl lg:text-2xl font-black text-white uppercase tracking-tight">Desarrollamos toda tu línea de valor digital</h3>
            <p className="text-sm lg:text-base text-slate-300 max-w-4xl">
              Para que tu chip NFC no sea una herramienta aislada en un negocio que solo tiene Instagram, desde <strong>Innovar LATAM</strong> creamos e integramos todo el ecosistema digital de tu marca. Conectamos el mundo físico del chip con plataformas de software robustas de primer nivel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Service 1 */}
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 hover:border-cyan-500/30 transition-all flex flex-col justify-between v3-space-y-4">
              <div className="v3-space-y-2">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
                  🛍️
                </div>
                <h4 className="text-sm lg:text-base font-bold text-white uppercase">Tienda Online Premium</h4>
                <p className="text-xs lg:text-sm text-slate-400 leading-relaxed">
                  Pasá de la venta manual en Instagram a un e-commerce autogestionado con catálogo inteligente. Integración directa de inventario de lotes protegidos por nexID.
                </p>
              </div>
              <a href="#ecommerce" className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 font-bold">
                Conocer Tiendas Intelitech &rarr;
              </a>
            </div>

            {/* Service 2 */}
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 hover:border-cyan-500/30 transition-all flex flex-col justify-between v3-space-y-4">
              <div className="v3-space-y-2">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
                  💬
                </div>
                <h4 className="text-sm lg:text-base font-bold text-white uppercase">WhatsApp Business Inteligente</h4>
                <p className="text-xs lg:text-sm text-slate-400 leading-relaxed">
                  Chatbot IA que automatiza la atención. Entiende consultas de clientes, toma y procesa pedidos directamente, deriva reclamos de envíos y responde preguntas frecuentes 24/7.
                </p>
              </div>
              <a href="#whatsapp" className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 font-bold">
                Ver Módulo Conversacional &rarr;
              </a>
            </div>

            {/* Service 3 */}
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 hover:border-cyan-500/30 transition-all flex flex-col justify-between v3-space-y-4">
              <div className="v3-space-y-2">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
                  💳
                </div>
                <h4 className="text-sm lg:text-base font-bold text-white uppercase">Cobros, Pagos y Señas</h4>
                <p className="text-xs lg:text-sm text-slate-400 leading-relaxed">
                  Sistema seguro de transacciones. Cobrá membresías recurrentes a tu club, permití señar botellas de cosechas exclusivas antes de embotellar, y enviá links de cobro automatizados.
                </p>
              </div>
              <a href="#pagos" className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 font-bold">
                Explorar Soluciones Financieras &rarr;
              </a>
            </div>

            {/* Service 4 */}
            <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 hover:border-cyan-500/30 transition-all flex flex-col justify-between v3-space-y-4">
              <div className="v3-space-y-2">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold">
                  🌐
                </div>
                <h4 className="text-sm lg:text-base font-bold text-white uppercase">Plataformas Web Integradas</h4>
                <p className="text-xs lg:text-sm text-slate-400 leading-relaxed">
                  Paneles interactivos para el consumidor final y tableros operativos de trazabilidad para tu equipo de logística. Tecnología robusta de Innovar LATAM.
                </p>
              </div>
              <a href="#plataformas" className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 font-bold">
                Ver Trazabilidad &rarr;
              </a>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
