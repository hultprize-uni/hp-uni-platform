// Reglas puras del jurado: etapas, puntaje final, pantalla de calificación, guardado automático y acceso.
import test from "node:test";
import assert from "node:assert/strict";
import { computeStageResults, formatScore, openingBlocker, parseStage, scoreScale } from "../lib/jurado/stages.ts";
import { nextPendingTeam, partialAverage, scoreOptions, stageDates, stageLongDate } from "../lib/jurado/scoring.ts";
import { createDraftSaver } from "../lib/jurado/draft-saver.ts";
import { accessName, findByAccessName, normalizeAccessName } from "../lib/jurado/access-name.ts";
import { juryAccessEmail } from "../lib/email/jury-access-email.ts";
import { evaluationSchema } from "../lib/validations/cms-schema.ts";

const criteria = ["equipo", "idea", "impacto", "viabilidad"].map((id) => ({ id, maxScore: 5, weight: 1 }));
const sheet = (...scores) => scores.map((score, index) => ({ criterionId: criteria[index].id, score }));
const team = (id, evaluations, judges = evaluations.length) => ({ id, name: `Equipo ${id}`, judges, evaluations });

test("puntaje final: promedio de los jurados, cada uno con sus cuatro criterios iguales", () => {
  const { rows, max } = computeStageResults(criteria, [team("a", [sheet(5, 4, 4, 3), sheet(3, 3, 3, 3)])], 9);
  assert.equal(max, 5);
  assert.equal(rows[0].score, 3.5); // (4 + 3) / 2
  assert.deepEqual(rows[0].criteria, { equipo: 4, idea: 3.5, impacto: 3.5, viabilidad: 3 });
});

test("puntaje final: tener más jurados no da ventaja", () => {
  const { rows } = computeStageResults(criteria, [team("a", [sheet(4, 4, 4, 4)]), team("b", [sheet(4, 4, 4, 4), sheet(4, 4, 4, 4), sheet(4, 4, 4, 4)])], 9);
  assert.deepEqual(rows.map((row) => row.score), [4, 4]);
  assert.ok(rows.every((row) => row.tied && row.rank === 1));
});

test("puntaje final: respeta los pesos y usa 100 cuando los máximos difieren", () => {
  const weighted = [{ id: "x", maxScore: 5, weight: 3 }, { id: "y", maxScore: 5, weight: 1 }];
  const scores = [[{ criterionId: "x", score: 5 }, { criterionId: "y", score: 1 }]];
  assert.equal(computeStageResults(weighted, [team("a", scores)], 1).rows[0].score, 4);
  assert.equal(scoreScale([{ maxScore: 5 }, { maxScore: 10 }]), 100);
});

test("clasificación: puestos, corte y equipos sin evaluaciones al final", () => {
  const { rows, complete, cutoffTie, submitted, expected } = computeStageResults(
    criteria,
    [team("c", [], 1), team("b", [sheet(3, 3, 3, 3)]), team("a", [sheet(5, 5, 5, 5)])],
    1,
  );
  assert.deepEqual(rows.map((row) => [row.id, row.rank, row.qualified]), [["a", 1, true], ["b", 2, false], ["c", null, false]]);
  assert.deepEqual([submitted, expected, complete, cutoffTie], [2, 3, false, []]);
});

test("clasificación: un empate en el último cupo se señala y no se resuelve solo", () => {
  const { rows, cutoffTie, complete } = computeStageResults(
    criteria,
    [team("a", [sheet(5, 5, 5, 5)]), team("b", [sheet(4, 3, 4, 3)]), team("c", [sheet(3, 4, 3, 4)])],
    2,
  );
  assert.deepEqual(rows.map((row) => row.rank), [1, 2, 2]);
  assert.deepEqual(cutoffTie, ["b", "c"]);
  assert.equal(complete, true);
  // Un empate que entra completo en los cupos no requiere decisión.
  assert.deepEqual(computeStageResults(criteria, [team("a", [sheet(5, 5, 5, 5)]), team("b", [sheet(5, 5, 5, 5)])], 2).cutoffTie, []);
});

test("etapas: condiciones para abrir y reabrir", () => {
  const base = { stage: "SEMIFINAL", status: "BLOQUEADA", otherStatus: "BLOQUEADA", assignments: 3, finalEvaluations: 0 };
  assert.equal(openingBlocker(base), null);
  assert.equal(openingBlocker({ ...base, status: "CERRADA" }), null);
  assert.ok(openingBlocker({ ...base, status: "ABIERTA" }));
  assert.ok(openingBlocker({ ...base, assignments: 0 }));
  assert.ok(openingBlocker({ ...base, status: "CERRADA", finalEvaluations: 1 }));
  assert.ok(openingBlocker({ ...base, stage: "FINAL", otherStatus: "ABIERTA" }));
  assert.equal(openingBlocker({ ...base, stage: "FINAL", otherStatus: "CERRADA" }), null);
  assert.equal(parseStage("final"), "FINAL");
  assert.equal(parseStage("FINAL"), null);
});

