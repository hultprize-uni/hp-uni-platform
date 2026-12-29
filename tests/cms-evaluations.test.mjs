import test from "node:test";
import assert from "node:assert/strict";
import { checkScores, weightedTotal } from "../lib/evaluations/rules.ts";
import {
  checkLogo,
  deliverableReviewSchema,
  evaluationSchema,
  homeContentSchema,
  reorderSchema,
  rubricSchema,
  timelineEventSchema,
} from "../lib/validations/cms-schema.ts";
import { homeValues, mergeHomeContent } from "../lib/cms/home-content.ts";
import { swapped } from "../components/admin/cms/order.ts";
import { isUniMember, teamRegistrationSchema } from "../lib/validations/team-schema.ts";
import { DuplicateEmailError, DuplicateUniversityCodeError, registerTeam } from "../lib/registration/team-registration-service.ts";
const { arrange, arrangeSchema } = await import("../lib/cms/arrange.ts");
const { DEFAULT_LANDING_EDITORIAL, fromLimaInput, landingEditorialSchema, toLimaInput } = await import("../lib/cms/landing-editorial.ts");
const { organizerSchema, winnerSchema } = await import("../lib/validations/people-schema.ts");

const criteria = [
  { id: "c1", name: "Impacto", maxScore: 10, weight: 2 },
  { id: "c2", name: "Viabilidad", maxScore: 5, weight: 1 },
];

// ------------------------------------------------------------ Calificaciones
test("el puntaje no puede superar el máximo del criterio (RF-31)", () => {
  assert.deepEqual(checkScores(criteria, [{ criterionId: "c1", score: 10 }], false), {});
  assert.ok(checkScores(criteria, [{ criterionId: "c1", score: 10.5 }], false).c1);
});

test("rechaza criterios ajenos a la rúbrica", () => {
  assert.ok(checkScores(criteria, [{ criterionId: "otro", score: 1 }], false).otro);
});

test("borrador parcial permitido; finalizar exige todos los criterios (RF-30)", () => {
  const partial = [{ criterionId: "c1", score: 8 }];
  assert.deepEqual(checkScores(criteria, partial, false), {});
  assert.ok(checkScores(criteria, partial, true).c2);
});

test("puntaje final ponderado sobre 100 (RF-39)", () => {
  assert.equal(weightedTotal(criteria, [{ criterionId: "c1", score: 10 }, { criterionId: "c2", score: 5 }]), 100);
  // (8/10)*2 + (2.5/5)*1 = 2.1 de 3 → 70
  assert.equal(weightedTotal(criteria, [{ criterionId: "c1", score: 8 }, { criterionId: "c2", score: 2.5 }]), 70);
  assert.equal(weightedTotal([], []), 0);
});

test("esquema de evaluación: sin negativos ni criterios repetidos", () => {
  const base = { stage: "SEMIFINAL", teamId: "t1", rubricId: "r1", finalize: false };
  assert.equal(evaluationSchema.safeParse({ ...base, scores: [{ criterionId: "c1", score: -1 }] }).success, false);
  assert.equal(
    evaluationSchema.safeParse({ ...base, scores: [{ criterionId: "c1", score: 1 }, { criterionId: "c1", score: 2 }] }).success,
    false,
  );
});

// ------------------------------------------------------------------ Rúbricas
test("rúbrica: requiere criterios con puntaje y peso positivos, sin nombres repetidos", () => {
  const criterion = { name: "Impacto", maxScore: 10, weight: 1 };
  assert.equal(rubricSchema.safeParse({ title: "Final", criteria: [criterion] }).success, true);
  assert.equal(rubricSchema.safeParse({ title: "Final", criteria: [] }).success, false);
  assert.equal(rubricSchema.safeParse({ title: "Final", criteria: [{ ...criterion, weight: 0 }] }).success, false);
  assert.equal(rubricSchema.safeParse({ title: "Final", criteria: [criterion, { ...criterion, name: "impacto" }] }).success, false);
});

