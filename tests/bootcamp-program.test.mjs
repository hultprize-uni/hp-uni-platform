import assert from "node:assert/strict";
import test from "node:test";
import { bootcampDetailsSchema, emptyBootcampDetails, getNextSession, storedBootcampDetailsSchema } from "../lib/cms/bootcamp.ts";

const base = { id: "3bf8b24f-cbc4-4a4e-bcf6-000000000001", module: "detecta", date: "2027-01-05", title: "Tema", description: "", speakers: "" };
const parse = (patch) => bootcampDetailsSchema.safeParse({ lumaUrl: "", sessions: [{ ...base, ...patch }] });

test("las sesiones guardadas sin los campos nuevos siguen siendo válidas", () => {
  const parsed = storedBootcampDetailsSchema.parse({ lumaUrl: "", sessions: [base] });
  assert.equal(parsed.sessions[0].place, "");
  assert.equal(parsed.sessions[0].speakerPhoto, "");
  assert.ok(bootcampDetailsSchema.safeParse(emptyBootcampDetails).success);
});

test("el horario exige formato de 24 horas y un fin posterior al inicio", () => {
  assert.ok(parse({ startTime: "19:00", endTime: "20:30" }).success);
  assert.ok(parse({ startTime: "19:00" }).success);
  assert.ok(!parse({ startTime: "25:00" }).success);
  assert.ok(!parse({ startTime: "20:00", endTime: "19:00" }).success);
  assert.ok(!parse({ endTime: "19:00" }).success);
});

test("la foto del ponente solo admite rutas públicas seguras", () => {
  assert.ok(parse({ speakerPhoto: "/fotos/a.webp" }).success);
  assert.ok(!parse({ speakerPhoto: "javascript:alert(1)" }).success);
});

test("getNextSession usa el día de Perú y termina con null", () => {
  const sessions = [
    { date: "2027-01-08", startTime: "" },
    { date: "2027-01-05", startTime: "19:00" },
  ];
  assert.equal(getNextSession(sessions, new Date("2026-12-27T12:00:00Z")).date, "2027-01-05");
  // 02:00 UTC del 6 de enero todavía es 5 de enero en Lima.
  assert.equal(getNextSession(sessions, new Date("2027-01-06T02:00:00Z")).date, "2027-01-05");
  assert.equal(getNextSession(sessions, new Date("2027-01-06T12:00:00Z")).date, "2027-01-08");
  assert.equal(getNextSession(sessions, new Date("2027-02-01T12:00:00Z")), null);
});
