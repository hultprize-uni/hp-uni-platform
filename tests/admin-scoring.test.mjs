import test from "node:test";
import assert from "node:assert/strict";
import { averageGrade, computeScoring, parseGrade } from "../lib/admin/scoring.ts";

const KEYS = ["a", "b", "c"];
const team = (id, a, b, c) => ({ id, name: `Equipo ${id}`, grades: { a, b, c } });

test("el promedio solo existe cuando todos los entregables tienen nota", () => {
  assert.equal(averageGrade({ a: 20, b: 15, c: 10 }, KEYS), 15);
  assert.equal(averageGrade({ a: 20, b: null, c: 10 }, KEYS), null);
  assert.equal(averageGrade({ a: 20, b: 15 }, KEYS), null);
  assert.equal(averageGrade({ a: 13, b: 14, c: 14 }, KEYS), 13.67);
  assert.equal(averageGrade({}, []), null);
});

test("el ranking ordena por promedio y deja al final a los equipos incompletos", () => {
  const scoring = computeScoring([team("1", 10, 10, 10), team("2", 18, 16, 14), team("3", null, 20, 20), team("4", 12, 12, 12)], KEYS, 2);
  assert.deepEqual(scoring.rows.map((row) => row.id), ["2", "4", "1", "3"]);
  assert.deepEqual(scoring.rows.map((row) => row.rank), [1, 2, 3, null]);
  assert.deepEqual(scoring.rows.map((row) => row.qualified), [true, true, false, false]);
  assert.equal(scoring.final, false);
  assert.equal(scoring.pendingCount, 1);
  assert.equal(scoring.qualifiedCount, 2);
});

test("el resultado es definitivo solo cuando todos los equipos están calificados", () => {
  assert.equal(computeScoring([team("1", 10, 10, 10), team("2", 12, 12, 12)], KEYS, 1).final, true);
  assert.equal(computeScoring([], KEYS, 1).final, false);
});

test("los equipos con el mismo promedio comparten posición y los del corte se marcan como empate", () => {
  const scoring = computeScoring([team("1", 16, 16, 16), team("2", 14, 14, 14), team("3", 14, 14, 14), team("4", 10, 10, 10)], KEYS, 2);
  assert.deepEqual(scoring.rows.map((row) => row.rank), [1, 2, 2, 4]);
  assert.equal(scoring.qualifiedCount, 3);
  assert.equal(scoring.tieAtCutoff, true);
  assert.deepEqual(scoring.rows.map((row) => row.tiedAtCutoff), [false, true, true, false]);
});

test("sin empate en el corte no se marca ninguna advertencia", () => {
  const scoring = computeScoring([team("1", 16, 16, 16), team("2", 14, 14, 14), team("3", 10, 10, 10)], KEYS, 2);
  assert.equal(scoring.tieAtCutoff, false);
  assert.equal(scoring.qualifiedCount, 2);
});

test("menos equipos que cupos: todos los completos clasifican", () => {
  const scoring = computeScoring([team("1", 5, 5, 5), team("2", 4, 4, 4)], KEYS, 24);
  assert.equal(scoring.qualifiedCount, 2);
  assert.equal(scoring.tieAtCutoff, false);
});

test("parseGrade acepta de 0 a 20 con una cifra decimal y el vacío quita la nota", () => {
  assert.deepEqual(parseGrade("15"), { ok: true, value: 15 });
  assert.deepEqual(parseGrade("15,5"), { ok: true, value: 15.5 });
  assert.deepEqual(parseGrade("0"), { ok: true, value: 0 });
  assert.deepEqual(parseGrade("20"), { ok: true, value: 20 });
  assert.deepEqual(parseGrade("  "), { ok: true, value: null });
  assert.deepEqual(parseGrade(null), { ok: true, value: null });
  assert.deepEqual(parseGrade("12.34"), { ok: true, value: 12.3 });
  assert.equal(parseGrade("21").ok, false);
  assert.equal(parseGrade("-1").ok, false);
  assert.equal(parseGrade("abc").ok, false);
  assert.equal(parseGrade(Number.NaN).ok, false);
});

test("a igual promedio decide la nota del último entregable", () => {
  const scoring = computeScoring([team("1", 16, 14, 12), team("2", 12, 14, 16)], KEYS, 1);
  assert.deepEqual(scoring.rows.map((row) => row.id), ["2", "1"]);
  assert.deepEqual(scoring.rows.map((row) => row.rank), [1, 2]);
  assert.equal(scoring.tieAtCutoff, false);
  assert.equal(scoring.qualifiedCount, 1);
});

test("a igual promedio y nota decide quién subió antes el último entregable", () => {
  const late = { ...team("1", 14, 14, 14), submittedAt: "2027-01-22T18:00:00Z" };
  const early = { ...team("2", 14, 14, 14), submittedAt: "2027-01-22T09:00:00Z" };
  const scoring = computeScoring([late, early], KEYS, 1);
  assert.deepEqual(scoring.rows.map((row) => row.id), ["2", "1"]);
  assert.deepEqual(scoring.rows.map((row) => row.qualified), [true, false]);
});
