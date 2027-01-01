import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { isSpentReward, rewardProgress, usefulnessRank } from "../src/app/me/_components/consumer-reward-progress.ts";

const reward = (patch = {}) => ({ key: "k", id: "r", title: "Cata", tenant: "demo", brand: "Demo", program: "Club", programBalance: 300, description: null, cost: 800, hasClaim: false, state: "reported", code: null, expiresAt: null, ...patch });

test("el avance usa sólo saldo y costo informados", () => {
  assert.deepEqual(rewardProgress(reward()), { percent: 37, missing: 500 });
  assert.deepEqual(rewardProgress(reward({ cost: 120 })), { percent: 100, missing: 0 });
  assert.equal(rewardProgress(reward({ programBalance: null })), null);
  assert.equal(rewardProgress(reward({ cost: null })), null);
  assert.equal(rewardProgress(reward({ cost: 0 })), null);
  assert.equal(rewardProgress(reward({ hasClaim: true, state: "claimed" })), null);
});

test("sólo se pliegan los vouchers que ya no sirven", () => {
  assert.equal(isSpentReward(reward({ hasClaim: true, state: "claimed" })), false);
  for (const state of ["redeemed", "expired", "cancelled"]) assert.equal(isSpentReward(reward({ hasClaim: true, state })), true);
  assert.equal(isSpentReward(reward({ state: "expired" })), false);
  assert.ok(usefulnessRank(reward({ hasClaim: true, state: "claimed" })) < usefulnessRank(reward()));
});

test("buscar o filtrar el catálogo nunca esconde resultados", async () => {
  const source = await readFile(new URL("../src/app/me/marketplace/marketplace-grid-client.tsx", import.meta.url), "utf8");
  assert.match(source, /data-collapsed=\{!showAll && !query && kind === "all"/);
});
