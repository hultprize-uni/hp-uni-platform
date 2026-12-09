import test from "node:test";
import assert from "node:assert/strict";
import { evaluateGoogleUser, isInstitutionalEmail, parseGoogleResult } from "../lib/auth/google.ts";

const admin = { role: "ADMIN" };

test("solo reconoce correos del dominio institucional exacto", () => {
  assert.equal(isInstitutionalEmail("persona@uni.pe"), true);
  assert.equal(isInstitutionalEmail(" Persona@UNI.PE "), true);
  for (const email of ["persona@gmail.com", "persona@uni.pe.evil.com", "persona@sub.uni.pe", "persona@evil-uni.pe", "a@uni.pe@evil.com", "@uni.pe", "", null, undefined])
    assert.equal(isInstitutionalEmail(email), false, String(email));
});

test("solo la directiva con correo institucional entra con Google", () => {
  assert.equal(evaluateGoogleUser({ email: "persona@uni.pe", app_metadata: admin }), "ok");
  assert.equal(evaluateGoogleUser({ email: "persona@gmail.com", app_metadata: admin }), "domain");
  assert.equal(evaluateGoogleUser({ email: "persona@uni.pe", app_metadata: { role: "POSTULANTE" } }), "unauthorized");
  assert.equal(evaluateGoogleUser({ email: "persona@uni.pe", app_metadata: { role: "JURADO" } }), "unauthorized");
  assert.equal(evaluateGoogleUser({ email: "persona@uni.pe", app_metadata: {} }), "unauthorized");
  assert.equal(evaluateGoogleUser({ email: "persona@uni.pe" }), "unauthorized");
});

test("un resultado desconocido se trata como fallo", () => {
  assert.equal(parseGoogleResult("ok"), "ok");
  assert.equal(parseGoogleResult("domain"), "domain");
  for (const value of ["toString", "otro", undefined, ["ok"]]) assert.equal(parseGoogleResult(value), "failed");
});
