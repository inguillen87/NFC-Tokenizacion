import test from "node:test";
import assert from "node:assert/strict";
import { tenantDisplayName, humanizeTenantSlug } from "../src/lib/tenant-display-name.ts";

test("muestra el nombre comercial de la empresa piloto en lugar del slug", () => {
  assert.equal(tenantDisplayName("demobodega"), "Bodega Balmec");
  assert.equal(tenantDisplayName("DemoBodega"), "Bodega Balmec");
  assert.equal(tenantDisplayName("bodega-balmec"), "Bodega Balmec");
});

test("sin empresa usa el texto alternativo", () => {
  assert.equal(tenantDisplayName(""), "Todas las empresas");
  assert.equal(tenantDisplayName(null, "Alcance global"), "Alcance global");
  assert.equal(tenantDisplayName("all", "todos"), "todos");
});

test("humaniza slugs desconocidos, con acentos incluidos", () => {
  assert.equal(tenantDisplayName("mi-bodega_andina"), "Mi Bodega Andina");
  assert.equal(humanizeTenantSlug("viñedos-únicos"), "Viñedos Únicos");
});

test("knownTenantName solo cambia identificadores conocidos", async () => {
  const { knownTenantName } = await import("../src/lib/tenant-display-name.ts");
  assert.equal(knownTenantName("demobodega"), "Bodega Balmec");
  assert.equal(knownTenantName("ACME s.a."), "ACME s.a.");
  assert.equal(knownTenantName(null), "");
});
