import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const configPaths = [
  "../../../vercel.json",
  "../vercel.json",
  "../../api/vercel.json",
  "../../dashboard/vercel.json",
];

test("Vercel Git deploys only main: production follows main, no other branch deploys", async () => {
  const configs = await Promise.all(configPaths.map(async (path) => ({
    path,
    value: JSON.parse(await readFile(new URL(path, import.meta.url), "utf8")),
  })));

  for (const config of configs) {
    assert.deepEqual(
      config.value?.git?.deploymentEnabled,
      { "**": false, main: true },
      `${config.path} must deploy main automatically and keep every other branch from creating deployments`,
    );
  }
});