// ---------------------------------------------------------------------- CMS
test("Home: botón con ruta interna o https", () => {
  const home = { heroTitle: "Hult Prize UNI", heroSubtitle: "Sub", ctaLabel: "Postula", aboutText: "Texto", registrationOpen: true };
  assert.equal(homeContentSchema.safeParse({ ...home, ctaHref: "/registro" }).success, true);
  assert.equal(homeContentSchema.safeParse({ ...home, ctaHref: "https://hultprize.org" }).success, true);
  assert.equal(homeContentSchema.safeParse({ ...home, ctaHref: "javascript:alert(1)" }).success, false);
  assert.equal(homeContentSchema.safeParse({ ...home, ctaHref: "//evil.example" }).success, false);
});

test("Cronograma: fin no anterior al inicio; reordenar sin repetidos", () => {
  const event = { title: "Bootcamp", description: "Día 1", date: "2026-12-01" };
  assert.equal(timelineEventSchema.safeParse({ ...event, endDate: "2026-12-02" }).success, true);
  assert.equal(timelineEventSchema.safeParse({ ...event, endDate: "2026-11-30" }).success, false);
  assert.equal(reorderSchema.safeParse(["a", "b"]).success, true);
  assert.equal(reorderSchema.safeParse(["a", "a"]).success, false);
});

test("Aliados: logo PNG/JPG/WEBP real de hasta 2 MB; SVG no permitido", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(checkLogo({ name: "logo.png", size: 1000, head: png }).ok, true);
  assert.equal(checkLogo({ name: "logo.svg", size: 1000, head: png }).ok, false);
  assert.equal(checkLogo({ name: "logo.png", size: 3 * 1024 * 1024, head: png }).ok, false);
  assert.equal(checkLogo({ name: "logo.jpg", size: 1000, head: png }).ok, false);
});

test("Revisión de entregable: OBSERVADO exige comentario (RF-38)", () => {
  assert.equal(deliverableReviewSchema.safeParse({ deliverableId: "d1", decision: "VALIDO" }).success, true);
  assert.equal(deliverableReviewSchema.safeParse({ deliverableId: "d1", decision: "OBSERVADO" }).success, false);
  assert.equal(deliverableReviewSchema.safeParse({ deliverableId: "d1", decision: "OBSERVADO", notes: "Falta el anexo" }).success, true);
});

// ------------------------------------------------ Deuda Sprint 1: regla UNI
test("UNI: correo institucional o código UNI, ya no basta con escribir 'uni'", () => {
  assert.equal(isUniMember({ email: "ana@uni.pe" }), true);
  assert.equal(isUniMember({ email: "ana@gmail.com", universityCode: "20231234A" }), true);
  assert.equal(isUniMember({ email: "ana@gmail.com", universityCode: "unifé" }), false);
  assert.equal(isUniMember({ email: "ana@universidad.pe" }), false);
});

const member = (email, universityCode = "") => ({ fullName: "Ana Torres", email, universityCode, phone: "987654321" });

test("registro individual: admite a una persona externa a la UNI", () => {
  const data = { registrationType: "INDIVIDUAL", members: [member("ana@gmail.com")] };
  assert.equal(teamRegistrationSchema.safeParse(data).success, true);
});

test("registro de equipo: sigue exigiendo al menos un integrante de la UNI", () => {
  const externos = { registrationType: "TEAM", teamName: "Innova", members: [member("a@gmail.com"), member("b@gmail.com")] };
  assert.equal(teamRegistrationSchema.safeParse(externos).success, false);
});

test("registro: rechaza correos repetidos dentro del mismo equipo", () => {
  const data = { registrationType: "TEAM", teamName: "Innova", members: [member("a@uni.pe"), member("A@uni.pe")] };
  assert.equal(teamRegistrationSchema.safeParse(data).success, false);
});

