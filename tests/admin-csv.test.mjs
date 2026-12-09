import test from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "../lib/admin/csv.ts";

test("el CSV escapa comas, comillas y saltos de línea", () => {
  const csv = toCsv(["Equipo", "Nota"], [['Agua "Viva", UNI', 15.5], ["Dos\nlíneas", null]]);
  assert.equal(csv, '\uFEFFEquipo,Nota\r\n"Agua ""Viva"", UNI",15.5\r\n"Dos\nlíneas",\r\n');
});

test("el CSV neutraliza los textos que una hoja de cálculo ejecutaría como fórmula", () => {
  const csv = toCsv(["Nombre"], [["=1+1"], ["+51 999"], ["-x"], ["@suma"]]);
  assert.deepEqual(csv.slice(1).trim().split("\r\n").slice(1), ["'=1+1", "'+51 999", "'-x", "'@suma"]);
});
