"use client";

import { useEffect, useLayoutEffect } from "react";
import { resolveThemePreference, THEME_PREFERENCE_VERSION_COOKIE } from "@product/ui/theme-preference";

// El pase, el voucher y el certificado tienen un diseño propio sobre fondo oscuro. Con el tema claro del sitio,
// las reglas que aclaran textos y tarjetas dejaban el contenido ilegible (texto oscuro sobre fondo oscuro).
// Mientras una de estas pantallas está abierta, el documento usa el tema oscuro; al salir vuelve la preferencia
// guardada de la persona. No escribe cookies ni localStorage: no cambia lo que eligió.
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Corre apenas el navegador lee el HTML del servidor, antes de pintar el contenido. */
export const ALWAYS_DARK_EARLY_SCRIPT =
  '(function(){var r=document.documentElement;r.classList.remove("theme-light");r.setAttribute("data-theme","dark");})();';

function readCookie(name: string) {
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : undefined;
}

export function AlwaysDarkSurface() {
  useBrowserLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.remove("theme-light");
    root.setAttribute("data-theme", "dark");
    return () => {
      const preferred = resolveThemePreference(readCookie("theme"), readCookie(THEME_PREFERENCE_VERSION_COOKIE));
      root.classList.toggle("theme-light", preferred === "light");
      root.setAttribute("data-theme", preferred);
    };
  }, []);

  return <script dangerouslySetInnerHTML={{ __html: ALWAYS_DARK_EARLY_SCRIPT }} />;
}
