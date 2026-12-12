import test from "node:test";
import assert from "node:assert/strict";
import { deadlineSentence, firstName, timeLeft, upcomingEvents } from "../lib/portal/format.ts";

test("firstName takes the first word and normalises its case", () => {
  assert.equal(firstName("VALERIA QUISPE HUAMAN"), "Valeria");
  assert.equal(firstName("  diego  pinedo "), "Diego");
  assert.equal(firstName(""), "participante");
  assert.equal(firstName(null), "participante");
});

test("firstName keeps a very short first word together with the second", () => {
  assert.equal(firstName("Ma Fernanda Rojas"), "Ma fernanda");
});

test("timeLeft splits the remaining time and reports a closed deadline", () => {
  const now = new Date("2027-01-19T12:00:00Z");
  assert.deepEqual(timeLeft("2027-01-22T14:30:00Z", now), { days: 3, hours: 2, minutes: 30, closed: false });
  assert.equal(timeLeft("2027-01-19T12:00:00Z", now).closed, true);
  assert.equal(timeLeft("not a date", now).closed, true);
});

test("deadlineSentence adapts to how close the deadline is", () => {
  const now = new Date("2027-01-19T12:00:00Z");
  assert.equal(deadlineSentence(null, now), "");
  assert.equal(deadlineSentence("2027-01-22T12:30:00Z", now), "Faltan 3 días para el cierre.");
  assert.equal(deadlineSentence("2027-01-20T12:30:00Z", now), "Falta 1 día para el cierre.");
  assert.equal(deadlineSentence("2027-01-19T15:00:00Z", now), "Cierra hoy: faltan 3 horas.");
  assert.equal(deadlineSentence("2027-01-19T12:20:00Z", now), "Cierra en menos de una hora.");
  assert.equal(deadlineSentence("2027-01-18T12:00:00Z", now), "El plazo de entrega ya cerró.");
});

test("upcomingEvents drops finished milestones, sorts by date and limits the list", () => {
  const now = new Date("2027-02-01T00:00:00Z");
  const events = [
    { id: "late", date: "2027-04-01T00:00:00Z", endDate: null },
    { id: "past", date: "2027-01-10T00:00:00Z", endDate: "2027-01-12T00:00:00Z" },
    { id: "running", date: "2027-01-30T00:00:00Z", endDate: "2027-02-05T00:00:00Z" },
    { id: "soon", date: "2027-02-10T00:00:00Z", endDate: null },
  ];
  assert.deepEqual(upcomingEvents(events, now, 2).map((event) => event.id), ["running", "soon"]);
  assert.deepEqual(upcomingEvents(events, now, 10).map((event) => event.id), ["running", "soon", "late"]);
});
