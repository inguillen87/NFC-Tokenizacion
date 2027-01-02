"use client";

import { useEffect, useState } from "react";
import {
  THEME_PREFERENCE_VERSION,
  THEME_PREFERENCE_VERSION_COOKIE,
  THEME_PREFERENCE_VERSION_STORAGE,
  themeCookieDomainForHostname,
  type Theme,
} from "./theme-preference";

export type { Theme } from "./theme-preference";

const THEME_EVENT = "nexid:theme";

const themeCopy = {
  "es-AR": { dark: "Oscuro", light: "Claro", toDark: "Cambiar a modo oscuro", toLight: "Cambiar a modo claro" },
  "pt-BR": { dark: "Escuro", light: "Claro", toDark: "Mudar para o modo escuro", toLight: "Mudar para o modo claro" },
  en: { dark: "Dark", light: "Light", toDark: "Switch to dark mode", toLight: "Switch to light mode" },
} as const;

const browserThemeColors: Record<Theme, string> = {
  light: "#ffffff",
  dark: "#020617",
};

function syncBrowserThemeColor(theme: Theme) {
  const color = browserThemeColors[theme];
  const existing = Array.from(document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
  const metas = existing.length ? existing : [document.head.appendChild(document.createElement("meta"))];

  metas.forEach((meta) => {
    meta.name = "theme-color";
    meta.content = color;
    meta.removeAttribute("media");
  });
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.classList.toggle("theme-light", theme === "light");
  document.documentElement.style.colorScheme = theme;
  syncBrowserThemeColor(theme);
  try {
    // Hay más de un botón de tema a la vez (encabezado, menú, buscador): todos tienen que mostrar el mismo.
    window.dispatchEvent(new Event(THEME_EVENT));
  } catch {
    // El tema ya quedó aplicado; avisarles a los demás botones es accesorio.
  }

  try {
    localStorage.setItem(THEME_PREFERENCE_VERSION_STORAGE, THEME_PREFERENCE_VERSION);
    localStorage.setItem("theme", theme);
  } catch {
    // ignore
  }

  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    const cookieBase = `path=/; SameSite=Lax${secure}`;
    const persistentCookie = `${cookieBase}; max-age=31536000`;
    const domain = themeCookieDomainForHostname(window.location.hostname);

    if (domain) {
      // Remove the old host-only values before persisting one shared value for apex + www.
      document.cookie = `theme=; ${cookieBase}; max-age=0`;
      document.cookie = `${THEME_PREFERENCE_VERSION_COOKIE}=; ${cookieBase}; max-age=0`;
      document.cookie = `theme=${theme}; ${persistentCookie}; domain=${domain}`;
      document.cookie = `${THEME_PREFERENCE_VERSION_COOKIE}=${THEME_PREFERENCE_VERSION}; ${persistentCookie}; domain=${domain}`;
    } else {
      document.cookie = `theme=${theme}; ${persistentCookie}`;
      document.cookie = `${THEME_PREFERENCE_VERSION_COOKIE}=${THEME_PREFERENCE_VERSION}; ${persistentCookie}`;
    }
  } catch {
    // ignore
  }
}

function readTheme(): Theme {
  const serverTheme = document.documentElement.getAttribute("data-theme");
  if (serverTheme === "light" || serverTheme === "dark") return serverTheme;

  try {
    const version = localStorage.getItem(THEME_PREFERENCE_VERSION_STORAGE);
    const saved = localStorage.getItem("theme");
    if (version === THEME_PREFERENCE_VERSION && (saved === "dark" || saved === "light")) return saved;
  } catch {
    // ignore
  }

  return "light";
}

export function ThemeToggle({ initialTheme = "light", locale = "en", waitForClientReady = false, appearanceClass }: { initialTheme?: Theme; locale?: string; waitForClientReady?: boolean; appearanceClass?: string }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [clientReady, setClientReady] = useState(false);

  useEffect(() => {
    const initial = readTheme();
    setTheme(initial);
    applyTheme(initial);
    setClientReady(true);

    const onStorage = (event: StorageEvent) => {
      if (event.key !== "theme") return;
      if (event.newValue !== "dark" && event.newValue !== "light") return;
      if (localStorage.getItem(THEME_PREFERENCE_VERSION_STORAGE) !== THEME_PREFERENCE_VERSION) return;
      setTheme(event.newValue);
      applyTheme(event.newValue);
    };

    const onTheme = () => setTheme(readTheme());

    window.addEventListener("storage", onStorage);
    window.addEventListener(THEME_EVENT, onTheme);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener(THEME_EVENT, onTheme); };
  }, []);

  const nextTheme = theme === "dark" ? "light" : "dark";
  const copy = locale === "es-AR" ? themeCopy["es-AR"] : locale === "pt-BR" ? themeCopy["pt-BR"] : themeCopy.en;
  const label = theme === "dark" ? copy.dark : copy.light;
  const actionLabel = nextTheme === "dark" ? copy.toDark : copy.toLight;

  return (
    <button
      suppressHydrationWarning
      type="button"
      disabled={waitForClientReady && !clientReady}
      onClick={() => {
        // In ready-gated controls each activation follows the applied DOM theme,
        // including a second activation before React commits the first update.
        const currentTheme = waitForClientReady ? readTheme() : theme;
        const selectedTheme = waitForClientReady ? (currentTheme === "dark" ? "light" : "dark") : nextTheme;
        setTheme(selectedTheme);
        applyTheme(selectedTheme);
      }}
      className={appearanceClass ?? "theme-toggle inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-2 text-xs leading-4 font-semibold text-slate-200 transition hover:bg-white/10 focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-cyan-500/25"}
      aria-label={`${label}. ${actionLabel}`}
      title={actionLabel}
    >
      {appearanceClass ? <span aria-hidden>{theme === "dark" ? "☾" : "☀"}</span> : <span aria-hidden className={`theme-toggle__glyph theme-toggle__glyph--${theme}`} />}
      <span>{label}</span>
    </button>
  );
}
