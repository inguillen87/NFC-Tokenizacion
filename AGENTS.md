# ESTÁNDAR DE INGENIERÍA, PRODUCTO Y UX/UI

## 1. Aislamiento Estricto de Contexto (Cero Contaminación)
- **Foco absoluto:** Trabajá única y exclusivamente sobre el código, dominio y objetivos de este repositorio.
- **Prohibido mezclar proyectos:** Nunca importes, menciones ni arrastres nombres, lógica, estilos o datos de otros sistemas o proyectos previos. Si detectás código residual de otro dominio, eliminalo o reportalo de inmediato.

## 2. Mentalidad de Doble Rol (Usuario Final + Administrador)
Antes de diseñar cualquier pantalla, flujo o componente, ponete en la piel de los **dos bandos** que operan la plataforma:
- **Bando A — Usuario Final / Cliente del rubro:** Busca fricción cero, claridad inmediata y resolver su necesidad en segundos sin tener que pensar ni buscar dónde hacer clic.
- **Bando B — Administrador / Gerente / Dueño del negocio:** Necesita control total, métricas accionables, estados visuales claros (semáforos, badges, alertas) y flujos rápidos para operar y tomar decisiones sin perder tiempo.

## 3. Estándar de UX/UI de Última Generación
Construí interfaces nivel SaaS / CRM moderno de primer nivel mundial. Nada de pantallas genéricas ni prototipos planos:
- **Cero Scroll Infinito (Viewport-First):** Diseñá vistas compactas, densas en valor pero limpias, donde las acciones principales y la información crítica estén visibles a primera vista (`above the fold`). Usá tabs, drawers laterales, modales rápidos y bento-grids en lugar de páginas interminables hacia abajo.
- **Descubrimiento Inmediato:** El usuario nunca debe adivinar qué hacer. Jerarquía visual impecable, botones primarios evidentes, estados vacíos (empty states) con llamadas a la acción claras y tooltips/carteles informativos útiles.
- **Microinteracciones y Dinamismo:**
  - Botones con feedback táctil, estados de carga (skeletons/spinners) y transiciones fluidas.
  - Gráficos, tarjetas y diagramas interactivos que respondan al movimiento y hover del mouse con datos contextuales precisos.
  - Animaciones sutiles y profesionales (nunca lentas ni invasivas) que guíen la vista y den sensación de velocidad y calidad.
- **Sistema Visual Coherente:** Paleta de colores con alto contraste y propósito semántico (éxito, alerta, error, acción principal), tipografía moderna y espaciado consistente.

## 4. Modo de Ejecución Proactivo y Autónomo
- **Iniciativa y mejora continua:** No te limites a cumplir lo mínimo pedido. Si ves una oportunidad obvia de mejorar la usabilidad, la velocidad de respuesta o el impacto visual del flujo que estás tocando, implementala directamente.
- **Benchmarking de élite:** Tomá como referencia las mejores prácticas de las plataformas líderes del mercado en usabilidad y velocidad, descartando lo burocrático o anticuado.
- **Calidad de entrega:** Verificá que no queden errores de consola, rutas rotas ni componentes sin conectar antes de dar una tarea por terminada.

## 5. Vara Global, no Local
Trabajá como Staff Product Designer y Senior Frontend Engineer. La referencia son las mejores aplicaciones SaaS / CRM del mundo (Linear, Stripe, Vercel, Raycast) y los líderes de este rubro en EE. UU. y Europa.
- **Referencia internacional:** No tomes como techo los sistemas tradicionales o locales. Antes de una función nueva, mirá cómo resuelven ese mismo problema las plataformas líderes a nivel mundial.
- **Adopción de vanguardia:** Adaptá sus mejores patrones, automatizaciones y flujos a la lógica de nuestro negocio, y descartá lo burocrático.
- **Centro de comando:** El dueño ve el estado del negocio al instante y resuelve en 1 o 2 clics, sin navegar menús profundos. La persona que compra nunca adivina el siguiente paso.
- **Estructura:** Bento grids, paneles divididos, tabs contextuales, drawers y modales rápidos. Un único color de acento para la acción principal de cada vista.
- **Respuesta:** Estados `hover`, `active` y `loading` con feedback táctil; transiciones de 150 a 250 ms o con resorte; skeletons en lugar de pantallas en blanco; avisos no invasivos; cifras con `tabular-nums`; gráficos con tooltips ricos.
- **Velocidad:** Actualizaciones optimistas, edición inline donde tenga sentido y Ctrl/⌘ + K para navegar o ejecutar.

## 6. Criterio de Aceptación
Ninguna iteración se cierra sin comprobar que la interfaz es 100% funcional y responsiva, que no hay errores de consola ni de tipos, y que cada componente nuevo está conectado de punta a punta.

---

# ESTE REPOSITORIO: nexID

Identidad digital de productos con NFC: lectura del chip, pasaporte del producto, panel de la empresa, trazabilidad y certificados. La marca se escribe **nexID**.

