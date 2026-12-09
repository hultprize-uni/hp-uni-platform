import test from "node:test";
import assert from "node:assert/strict";
import { isUniCode, validateLoginIdentifier } from "../lib/auth/validation.ts";

test("login accepts an email or a UNI code and rejects anything else", () => {
  assert.equal(isUniCode("20231234A"), true);
  assert.equal(isUniCode("2023123A"), false);
  assert.equal(isUniCode("20231234AB"), false);
  assert.deepEqual(validateLoginIdentifier("20231234a", "secret"), {});
  assert.deepEqual(validateLoginIdentifier("user@example.invalid", "x"), {});
  assert.ok(validateLoginIdentifier("", "x").email);
  assert.ok(validateLoginIdentifier("no-es-correo", "x").email);
  assert.ok(validateLoginIdentifier("20231234A", "").password);
});
