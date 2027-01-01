import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { filterRewards } from "../src/lib/reward-filters.ts";

const items = [
  { title: "Degustación", code: "A", status: "active", stock_remaining: 0 },
  { title: "Visita", code: "B", status: "paused", stock_remaining: 4 },
  { title: "Café", code: "C", status: "active", stock_remaining: null },
];
const codes = (filter, query = "") => filterRewards(items, filter, query).map((item) => item.code);

test("los beneficios se filtran por estado, stock y texto sin acentos", () => {
  assert.deepEqual(codes("all"), ["A", "B", "C"]);
  assert.deepEqual(codes("active"), ["A", "C"]);
  assert.deepEqual(codes("inactive"), ["B"]);
  assert.deepEqual(codes("all", "cafe"), ["C"]);
});

test("un stock no informado no se cuenta como agotado", () => {
  assert.deepEqual(codes("soldout"), ["A"]);
});

test("abrir el editor desde otra sección de campañas lo deja a la vista", async () => {
  const source = await readFile(new URL("../src/app/(app)/loyalty/campaigns/loyalty-campaigns-client.tsx", import.meta.url), "utf8");
  assert.match(source, /setEditorTab\(next\); setZone\("campanas"\)/);
});

test("el CRM del cliente no muestra jerga técnica", async () => {
  const [page, live] = await Promise.all(["../src/app/(app)/consumer-network/overview/page.tsx", "../src/components/consumer-network-live-refresh.tsx"].map((path) => readFile(new URL(path, import.meta.url), "utf8")));
  assert.doesNotMatch(live, /"[^"\n]*(PostgreSQL|EventSource|por SSE|snapshot autorizado)[^"\n]*"/);
  assert.doesNotMatch(page, /operational_classified|Analytics command center|opt-in|writer actual|DEMO DATA/);
});
