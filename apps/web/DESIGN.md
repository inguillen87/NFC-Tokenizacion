# nexID · DESIGN.md

Guía visual de la web pública (`apps/web`). Es la referencia para cualquier persona o agente que cambie la interfaz: si algo nuevo no encaja acá, primero se discute y se actualiza este archivo.

## 1. Idea

nexID convierte un producto físico en un pasaporte digital verificable que se abre con un toque NFC. La interfaz escenifica ese toque: celular, producto, señal y pasaporte. Todo lo demás acompaña.

Principios:

- **Confianza antes que espectáculo.** Cada dato de muestra se rotula como muestra ("Experiencia NFC ilustrativa", "Datos de muestra"). Nada se presenta como certificado si no lo es.
- **Movimiento con propósito.** Se anima la señal, el toque y el cambio de estado; no se anima por decorar.
- **Mobile igual o mejor que escritorio.** Toda pieza nueva se revisa a 390 px antes de darla por terminada.
- **No parecer hecho con IA.** Sin rayas largas (—) en el texto corrido, sin frases genéricas, sin fotos de manos tocando productos.

## 2. Color

| Rol | Claro | Oscuro |
|---|---|---|
| Marca (`--nexid-brand`) | `#0a5c55` | `#2fe1c3` |
| Acento de texto (`--hero-accent`) | `#087f78` | `#2fe1c3` |
| Tinta (`--hero-ink`) | `#172f39` | `#f1f5f9` |
| Texto secundario (`--hero-muted`) | `#526772` | `#b6cbd7` |
| Fondo (`--hero-paper`) | `#f7faf9` | `#071419` aprox. |
| Línea (`--hero-line`) | `#dae7e7` | `rgb(255 255 255 / .1)` |
| Secundario de degradé | `#6d5df5` / `#8b5cf6` | igual |

- **CTA primario:** degradé teal sólido `linear-gradient(135deg, #076f69 0%, #08605f 52%, #0b5770 100%)`, texto blanco. Es el único estilo de botón primario del sitio (no usar cian `#22d3ee` como fondo de botón).
- **Positivo / negativo** en datos: verde `#22c55e`, rojo de la paleta existente. Nunca sólo color: siempre con texto.
- Los tokens viven en `src/styles/tokens.css`. No inventar hex nuevos si hay un token equivalente.

## 3. Tipografía

- **Instrument Sans** (400–600, variable, precargada) para todo; JetBrains Mono para datos técnicos (hashes, cadencias).
- **Títulos principales (`h1.brand-editorial-gradient` y hero):** peso 800, interletrado `-0.045em` a `-0.055em`, interlineado 1.03–1.06, `text-wrap: balance`. Un solo `h1` por página.
- **Eyebrow:** 0.7–0.75 rem, peso 700–900, `letter-spacing .12em`, mayúsculas, color de acento.
- **Cuerpo:** 1–1.05 rem, interlineado 1.6–1.8, ancho máximo ~60ch.
- Las marcas de clientes pueden traer su tipografía dentro del pasaporte (por ejemplo, serif en vinos); el marco de nexID no cambia.

## 4. Interacción (lenguaje de hover único)

| Elemento | En reposo | Hover / foco |
|---|---|---|
| CTA primario | degradé teal, sombra suave | sube 1–2 px, sombra más profunda, brillo que cruza; la flecha avanza 4 px |
| CTA secundario (botón) | borde de línea | sube 2 px, borde teal, sombra corta |
| Link de texto | subrayado tenue de 1.5–2 px | el subrayado de color se dibuja de izquierda a derecha (420 ms) |
| Tarjeta navegable | borde de línea | borde de acento, sube 2 px, spotlight que sigue al cursor (`data-spotlight`) |
| Control del header | borde | borde de acento |

- Ningún elemento interactivo queda sin cambio visible al pasar el puntero. "Sólo cambia el color del texto" no cuenta.
- Foco visible siempre: contorno de 3 px del acento con `outline-offset` 3–4 px.
- Áreas táctiles de al menos 24 px de alto (44 px en controles principales).

## 5. Movimiento

- **Duraciones:** 180–220 ms para estados; 420 ms para dibujos y entradas; curva `cubic-bezier(.2, .8, .2, 1)`.
- **Transiciones entre páginas:** View Transitions de React (`RouteViewTransition`). El header queda fijo; el contenido sale con fundido y entra subiendo.
- **Hero:** título y bajada se pintan desde el primer frame (sólo se desplazan); nada que afecte el LCP arranca en `opacity: 0` ni con blur.
- **Fondos (auroras):** degradados radiales sin `filter: blur` grande.
- **Animaciones infinitas:** toda sección con loops lleva `data-pause-offscreen`; se congelan fuera de pantalla y con la pestaña oculta (`OffscreenMotionPauser`).
- **`prefers-reduced-motion`:** sin desplazamientos ni loops; el logo queda quieto y nítido (sin órbitas ni barridos).

## 6. Accesibilidad

- El nombre accesible de cada control contiene su texto visible (WCAG 2.5.3). Para íconos o logos, texto visualmente oculto (`.srOnly`) en lugar de `aria-label` que no coincide.
- Skip link "Ir al contenido" como primer elemento enfocable.
- Imágenes con `width`/`height` (o `fill` con contenedor dimensionado). Imágenes decorativas con `alt=""`.
- Enlaces a otra pestaña con `rel="noopener noreferrer"`.

## 7. Rendimiento

- **CSS por ruta:** `globals.css` es la única hoja editable. `scripts/prepare-public-styles.mjs` genera una hoja por ruta con sólo las reglas cuyas clases aparecen en el código trazado de esa ruta (`ROUTE_STYLE_FOLDERS`). Una ruta nueva de marketing se agrega a esa lista y su `layout.tsx` importa `../generated/<ruta>-root.css`. Verificar con capturas antes/después.
- Clases armadas dinámicamente: usar el patrón `prefijo-${valor}` para que el trazado las conserve.
- Imágenes en WebP, ≤ 200 KB salvo excepciones justificadas; nunca PNG fotográficos de 800 KB.
- Experiencias pesadas y específicas (Valle Secreto, Agro, Syngenta) con `next/dynamic`.

## 8. Contenido

- Castellano rioplatense por defecto ("Probá", "Conocé"), con inglés y portugués equivalentes.
- La marca se escribe **nexID** (nunca "NexID" ni "Nexid").
- Números del simulador: mostrar primero el punto de equilibrio; el ROI es un dato, no un titular.
- Nada de afirmaciones de certificación, custodia física o "garantía" que la evidencia no respalde.
