import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { hasDueIotaEvidence, scheduleIotaEvidenceReconciliation } from "../src/lib/iota-evidence-drain.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const now = Date.parse("2027-01-01T20:00:00Z");

test("only an unfinished IOTA receipt whose turn has come asks for another check", () => {
  const row = (status, next_attempt_at = null, provider = "iota") => ({ provider, status, next_attempt_at });
  assert.equal(hasDueIotaEvidence([row("submitted", "2027-01-01T19:59:00Z")], now), true);
  assert.equal(hasDueIotaEvidence([row("pending")], now), true);
  assert.equal(hasDueIotaEvidence([row("reconciling", new Date(now - 1))], now), true);
  assert.equal(hasDueIotaEvidence([row("submitted", "2027-01-01T20:00:30Z")], now), false, "todavía no le toca");
  assert.equal(hasDueIotaEvidence([row("confirmed"), row("failed"), row("local", null, "none"), row("pending", null, "none")], now), false);
});

test("a submitted receipt is finished after the panel already answered, at most once a minute", async () => {
  const tasks = []; const schedule = (task) => tasks.push(task);
  const rows = [{ provider: "iota", status: "submitted", next_attempt_at: null }];
  let drained = 0; const drain = async () => { drained += 1; };
  const at = Date.now() + 120_000;
  assert.equal(await scheduleIotaEvidenceReconciliation([{ provider: "none", status: "local" }], { schedule, drain, now: at }), false);
  assert.equal(await scheduleIotaEvidenceReconciliation(rows, { schedule, drain, now: at }), true);
  assert.equal(drained, 0);
  await tasks[0]();
  assert.equal(drained, 1);
  assert.equal(await scheduleIotaEvidenceReconciliation(rows, { schedule, drain, now: Date.now() + 1_000 }), false);
});

test("the list checks permission before moving the queue", () => {
  const route = read("../src/app/admin/proof/anchors/route.ts");
  assert.ok(route.indexOf("scheduleIotaEvidenceReconciliation(rows)") > route.indexOf('checkAdminWithPermission(req, "proof:read")'));
});

test("0129 and 0130 only add what 0050/0051/0056 define and never switch IOTA on", () => {
  const strip = (sql) => sql.replace(/^--.*$/gm, "");
  const enumSql = strip(read("../db/migrations/20270101210000_0129_iota_anchor_status_catch_up.sql"));
  const identity = strip(read("../db/migrations/20270101210500_0130_iota_anchor_identity_catch_up.sql"));
  assert.match(enumSql, /ADD VALUE IF NOT EXISTS 'reconciling'/);
  assert.doesNotMatch(enumSql, /INDEX|INSERT|UPDATE|DELETE/i, "el valor nuevo no se puede usar en la misma transacción");
  assert.doesNotMatch(identity, /\bDROP\b|DELETE FROM|TRUNCATE|UPDATE public|INSERT INTO|ledger_providers/i);
  const original = read("../db/migrations/20260723193500_0051_iota_evidence_anchor_v2_writer.sql");
  for (const index of ["uq_evidence_anchors_iota_proof_id", "uq_evidence_anchors_idempotency_key", "uq_evidence_anchors_tx_hash", "idx_evidence_anchors_reconciliation"]) {
    const definition = (sql) => sql.match(new RegExp(`INDEX IF NOT EXISTS ${index}\\s+ON (?:public\\.)?evidence_anchors([\\s\\S]*?);`))?.[1].replace(/\s+/g, " ").trim();
    assert.ok(definition(original)); assert.equal(definition(identity), definition(original), index);
  }
  assert.match(identity, /iota_anchor_identity_duplicates_found/);
});

test("issuing on request does not depend on minting by itself on every tap", () => {
  const route = read("../src/app/admin/polygon/wallet/route.ts");
  assert.match(route, /: check\("auto_tokenize", "SUN auto tokenization", "warn"/);
  assert.doesNotMatch(route, /check\("auto_tokenize"[^\n]*"fail"/);
});
