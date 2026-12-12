import test from "node:test";
import assert from "node:assert/strict";
import { matchProfileSchema, storedProfile } from "../lib/matchmaking/profile.ts";
import { sendProposalSchema } from "../lib/matchmaking/proposal.ts";
import {
  canJoinNewTeam,
  hasUniMember,
  seekState,
  sortIndividuals,
  summarizeSelection,
} from "../lib/matchmaking/team-formation.ts";
import { registerTeam } from "../lib/registration/team-registration-service.ts";
import { teamRegistrationSchema } from "../lib/validations/team-schema.ts";

const answers = { lookingForTeam: true, skill: "DISENO", interests: ["SALUD"], availability: ["NOCHES"] };
const member = { fullName: "Ana Torres", email: "ana@uni.pe", universityCode: "", phone: "987654321" };
const individual = { registrationType: "INDIVIDUAL", members: [member] };

const person = (id, profile, registeredAt = "2026-12-01") => ({ userId: id, registeredAt, profile });

test("el perfil exige las tres respuestas solo a quien pide equipo", () => {
  assert.equal(matchProfileSchema.safeParse(answers).success, true);
  const empty = matchProfileSchema.safeParse({ lookingForTeam: true, interests: [], availability: [] });
  assert.deepEqual(empty.error.issues.map((issue) => issue.path[0]), ["skill", "interests", "availability"]);
  assert.equal(matchProfileSchema.safeParse({ lookingForTeam: false, interests: [], availability: [] }).success, true);
});

test("el perfil limita los temas y rechaza opciones desconocidas", () => {
  const four = ["SALUD", "EMPLEO", "INCLUSION", "EDUCACION"];
  assert.equal(matchProfileSchema.safeParse({ ...answers, interests: four }).success, false);
  assert.equal(matchProfileSchema.safeParse({ ...answers, skill: "MAGIA" }).success, false);
});

test("quien prefiere ir solo no conserva respuestas", () => {
  assert.deepEqual(storedProfile({ ...answers, lookingForTeam: false }), {
    lookingForTeam: false,
    skill: null,
    interests: [],
    availability: [],
  });
});

test("el registro guarda el perfil solo en inscripciones individuales", async () => {
  const saved = [];
  const store = {
    findExistingEmails: async () => [],
    findExistingUniversityCodes: async () => [],
    createTeamWithMembers: async (input) => (saved.push(input), { teamId: "t1" }),
  };
  const auth = { createPostulante: async () => ({ id: "u1" }), deleteCreatedUser: async () => {} };

  await registerTeam({ ...individual, matchProfile: answers }, store, auth);
  await registerTeam(individual, store, auth);
  await registerTeam(
    { registrationType: "TEAM", teamName: "Equipo", members: [member], matchProfile: answers },
    store,
    auth,
  );
  assert.deepEqual(saved.map((input) => input.matchProfile), [answers, null, null]);
});

test("el formulario de inscripción informa qué pregunta falta", () => {
  const result = teamRegistrationSchema.safeParse({ ...individual, matchProfile: { ...answers, availability: [] } });
  assert.deepEqual(result.error.issues[0].path, ["matchProfile", "availability"]);
});

test("la lista muestra primero a quienes buscan equipo y llevan más tiempo", () => {
  const list = [
    person("solo", { ...answers, lookingForTeam: false }),
    person("sin", null),
    person("nuevo", answers, "2026-12-05"),
    person("antiguo", answers, "2026-12-02"),
  ];
  assert.deepEqual(sortIndividuals(list).map((item) => item.userId), ["antiguo", "nuevo", "sin", "solo"]);
  assert.equal(seekState(null), "SIN_PERFIL");
});

test("el resumen de la selección calcula horarios comunes sin contar a quien no respondió", () => {
  const summary = summarizeSelection([
    person("a", { ...answers, availability: ["NOCHES", "TARDES"] }),
    person("b", { ...answers, skill: "NEGOCIOS", availability: ["NOCHES"] }),
    person("c", null),
  ]);
  assert.deepEqual(summary, { skills: ["DISENO", "NEGOCIOS"], commonAvailability: ["NOCHES"], unknown: 1 });
});

test("solo se disuelve una postulación individual sin trabajo asociado", () => {
  const free = { status: "PENDIENTE", members: 1, deliverables: 0, evaluations: 0, judgeAssignments: 0 };
  assert.equal(canJoinNewTeam(free), true);
  assert.equal(canJoinNewTeam({ ...free, status: "ACEPTADA" }), true);
  for (const patch of [{ status: "RECHAZADA" }, { members: 2 }, { deliverables: 1 }, { evaluations: 1 }, { judgeAssignments: 1 }])
    assert.equal(canJoinNewTeam({ ...free, ...patch }), false);
});

test("una propuesta exige de 2 a 4 personas, un líder del grupo y un nombre válido", () => {
  const ids = Array.from({ length: 5 }, () => crypto.randomUUID());
  const valid = { teamName: "Los Andes", userIds: ids.slice(0, 2), leaderId: ids[0], origin: "ACORDADA" };
  assert.equal(sendProposalSchema.safeParse(valid).success, true);
  for (const patch of [
    { userIds: ids.slice(0, 1) },
    { userIds: ids },
    { userIds: [ids[0], ids[0]] },
    { leaderId: ids[3] },
    { origin: "OTRA" },
    { teamName: "!!" },
  ])
    assert.equal(sendProposalSchema.safeParse({ ...valid, ...patch }).success, false, JSON.stringify(patch));
});

test("un equipo necesita al menos una persona de la UNI", () => {
  assert.equal(hasUniMember([{ isUni: false }, { isUni: false }]), false);
  assert.equal(hasUniMember([{ isUni: false }, { isUni: true }]), true);
  assert.equal(hasUniMember([]), false);
});
