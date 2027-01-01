import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { filterOffers, groupOffers, offerBucket } from "../src/lib/offer-board.ts";

const offer = (id, title, status, extra = {}) => ({ id, title, description: "", product: "Malbec", audience: "Club", kind: "Puntos", status, statusLabel: status, ...extra });

test("las ofertas idénticas se agrupan y las activas van primero", () => {
  const groups = groupOffers([offer("1", "Cata", "draft"), offer("2", "Cata", "draft"), offer("3", "Cata", "active"), offer("4", "Cata", "draft", { product: "Syrah" })]);
  assert.deepEqual(groups.map((item) => [item.id, item.copies]), [["3", 1], ["1", 2], ["4", 1]]);
});

test("el filtro combina estado y búsqueda sin acentos", () => {
  const groups = groupOffers([offer("1", "Degustación", "active"), offer("2", "Caja", "paused")]);
  assert.deepEqual(filterOffers(groups, "all", "degustacion").map((item) => item.id), ["1"]);
  assert.deepEqual(filterOffers(groups, "other", "").map((item) => item.id), ["2"]);
  assert.equal(offerBucket("Draft"), "draft");
});

test("una consulta fallida no se presenta como falta de ofertas", async () => {
  const page = await readFile(new URL("../src/app/(app)/consumer-network/offers/page.tsx", import.meta.url), "utf8");
  assert.match(page, /if \(!response\.ok\) return null;/);
  assert.match(page, /fetchedOffers === null/);
  assert.doesNotMatch(page, /return \[\];/);
});