// ----------------------------------- Deuda Sprint 1: persistencia con compensación
function fakes({ existing = [], existingCodes = [], failAuthAt = -1, failStore = false } = {}) {
  const created = [];
  const deleted = [];
  const auth = {
    async createPostulante(m) {
      if (created.length === failAuthAt) throw new DuplicateEmailError();
      const id = `auth-${created.length}`;
      created.push({ id, email: m.email });
      return { id };
    },
    async deleteCreatedUser(id) {
      deleted.push(id);
    },
  };
  let saved = null;
  const store = {
    async findExistingEmails(emails) {
      return emails.filter((email) => existing.includes(email));
    },
    async findExistingUniversityCodes(codes) {
      return codes.filter((code) => existingCodes.includes(code));
    },
    async createTeamWithMembers(input) {
      if (failStore) throw new Error("db down");
      saved = input;
      return { teamId: "team-1" };
    },
  };
  return { auth, store, created, deleted, get saved() { return saved; } };
}

const teamData = { registrationType: "TEAM", teamName: "Innova", members: [member("a@uni.pe"), member("b@gmail.com")] };

test("registro: crea cuentas Auth y guarda Team + Users con el UUID de Auth; el primero es líder", async () => {
  const f = fakes();
  const result = await registerTeam(teamData, f.store, f.auth);
  assert.deepEqual(result, { ok: true, teamId: "team-1", teamName: "Innova" });
  assert.deepEqual(f.saved.members.map((m) => [m.authUserId, m.isLeader]), [["auth-0", true], ["auth-1", false]]);
});

test("registro: si un correo ya existe no se crea nada", async () => {
  const f = fakes({ existing: ["b@gmail.com"] });
  assert.equal((await registerTeam(teamData, f.store, f.auth)).code, "DUPLICATE");
  assert.equal(f.created.length, 0);
});

test("registro: si un código UNI ya está registrado no se crea nada, aunque el correo sea nuevo", async () => {
  const f = fakes({ existingCodes: ["20231234A"] });
  const result = await registerTeam(
    { ...teamData, members: [member("a@uni.pe"), member("nuevo@gmail.com", "20231234a")] },
    f.store,
    f.auth,
  );
  assert.deepEqual(result, { ok: false, code: "DUPLICATE_CODE" });
  assert.equal(f.created.length, 0);
  assert.equal(f.saved, null);
});

test("registro: si otro envío ocupa el código UNI al guardar, se informa y se borran las cuentas", async () => {
  const f = fakes();
  const store = {
    ...f.store,
    async createTeamWithMembers() {
      throw new DuplicateUniversityCodeError();
    },
  };
  assert.deepEqual(await registerTeam(teamData, store, f.auth), { ok: false, code: "DUPLICATE_CODE" });
  assert.deepEqual(f.deleted, ["auth-0", "auth-1"]);
});

test("registro: si falla Auth o la BD se borran las cuentas creadas (nunca éxito sin guardar)", async () => {
  const authFail = fakes({ failAuthAt: 1 });
  assert.equal((await registerTeam(teamData, authFail.store, authFail.auth)).ok, false);
  assert.deepEqual(authFail.deleted, ["auth-0"]);

  const dbFail = fakes({ failStore: true });
  assert.equal((await registerTeam(teamData, dbFail.store, dbFail.auth)).code, "ROLLED_BACK");
  assert.deepEqual(dbFail.deleted, ["auth-0", "auth-1"]);
});

test("registro: la descripción del proyecto se guarda recortada solo en equipos", async () => {
  const f = fakes();
  await registerTeam({ ...teamData, projectDescription: "  Reciclaje de plástico  " }, f.store, f.auth);
  assert.equal(f.saved.projectDescription, "Reciclaje de plástico");

  const individual = fakes();
  await registerTeam(
    { registrationType: "INDIVIDUAL", projectDescription: "No aplica", members: [member("a@uni.pe")] },
    individual.store,
    individual.auth,
  );
  assert.equal(individual.saved.projectDescription, null);

  const empty = fakes();
  await registerTeam({ ...teamData, projectDescription: "   " }, empty.store, empty.auth);
  assert.equal(empty.saved.projectDescription, null);
});

test("registro: la descripción del proyecto es opcional y admite hasta 1000 caracteres", () => {
  assert.equal(teamRegistrationSchema.safeParse(teamData).success, true);
  assert.equal(teamRegistrationSchema.safeParse({ ...teamData, projectDescription: "a".repeat(1000) }).success, true);
  assert.equal(teamRegistrationSchema.safeParse({ ...teamData, projectDescription: "a".repeat(1001) }).success, false);
});

