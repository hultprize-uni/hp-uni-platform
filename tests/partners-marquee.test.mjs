import assert from "node:assert/strict";
import test from "node:test";
import { MIN_CARDS_PER_HALF, repeatToFill, splitIntoRows } from "../lib/partners-marquee.ts";

test("splitIntoRows usa una sola fila con pocas entidades", () => {
  assert.deepEqual(splitIntoRows([]), []);
  assert.deepEqual(splitIntoRows([1, 2, 3]), [[1, 2, 3]]);
});

test("splitIntoRows alterna las entidades entre dos filas", () => {
  assert.deepEqual(splitIntoRows([1, 2, 3, 4, 5]), [
    [1, 3, 5],
    [2, 4],
  ]);
});

test("repeatToFill cubre el minimo sin alterar el orden", () => {
  const filled = repeatToFill(["a", "b", "c"]);
  assert.ok(filled.length >= MIN_CARDS_PER_HALF);
  assert.deepEqual(filled.slice(0, 4), ["a", "b", "c", "a"]);
  assert.deepEqual(repeatToFill([]), []);
});