test("calificación: botones, promedio parcial y siguiente equipo", () => {
  assert.deepEqual(scoreOptions(5).map((item) => item.label), ["Insuficiente", "En desarrollo", "Adecuado", "Sólido", "Excepcional"]);
  assert.equal(scoreOptions(20), null);
  assert.equal(scoreOptions(2.5), null);
  assert.equal(partialAverage(criteria, {}), null);
  assert.deepEqual(partialAverage(criteria, { equipo: 5, idea: 4, impacto: 3 }), { value: 4, max: 5 });
  const teams = [{ id: "a", evaluationState: "in-progress" }, { id: "b", evaluationState: "completed" }, { id: "c", evaluationState: "pending" }];
  assert.equal(nextPendingTeam(teams, "a").id, "c");
  assert.equal(nextPendingTeam(teams, "c").id, "a");
  assert.equal(nextPendingTeam(teams, "").id, "a");
  assert.equal(nextPendingTeam([teams[0]], "a"), null);
});

test("fechas: distingue la semifinal de la final en el cronograma", () => {
  const dates = stageDates([{ title: "Semifinal", date: "2027-01-28T00:00:00.000Z" }, { title: "Final OnCampus", date: "2027-02-06T00:00:00.000Z" }]);
  assert.deepEqual(dates, { SEMIFINAL: "2027-01-28T00:00:00.000Z", FINAL: "2027-02-06T00:00:00.000Z" });
  assert.equal(stageLongDate(dates.SEMIFINAL), "Jueves 28 de enero");
});

test("guardado automático: agrupa cambios y conserva el orden", async () => {
  const sent = [];
  const statuses = [];
  const saver = createDraftSaver({ send: async (value) => (sent.push(value), null), onStatus: (status) => statuses.push(status), delay: 5 });
  saver.queue(1);
  saver.queue(2);
  assert.equal(saver.hasUnsaved(), true);
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.deepEqual(sent, [2]);
  assert.equal(statuses.at(-1), "saved");
  assert.equal(saver.hasUnsaved(), false);
});

test("guardado automático: un fallo conserva el cambio y se puede reintentar", async () => {
  const sent = [];
  let online = false;
  const send = async (value) => {
    if (!online) throw new Error("sin red");
    sent.push(value);
    return null;
  };
  const saver = createDraftSaver({ send, onStatus: () => {}, delay: 1000 });
  saver.queue("nota");
  assert.equal(await saver.flush(), false);
  assert.equal(saver.hasUnsaved(), true);
  online = true;
  assert.equal(await saver.flush(), true);
  assert.deepEqual(sent, ["nota"]);
});

test("acceso: nombre sin tildes ni mayúsculas, y nombre completo cuando se repite", () => {
  assert.equal(normalizeAccessName("  josé   Peña "), "JOSE PENA");
  const judges = [{ name: "Rosario Díaz" }, { name: "Ana Ruiz" }, { name: "Ana Soto" }];
  const names = judges.map((judge) => judge.name);
  assert.equal(accessName("Rosario Díaz", names), "ROSARIO");
  assert.equal(accessName("Ana Ruiz", names), "ANA RUIZ");
  assert.deepEqual(findByAccessName("rosario", judges), [judges[0]]);
  assert.deepEqual(findByAccessName("ana soto", judges), [judges[2]]);
  // El primer nombre repetido devuelve a ambos: la clave decide.
  assert.deepEqual(findByAccessName("ana", judges), [judges[1], judges[2]]);
  assert.deepEqual(findByAccessName("", judges), []);
});

test("correo de acceso: escapa los datos y lleva nombre, clave y portal", () => {
  const email = juryAccessEmail({ accessName: "<B>ANA", password: "clave-de-prueba", portalUrl: "https://ejemplo.test/login/jurado", contactEmail: null });
  assert.ok(!email.html.includes("<B>ANA"));
  assert.ok(email.html.includes("&lt;B&gt;ANA"));
  for (const part of ["clave-de-prueba", "https://ejemplo.test/login/jurado"]) assert.ok(email.text.includes(part) && email.html.includes(part));
});

test("esquema de evaluación: exige etapa y notas enteras desde 1", () => {
  const base = { stage: "SEMIFINAL", teamId: "t1", rubricId: "r1", finalize: false };
  const parse = (value) => evaluationSchema.safeParse(value).success;
  assert.equal(parse({ ...base, scores: [{ criterionId: "c1", score: 3 }] }), true);
  assert.equal(parse({ ...base, stage: "OTRA", scores: [{ criterionId: "c1", score: 3 }] }), false);
  assert.equal(parse({ ...base, scores: [{ criterionId: "c1", score: 0 }] }), false);
  assert.equal(parse({ ...base, scores: [{ criterionId: "c1", score: 3.5 }] }), false);
});

test("formato del puntaje", () => {
  assert.match(formatScore(4), /^4[.,]00$/);
  assert.equal(formatScore(null), "—");
});
