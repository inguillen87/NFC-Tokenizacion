import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../src/${path}`, import.meta.url), "utf8");
const FIXED_DARK = [
  ["app/s/[token]/layout.tsx", "app/s/[token]/page.tsx", "bg-[#030712]"],
  ["app/r/[token]/layout.tsx", "app/r/[token]/page.tsx", "bg-[#030712]"],
  ["app/certificado/[eventId]/layout.tsx", "app/certificado/[eventId]/page.tsx", "bg-[#070b14]"],
];

test("pase, voucher y certificado se ven igual con el tema claro: usan siempre el tema oscuro", async () => {
  for (const [layoutPath, pagePath, background] of FIXED_DARK) {
    const [layout, page] = await Promise.all([read(layoutPath), read(pagePath)]);
    // La página pinta un fondo oscuro fijo; sin esto, el tema claro dejaba texto oscuro sobre ese fondo.
    assert.ok(page.includes(background), `${pagePath} tiene fondo oscuro propio`);
    assert.match(layout, /import \{ AlwaysDarkSurface \} from "\.\.\/\.\.\/\.\.\/components\/always-dark-surface";/, layoutPath);
    assert.match(layout, /return <><AlwaysDarkSurface \/>\{children\}<\/>;/, layoutPath);
    assert.match(layout, /export const metadata = privateSurfaceMetadata;/, `${layoutPath} sigue sin indexarse`);
  }
});

test("el tema oscuro fijo no cambia la preferencia guardada y se revierte al salir", async () => {
  const source = await read("components/always-dark-surface.tsx");
  assert.match(source, /^"use client";/);
  // Antes de pintar (HTML del servidor) y al navegar dentro del sitio.
  assert.match(source, /ALWAYS_DARK_EARLY_SCRIPT =\n  '\(function\(\)\{var r=document\.documentElement;r\.classList\.remove\("theme-light"\);r\.setAttribute\("data-theme","dark"\);\}\)\(\);'/);
  assert.match(source, /<script dangerouslySetInnerHTML=\{\{ __html: ALWAYS_DARK_EARLY_SCRIPT \}\} \/>/);
  assert.match(source, /root\.classList\.remove\("theme-light"\);\n    root\.setAttribute\("data-theme", "dark"\);/);
  // Al salir vuelve lo que la persona eligió, leído de sus cookies.
  assert.match(source, /resolveThemePreference\(readCookie\("theme"\), readCookie\(THEME_PREFERENCE_VERSION_COOKIE\)\)/);
  assert.match(source, /root\.classList\.toggle\("theme-light", preferred === "light"\);\n      root\.setAttribute\("data-theme", preferred\);/);
  // Solo lee: nunca escribe la preferencia.
  assert.doesNotMatch(source.replace(/^\s*\/\/.*$/gm, ""), /document\.cookie\s*=|localStorage|sessionStorage|applyTheme/);
});

test("el script temprano hace exactamente lo que dice", async () => {
  const source = await read("components/always-dark-surface.tsx");
  const script = source.match(/ALWAYS_DARK_EARLY_SCRIPT =\n  '([^']+)';/)[1];
  const classes = new Set(["fuente", "theme-light"]);
  const attributes = new Map([["data-theme", "light"]]);
  const document = { documentElement: { classList: { remove: (name) => classes.delete(name) }, setAttribute: (name, value) => attributes.set(name, value) } };
  new Function("document", script)(document);
  assert.deepEqual([...classes], ["fuente"]);
  assert.equal(attributes.get("data-theme"), "dark");
});