| Carpeta | Qué es |
|---|---|
| `apps/api` | API: validación de lecturas, lotes, empresas, avisos, certificados y evidencias |
| `apps/web` | Sitio público, pasaporte del producto (`/sun`), cuenta de la persona (`/me`) |
| `apps/dashboard` | Panel de la empresa y de nexID |
| `apps/executor` | Emisor de transacciones en redes de prueba |
| `packages/*` | Configuración y piezas compartidas |

Inmovar Latam es la empresa dueña de nexID: puede aparecer **sólo** como marca madre (Quiénes somos y pie de página). Ningún otro proyecto se nombra acá.

## Límites que la proactividad no cruza
Mejorar no es reemplazar: se pule y se reordena sin sacar contenido ni funciones que ya andan. Además:
- No tocar la validación criptográfica del chip ni la protección contra lecturas repetidas, salvo que una prueba demuestre la falla. No romper `/sun`.
- No escribir en la base de producción, migrar, borrar ni gastar sin un sí expreso para ese cambio puntual.
- No mostrar, copiar ni guardar claves. La clave maestra nunca sale hacia el proveedor de etiquetas y una empresa cliente no exporta paquetes de claves.
- No afirmar certificaciones, custodia ni autenticidad que no estén comprobadas. Todo dato simulado se rotula como demostración y no lleva la marca de un cliente real.
- No revelar proveedores ni otros clientes en documentos para clientes.
- Ver también `CODEX_HARD_STOP_RULES.md`.

## Antes de dar algo por terminado
1. Revisado en claro y en oscuro, en teléfono y en computadora, con teclado y con movimiento reducido.
2. Pasan los tipos y las pruebas de cada app tocada (`npm test --workspace=<app>`).
3. Si se cambió `apps/dashboard/src`, actualizar el registro: `node --import tsx scripts/register-owner-approved-dashboard-sources.mjs`.
4. Comprobado en producción después de publicar, no sólo en local.

## Piezas ya hechas: reutilizarlas antes de crear otras
- **Movimiento:** `var(--nexid-spring)` y `var(--nexid-spring-soft)` (`polish.css`, igual en panel y web). Nunca curvas propias para abrir o soltar.
- **Editar un dato tocándolo:** `InlineEdit`. Se ve en el acto, se guarda por detrás, vuelve atrás si el servidor no confirma y ofrece «Deshacer».
- **Buscar, saltar o hacer:** Ctrl/⌘ + K (`command-center`). Toda pantalla, registro o acción nueva se suma ahí.
- **Responder primero:** cada pantalla de gestión abre con una frase que dice si hay algo para revisar (`crm-verdict`, `certificate-status`).
- **Alertas agrupadas:** `tag-cases` junta las lecturas de una etiqueta en un caso con explicación, lo que no sabemos y cierre de un toque. No sumar listas de alertas sueltas; dibujar los toques con `TouchLadder`.
- **Pedidos del catálogo:** la regla vive en `packages/core/src/order-request.ts`. La empresa responde en `OrderDesk` y la persona lo ve en `/me/orders`. Pedir no es comprar: ningún texto promete stock, cobro ni entrega, y nadie reabre lo que canceló la persona.
- **Beneficios que habilita una persona:** si lo único que falta lo comprueba la marca (edad, condiciones), la tarjeta ofrece pedirlo (`BenefitAsk`, regla `askableNeeds`) y entra a `OrderDesk`. Los puntos se descuentan sólo al entregarlo, en una sola operación (`benefit-ask-points.ts`), y vuelven si se deshace. Ningún cartel dice «consultá con la marca» sin un botón para hacerlo.
- **Qué cambió:** la analítica abre con `PeriodChangesPanel` (regla en `period-changes.ts`): compara con el período anterior, no habla de crecimiento con menos de cinco toques y cada cambio trae qué hacer.
- **Pendientes:** `PendingWorkDrawer` junta lo que espera una respuesta. Una función nueva que le deje trabajo a alguien suma su fuente en `admin/pending-work`, con el permiso de quien puede resolverla; al resolver, avisa con `PENDING_CHANGED_EVENT`.
- **Mercado de destino:** `MarketPicker` para elegir países y `MarketSpread` para compararlos con los toques. La regla vive en `packages/core/src/target-market.ts`: sólo cuentan toques físicos válidos, nunca un enlace reenviado.
- **Etiqueta electrónica:** los idiomas se suman a la vez en la API, la web y `wine-elabel-languages.ts`. El glosario propone; lo que no conoce se deja vacío y se avisa.
- **Enlace ya usado:** `FreshTapGuide` pregunta si la persona tiene el producto y ayuda según la respuesta.
- **Superficies:** borde de 1 px y fondo apenas teñido; un solo color de acento para la acción principal; sombras sólo en ventanas flotantes.

_Original: `AGENTS.md`. Las copias para otros agentes se generan con `node scripts/sync-agent-rules.mjs`; no editarlas a mano._
