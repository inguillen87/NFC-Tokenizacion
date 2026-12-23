import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const MIGRATION = "20261130090000_0122_tag_read_role_defaults.sql";
const sql = await readFile(new URL(`../db/migrations/${MIGRATION}`, import.meta.url), "utf8");

test("0122 follows 0121 and is the only migration with its sequence number", async () => {
  const files = (await readdir(new URL("../db/migrations/", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();
  assert.ok(files.includes("20260924163000_0121_support_ticket_status_type_compatibility.sql"));
  assert.equal(files.filter((f) => /_0122_/.test(f)).length, 1);
  assert.ok(files.indexOf(MIGRATION) > files.indexOf("20260924163000_0121_support_ticket_status_type_compatibility.sql"));
});

test("0123 adds read-only tenant defaults without vault access and is the latest", async () => {
  const name = "20261130100000_0123_tenant_read_role_defaults.sql";
  const files = (await readdir(new URL("../db/migrations/", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();
  assert.ok(files.indexOf(name) > files.indexOf(MIGRATION));
  const body = (await readFile(new URL(`../db/migrations/${name}`, import.meta.url), "utf8")).replace(/^--.*$/gm, "");
  for (const permission of ["incidents:read", "tokenization:read", "batches:read", "logistics:read"]) assert.match(body, new RegExp(permission));
  assert.doesNotMatch(body, /:write'|keys|supplier_pack|super_admin|viewer|INSERT INTO|DELETE FROM/i);
  assert.match(body, /tenant_read_role_defaults_unexpected_vault_read/);
  assert.match(body, /NOT \(profile\.default_permissions \? desired\.permission\)/);
});

test("0122 grants read-only tags:read to the tenant operating roles only", () => {
  assert.match(sql, /default_permissions \|\| '\["tags:read"\]'::jsonb/);
  assert.match(sql, /WHERE code IN \('tenant_owner', 'tenant_admin', 'operations_manager'\)\n  AND NOT \(default_permissions \? 'tags:read'\)/);
  assert.doesNotMatch(sql.replace(/^--.*$/gm, ""), /'\["tags:write"\]'|super_admin|viewer|reseller|api_integration/);
});

test("0122 keeps per-user grants untouched and verifies its postconditions", () => {
  const body = sql.replace(/^--.*$/gm, "");
  assert.doesNotMatch(body, /admin_user_permissions|tenant_memberships|INSERT INTO|DELETE FROM/i);
  assert.match(body, /tag_read_role_defaults_requires_0096/);
  assert.match(body, /tag_read_role_defaults_not_applied/);
  assert.match(body, /tag_read_role_defaults_unexpected_tag_write/);
});

test("0124 only adds schema: no drops, renames, deletes or data rewrites, and later migrations only come after it", async () => {
  const name = "20261130110000_0124_production_schema_catch_up.sql";
  const files = (await readdir(new URL("../db/migrations/", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();
  assert.ok(files.includes(name));
  assert.ok(files.slice(files.indexOf(name) + 1).every((f) => Number(f.match(/_(\d{4})_/)?.[1]) > 124));
  const body = (await readFile(new URL(`../db/migrations/${name}`, import.meta.url), "utf8")).replace(/^--.*$/gm, "");
  assert.doesNotMatch(body, /\bDROP\b|\bRENAME\b|DELETE FROM|TRUNCATE|UPDATE public\.|ALTER COLUMN/i);
  assert.match(body, /ADD COLUMN IF NOT EXISTS product_id text/);
  assert.match(body, /CREATE TABLE IF NOT EXISTS public\.experiences/);
  assert.match(body, /schema_catch_up_columns_missing/);
  assert.match(body, /schema_catch_up_base_tables_missing/);
});
