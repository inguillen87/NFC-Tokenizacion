import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import test from "node:test";
import { RECENT_IMPROVEMENTS, recentImprovements } from "../src/lib/recent-improvements.ts";

test("cada mejora anunciada lleva a una pantalla que existe, en los tres idiomas", async () => {
  for (const copy of Object.values(RECENT_IMPROVEMENTS)) {
    assert.equal(copy.items.length, 6);
    for (const item of copy.items) {
      assert.ok(item.title && item.text && item.action);
      await access(new URL(`../src/app/(app)${item.href}/page.tsx`, import.meta.url));
    }
  }
  assert.equal(recentImprovements("xx"), RECENT_IMPROVEMENTS["es-AR"]);
});