test("registro: rechaza datos que no corresponden al tipo de cada campo", () => {
  const valid = (patch) =>
    teamRegistrationSchema.safeParse({ ...teamData, members: [{ ...member("a@uni.pe"), ...patch }] }).success;
  for (const fullName of ["123456", "Ana 2000", "@@@@@"]) assert.equal(valid({ fullName }), false, fullName);
  for (const phone of ["+++++++++", "98765432a", "9 8 7 6 5", "9".repeat(16)])
    assert.equal(valid({ phone }), false, phone);
  assert.equal(valid({ fullName: "María-José O'Connor Ñahui", phone: "+51 987 654 321" }), true);
  assert.equal(teamRegistrationSchema.safeParse({ ...teamData, teamName: "!!!!!" }).success, false);
});

test("registro: exige un alumno UNI, códigos distintos y una sola persona si es individual", () => {
  const parse = (patch) => teamRegistrationSchema.safeParse({ ...teamData, ...patch }).success;
  assert.equal(parse({ members: [member("a@gmail.com"), member("b@gmail.com")] }), false);
  assert.equal(parse({ members: [member("a@gmail.com", "20231234A"), member("b@gmail.com", "20231234a")] }), false);
  assert.equal(parse({ registrationType: "INDIVIDUAL" }), false);
});

test("registro: dos correos vacíos no se informan como repetidos", () => {
  const result = teamRegistrationSchema.safeParse({ ...teamData, members: [member(""), member("")] });
  assert.equal(result.error.issues.some((issue) => issue.message.includes("correo distinto")), false);
});

test("registro: guarda como líder al integrante elegido", async () => {
  const f = fakes();
  await registerTeam({ ...teamData, leaderIndex: 1 }, f.store, f.auth);
  assert.deepEqual(f.saved.members.map((m) => m.isLeader), [false, true]);
  assert.equal(teamRegistrationSchema.safeParse({ ...teamData, leaderIndex: 2 }).success, false);
});

// ------------------------------------------------------------ Guardado parcial del Home (RF-34)
test("guardar un bloque del Home conserva los demás campos", () => {
  const current = { ...homeValues(null), heroTitle: "Título vigente", registrationOpen: false };
  const form = new FormData();
  form.set("version", "2027-01-01T00:00:00.000Z");
  form.set("footerHeading", "Nuevo cierre");
  const merged = mergeHomeContent(current, form);
  assert.equal(merged.footerHeading, "Nuevo cierre");
  assert.equal(merged.heroTitle, "Título vigente");
  assert.equal(merged.registrationOpen, false);
  assert.equal("version" in merged, false);
  assert.ok(homeContentSchema.safeParse(merged).success);
});

test("el interruptor de inscripciones distingue apagado de no enviado", () => {
  const form = new FormData();
  form.append("registrationOpen", "off");
  assert.equal(mergeHomeContent(null, form).registrationOpen, false);
  form.append("registrationOpen", "on");
  assert.equal(mergeHomeContent(null, form).registrationOpen, true);
  assert.equal(mergeHomeContent(null, new FormData()).registrationOpen, true);
});

test("reordenar intercambia dos posiciones sin alterar la lista original", () => {
  const list = ["a", "b", "c"];
  assert.deepEqual(swapped(list, 0, 2), ["c", "b", "a"]);
  assert.deepEqual(list, ["a", "b", "c"]);
});

test("ordenar y eliminar piezas respeta los límites de la lista", () => {
  const items = ["a", "b", "c"];
  assert.deepEqual(arrange(items, { type: "move", index: 0, offset: 1 }, 1), ["b", "a", "c"]);
  assert.deepEqual(arrange(items, { type: "delete", index: 1 }, 1), ["a", "c"]);
  assert.equal(arrange(items, { type: "move", index: 0, offset: -1 }, 1), null);
  assert.equal(arrange(items, { type: "delete", index: 3 }, 1), null);
  assert.equal(arrange(items, { type: "delete", index: 0 }, 3), null);
  assert.deepEqual(items, ["a", "b", "c"]);
  assert.equal(arrangeSchema.safeParse({ type: "move", index: 0, offset: 5 }).success, false);
});

