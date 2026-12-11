import test from "node:test";
import assert from "node:assert/strict";
import { invitationEmail, teamFormedEmail } from "../lib/email/match-proposal-email.ts";
import { pairKey, scoreGroup, suggestGroups, toCandidates } from "../lib/matchmaking/engine.ts";
import { firstName, invitationTokenSchema, proposalOutcome } from "../lib/matchmaking/proposal.ts";

const candidate = (userId, { skill = "DISENO", interests = ["SALUD"], availability = ["NOCHES"], day = 1 } = {}) => ({
  userId,
  registeredAt: `2026-12-${String(day).padStart(2, "0")}`,
  skill,
  interests,
  availability,
});

const SKILLS = ["DISENO", "TECNOLOGIA", "NEGOCIOS", "COMUNICACION", "INVESTIGACION"];
const crowd = (size) =>
  Array.from({ length: size }, (_, index) => candidate(`p${index}`, { skill: SKILLS[index % 5], day: index + 1 }));

test("el puntaje coincide con el ejemplo de la propuesta", () => {
  const fit = scoreGroup([
    candidate("a", { skill: "TECNOLOGIA", interests: ["SALUD"] }),
    candidate("b", { skill: "TECNOLOGIA", interests: ["SALUD"] }),
    candidate("c", { skill: "NEGOCIOS", interests: ["SALUD"] }),
    candidate("d", { skill: "DISENO", interests: ["EMPLEO"] }),
  ]);
  // 30 por perfiles, 20 por un horario y 3 de 6 parejas con tema común (13).
  assert.equal(fit.score, 63);
  assert.deepEqual(fit.commonAvailability, ["NOCHES"]);
  assert.deepEqual(fit.sharedInterests, ["SALUD"]);
});

test("un grupo sin horario en común no es posible", () => {
  assert.equal(scoreGroup([candidate("a"), candidate("b", { availability: ["MANANAS"] })]), null);
});

test("los grupos tienen de 2 a 4 personas con tamaños parejos y nadie repetido", () => {
  for (const [people, sizes] of [[1, []], [2, [2]], [5, [3, 2]], [7, [4, 3]], [9, [3, 3, 3]], [23, [4, 4, 4, 4, 4, 3]]]) {
    const groups = suggestGroups(crowd(people));
    assert.deepEqual(groups.map((group) => group.memberIds.length).sort((a, b) => b - a), sizes, `${people} personas`);
    const ids = groups.flatMap((group) => group.memberIds);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test("agrupa por horario y deja fuera a quien no coincide con nadie", () => {
  const groups = suggestGroups([
    candidate("noche1", { day: 1 }),
    candidate("mañana1", { availability: ["MANANAS"], day: 2 }),
    candidate("noche2", { day: 3 }),
    candidate("mañana2", { availability: ["MANANAS"], day: 4 }),
    candidate("finde", { availability: ["FINES_DE_SEMANA"], day: 5 }),
  ]);
  assert.deepEqual(groups.map((group) => group.memberIds.join()).sort(), ["mañana1,mañana2", "noche1,noche2"]);
});

test("no vuelve a juntar a quienes ya se rechazaron", () => {
  assert.deepEqual(suggestGroups(crowd(2), new Set([pairKey("p1", "p0")])), []);
});

test("solo son candidatas las personas con las tres respuestas", () => {
  const profile = { lookingForTeam: true, skill: "DISENO", interests: ["SALUD"], availability: ["NOCHES"] };
  const people = [
    { userId: "a", registeredAt: "2026-12-01", profile },
    { userId: "b", registeredAt: "2026-12-01", profile: null },
    { userId: "c", registeredAt: "2026-12-01", profile: { ...profile, lookingForTeam: false } },
    { userId: "d", registeredAt: "2026-12-01", profile: { ...profile, availability: [] } },
  ];
  assert.deepEqual(toCandidates(people).map((item) => item.userId), ["a"]);
});

test("la propuesta espera, se forma o se cierra según las respuestas", () => {
  const cases = [
    [["ACEPTADA", "PENDIENTE"], false, "ESPERAR"],
    [["ACEPTADA", "ACEPTADA"], false, "FORMAR"],
    [["ACEPTADA", "ACEPTADA", "PENDIENTE"], false, "ESPERAR"],
    [["ACEPTADA", "ACEPTADA", "PENDIENTE"], true, "FORMAR"],
    [["ACEPTADA", "ACEPTADA", "RECHAZADA"], false, "FORMAR"],
    [["ACEPTADA", "PENDIENTE"], true, "CERRAR"],
    // Con un rechazo entre dos ya no se puede llegar al mínimo.
    [["RECHAZADA", "PENDIENTE"], false, "CERRAR"],
    [["RECHAZADA", "PENDIENTE", "PENDIENTE"], false, "ESPERAR"],
  ];
  for (const [answers, expired, expected] of cases)
    assert.equal(proposalOutcome(answers, expired), expected, `${answers} ${expired}`);
});

test("el token y el nombre de pila", () => {
  assert.equal(invitationTokenSchema.safeParse("a".repeat(43)).success, true);
  assert.equal(invitationTokenSchema.safeParse("../admin").success, false);
  assert.equal(firstName("  María-José O'Connor "), "María-José");
});

test("la invitación no incluye datos de contacto de los compañeros y escapa el HTML", () => {
  const message = invitationEmail({
    memberName: "Ana",
    teamName: "<b>Equipo</b>",
    origin: "SUGERIDA",
    teammates: [{ firstName: "Luis", detail: "Tecnología" }],
    url: "https://example.org/propuesta/abc",
    deadline: "lunes",
    contactEmail: null,
  });
  assert.equal(message.subject, "Te proponemos un equipo");
  assert.ok(message.html.includes("&lt;b&gt;Equipo&lt;/b&gt;"));
  assert.ok(!message.html.includes("<b>Equipo"));
  assert.ok(message.text.includes("https://example.org/propuesta/abc"));
});

test("el correo de equipo formado comparte los contactos", () => {
  const message = teamFormedEmail({
    memberName: "Ana",
    teamName: "Los Andes",
    members: [{ name: "Luis Núñez", email: "luis@uni.pe", phone: "987654321", isLeader: true }],
    whatsappUrl: null,
    contactEmail: null,
  });
  assert.ok(message.text.includes("Luis Núñez (lidera): luis@uni.pe · 987654321"));
});
