import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const MIGRATION = "20261130090000_0122_tag_read_role_defaults.sql";
const sql = await readFile(new URL(`../db/migrations/${MIGRATION}`, import.meta.url), "utf8");

test("0122 follows 0121 and is the only migration with its sequence number", async () => {
  const files = (await readdir(new URL("../db/migrations/", import.meta.url))).filter((f) => f.endsWith(".sql")).sort();
  assert.ok(files.includes("20260924163000_0121_support_ticket_status_type_compatibility.sql"));
  assert.equal(files.filter((f) => /_0122_/.test(f)).length, 1);
  assert.equal(files.at(-1), MIGRATION);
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