test("landing: el contenido guardado antes de ampliar el CMS sigue siendo válido", () => {
  const { site, bootcampMilestone, ...stored } = structuredClone(DEFAULT_LANDING_EDITORIAL);
  delete stored.home.winnersEdition;
  delete stored.global.globalLinkUrl;
  const parsed = landingEditorialSchema.parse(stored);
  assert.deepEqual(parsed.site, site);
  assert.deepEqual(parsed.bootcampMilestone, bootcampMilestone);
  assert.equal(parsed.home.winnersEdition, "2026");
});

test("landing: valida enlaces, correo, edición y fecha, y admite vacíos los opcionales", () => {
  const withSite = (values) => landingEditorialSchema.safeParse({ ...DEFAULT_LANDING_EDITORIAL, site: { ...DEFAULT_LANDING_EDITORIAL.site, ...values } }).success;
  assert.equal(withSite({ contactEmail: "", whatsappUrl: "", registrationClose: "" }), true);
  assert.equal(withSite({ contactEmail: "hola@example.org", whatsappUrl: "https://chat.whatsapp.com/abc", registrationClose: "2027-01-10T23:59" }), true);
  assert.equal(withSite({ contactEmail: "hola" }), false);
  assert.equal(withSite({ whatsappUrl: "https://example.org/abc" }), false);
  assert.equal(withSite({ registrationClose: "2027-13-40T99:99" }), false);
  assert.equal(withSite({ footerText: " " }), false);
  const withGlobal = (globalLinkUrl) => landingEditorialSchema.safeParse({ ...DEFAULT_LANDING_EDITORIAL, global: { ...DEFAULT_LANDING_EDITORIAL.global, globalLinkUrl } }).success;
  assert.equal(withGlobal("javascript:alert(1)"), false);
});

test("cierre de inscripciones: se edita en hora de Perú y se guarda sin desfase", () => {
  assert.equal(fromLimaInput("2027-01-10T23:59"), "2027-01-11T04:59:00.000Z");
  assert.equal(toLimaInput("2027-01-11T04:59:00.000Z"), "2027-01-10T23:59");
  assert.equal(fromLimaInput(""), null);
});

test("equipo y ganadores: LinkedIn opcional y solo de linkedin.com", () => {
  const person = { name: "Ana", role: "Directora", group: "AREA", linkedinUrl: "" };
  assert.equal(organizerSchema.parse(person).linkedinUrl, null);
  assert.equal(organizerSchema.safeParse({ ...person, linkedinUrl: "https://linkedin.com.example.org/in/ana" }).success, false);
  assert.equal(organizerSchema.safeParse({ ...person, group: "OTRO" }).success, false);
  const winner = { edition: "2027", place: "1", teamName: "Equipo", description: "Texto", linkedinUrl: "https://www.linkedin.com/in/ana" };
  assert.equal(winnerSchema.parse(winner).edition, 2027);
  assert.equal(winnerSchema.safeParse({ ...winner, place: "0" }).success, false);
});

test("la vista previa calcula la zona de la foto que se ve en la web", async () => {
  const { IMAGE_FRAMES, visibleArea } = await import("../components/admin/cms/image-frames.ts");
  assert.deepEqual(visibleArea({ width: 600, height: 600 }, IMAGE_FRAMES.person), { left: 0, top: 0, width: 100, height: 100 });
  assert.deepEqual(visibleArea({ width: 1200, height: 600 }, IMAGE_FRAMES.person), { left: 25, top: 0, width: 50, height: 100 });
  // El recorte del ponente conserva la parte superior: el 25 % del sobrante queda arriba.
  assert.deepEqual(visibleArea({ width: 900, height: 2000 }, IMAGE_FRAMES.speaker), { left: 0, top: 12.5, width: 100, height: 50 });
});
