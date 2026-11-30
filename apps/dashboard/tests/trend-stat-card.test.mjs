import test from "node:test";
import assert from "node:assert/strict";
import { compareLastWeek } from "../src/components/trend-stat-card.tsx";

test("week comparison needs 14 days of data and never invents a trend", () => {
  assert.equal(compareLastWeek([]), null);
  assert.equal(compareLastWeek(Array(13).fill(5)), null);
});

test("week comparison compares the last 7 days with the previous 7", () => {
  const series = [...Array(7).fill(10), ...Array(7).fill(15)];
  const result = compareLastWeek(series);
  assert.equal(result.previous, 70);
  assert.equal(result.current, 105);
  assert.equal(Math.round(result.change), 50);
});

test("a previous week with zero activity is reported as new, not as an infinite percentage", () => {
  const result = compareLastWeek([...Array(7).fill(0), ...Array(7).fill(2)]);
  assert.equal(result.change, null);
  assert.equal(result.isNew, true);
  assert.equal(compareLastWeek(Array(14).fill(0)).isNew, false);
});
