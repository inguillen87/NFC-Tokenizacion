"use client"; // Los límites de error tienen que ser componentes de cliente.

import { useEffect } from "react";

/**
 * Último recurso: se muestra si falla el layout raíz. Arma su propio documento y no recibe los estilos globales,
 * por eso lleva estilos en línea y sigue el tema del sistema.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="es-AR">
      <head>
        <title>nexID · No se pudo mostrar la página</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <style>{`
          :root { color-scheme: light dark; --bg: #f8fbfd; --ink: #10233f; --muted: #4b5d73; --line: rgba(15,35,63,.16); --surface: #ffffff; --accent: #06726c; --accent-ink: #ffffff; }
          @media (prefers-color-scheme: dark) { :root { --bg: #030b17; --ink: #edf6ff; --muted: #b3c2d3; --line: rgba(255,255,255,.16); --surface: #081220; --accent: #2fe1c3; --accent-ink: #04221d; } }
          * { box-sizing: border-box; }
          body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 2rem 1.25rem; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; }
          main { width: min(34rem, 100%); padding: 2rem 1.5rem; border: 1px solid var(--line); border-radius: 1.5rem; background: var(--surface); text-align: center; }
          h1 { margin: 0; font-size: clamp(1.5rem, 5vw, 2rem); line-height: 1.15; }
          p { margin: .85rem 0 0; color: var(--muted); line-height: 1.6; }
          .actions { display: grid; gap: .65rem; margin-top: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); }
          button, a { display: inline-flex; align-items: center; justify-content: center; min-height: 3rem; padding: .7rem 1rem; border: 1px solid var(--line); border-radius: .95rem; background: transparent; color: var(--ink); font: inherit; font-weight: 800; text-decoration: none; cursor: pointer; }
          button { border-color: transparent; background: var(--accent); color: var(--accent-ink); }
          button:focus-visible, a:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
        `}</style>
      </head>
      <body>
        <main>
          <h1>Esta página no se pudo mostrar</h1>
          <p>Tuvimos un problema al cargarla. Probá de nuevo; si sigue igual, volvé al inicio.</p>
          <div className="actions">
            <button type="button" onClick={() => retry()}>
              Reintentar
            </button>
            <a href="/">Ir al inicio</a>
          </div>
        </main>
      </body>
    </html>
  );
}
