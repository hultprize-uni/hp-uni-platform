import test from "node:test";
import assert from "node:assert/strict";
import { canAdmit, canTransition, parseTeamKind, parseTeamStatus, searchTerms, temporaryPassword } from "../lib/admin/team-review.ts";

test("status parsing is exact and fails closed", () => {
  assert.equal(parseTeamStatus("ACEPTADA"), "ACEPTADA");
  for (const value of ["aceptada", "", null, undefined, 1, {}, "ADMIN"]) assert.equal(parseTeamStatus(value), null);
});

test("a rejection can always be reversed and no-op transitions are not transitions", () => {
  assert.equal(canTransition("PENDIENTE", "ACEPTADA"), true);
  assert.equal(canTransition("PENDIENTE", "RECHAZADA"), true);
  assert.equal(canTransition("RECHAZADA", "ACEPTADA"), true);
  assert.equal(canTransition("ACEPTADA", "RECHAZADA"), true);
  assert.equal(canTransition("ACEPTADA", "ACEPTADA"), false);
  assert.equal(canTransition("RECHAZADA", "RECHAZADA"), false);
});

test("search terms are trimmed, lowercased, deduplicated and capped", () => {
  assert.deepEqual(searchTerms("  Ana   ANA  perez "), ["ana", "perez"]);
  assert.deepEqual(searchTerms(""), []);
  assert.deepEqual(searchTerms(undefined), []);
  assert.equal(searchTerms("a b c d e f g h").length, 5);
  assert.equal(searchTerms("x".repeat(500))[0].length, 60);
});

test("temporary passwords have the requested length and avoid ambiguous characters", () => {
  const password = temporaryPassword((max) => Math.floor(Math.random() * max));
  assert.equal(password.length, 12);
  assert.match(password, /^[A-HJ-NP-Za-km-z2-9]+$/);
  assert.equal(temporaryPassword(() => 0, 4), "AAAA");
});

test("kind parsing accepts only the known values", () => {
  assert.equal(parseTeamKind("equipos"), "equipos");
  assert.equal(parseTeamKind("individuales"), "individuales");
  for (const value of ["Equipos", "", null, undefined, 1, "todos"]) assert.equal(parseTeamKind(value), null);
});

test("a team needs at least two members to be admitted", () => {
  assert.equal(canAdmit(0), false);
  assert.equal(canAdmit(1), false);
  assert.equal(canAdmit(2), true);
  assert.equal(canAdmit(4), true);
});
