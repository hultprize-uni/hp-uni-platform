// Pruebas contra una base PostgreSQL desechable con las migraciones aplicadas. Se omiten si no se define
// MATCHMAKING_TEST_DATABASE_URL. Borran datos: nunca apuntar a desarrollo ni a producción.
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { NoUniMemberError, UnavailableMemberError } from "../lib/matchmaking/form-team.ts";
import {
  cancelProposal,
  createAgreedProposal,
  createJoinProposal,
  createProposal,
  createStartLink,
  findStartLinkOwner,
  hashToken,
  renewPendingInvitations,
  respondToInvitation,
  settleExpiredProposals,
} from "../lib/matchmaking/proposal-store.ts";

const url = process.env.MATCHMAKING_TEST_DATABASE_URL;
const skip = url ? false : "sin MATCHMAKING_TEST_DATABASE_URL";
if (url && !/@(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error("La base de pruebas debe ser local.");
const db = url ? new PrismaClient({ datasourceUrl: url }) : null;

after(async () => db?.$disconnect());
beforeEach(async () => {
  if (!db) return;
  await db.matchProposal.deleteMany();
  await db.user.deleteMany();
  await db.team.deleteMany();
});

async function individual(name, team = {}, { external = false } = {}) {
  const id = crypto.randomUUID();
  const created = await db.team.create({
    data: {
      name: `Postulación individual de ${name}`,
      ...team,
      members: { create: { id, name, email: `${id}@${external ? "gmail.com" : "uni.pe"}`, isLeader: true } },
    },
  });
  return { id, teamId: created.id };
}

const propose = (people, leader = people[0], teamName = "Los Andes") =>
  createProposal(db, { teamName, origin: "ACORDADA", userIds: people.map((p) => p.id), leaderId: leader.id });
const tokenOf = (proposal, person) => proposal.invites.find((invite) => invite.userId === person.id).token;
const answer = (proposal, person, value) => respondToInvitation(db, tokenOf(proposal, person), value);
const later = () => new Date(Date.now() + 73 * 60 * 60 * 1000);

test("el equipo se forma cuando todos aceptan y retira las postulaciones", { skip }, async () => {
  const ana = await individual("Ana", { status: "ACEPTADA" });
  const luis = await individual("Luis", { projectDescription: "Reciclaje" });
  const proposal = await propose([ana, luis], luis);

  const first = await answer(proposal, ana, "ACEPTADA");
  assert.deepEqual(first, { accepted: true, settlement: null });
  assert.equal(await db.team.count(), 2);

  const second = await answer(proposal, luis, "ACEPTADA");
  assert.equal(second.settlement.kind, "FORMADO");
  const team = await db.team.findUnique({ where: { id: second.settlement.teamId }, include: { members: true } });
  assert.equal(team.status, "PENDIENTE");
  assert.equal(team.projectDescription, "Reciclaje");
  assert.deepEqual(team.members.filter((member) => member.isLeader).map((member) => member.id), [luis.id]);
  assert.equal(team.members.length, 2);
  assert.equal(await db.team.count(), 1);
});

test("la base solo guarda el hash del token y cada enlace sirve una vez", { skip }, async () => {
  const people = [await individual("Ana"), await individual("Luis"), await individual("Eva")];
  const proposal = await propose(people);
  const token = tokenOf(proposal, people[0]);
  assert.equal(await db.matchInvitation.count({ where: { tokenHash: token } }), 0);
  assert.equal(await db.matchInvitation.count({ where: { tokenHash: hashToken(token) } }), 1);

  assert.equal((await answer(proposal, people[0], "ACEPTADA")).accepted, true);
  assert.equal((await answer(proposal, people[0], "RECHAZADA")).accepted, false);
  assert.equal((await respondToInvitation(db, "x".repeat(43), "ACEPTADA")).accepted, false);
});

test("con un rechazo, el equipo se forma con quienes aceptan y lidera otra persona", { skip }, async () => {
  const [ana, luis, eva] = [await individual("Ana"), await individual("Luis"), await individual("Eva")];
  const proposal = await propose([ana, luis, eva], ana);
  await answer(proposal, ana, "RECHAZADA");
  await answer(proposal, luis, "ACEPTADA");
  const { settlement } = await answer(proposal, eva, "ACEPTADA");

  assert.equal(settlement.kind, "FORMADO");
  assert.equal(settlement.members.length, 2);
  assert.equal(settlement.members.filter((member) => member.isLeader).length, 1);
  assert.equal((await db.user.findUnique({ where: { id: ana.id } })).teamId, ana.teamId);
});

test("si no se puede llegar a dos, la propuesta se cierra enseguida", { skip }, async () => {
  const [ana, luis] = [await individual("Ana"), await individual("Luis")];
  const proposal = await propose([ana, luis]);
  const { settlement } = await answer(proposal, ana, "RECHAZADA");

  assert.deepEqual(settlement, { kind: "CERRADO", teamName: "Los Andes", accepted: [] });
  assert.equal((await answer(proposal, luis, "ACEPTADA")).accepted, false);
  await propose([ana, luis], ana, "Segundo intento");
});

test("al vencer el plazo se forma con quienes aceptaron, una sola vez", { skip }, async () => {
  const [ana, luis, eva] = [await individual("Ana"), await individual("Luis"), await individual("Eva")];
  const proposal = await propose([ana, luis, eva]);
  await answer(proposal, ana, "ACEPTADA");
  await answer(proposal, luis, "ACEPTADA");
  assert.deepEqual(await settleExpiredProposals(db), []);

  assert.equal((await respondToInvitation(db, tokenOf(proposal, eva), "ACEPTADA", later())).accepted, false);
  const [settlement] = await settleExpiredProposals(db, later());
  assert.equal(settlement.kind, "FORMADO");
  assert.deepEqual(await settleExpiredProposals(db, later()), []);
  assert.equal(await db.team.count(), 2);
});

test("una persona no puede estar en dos propuestas abiertas", { skip }, async () => {
  const [ana, luis, eva] = [await individual("Ana"), await individual("Luis"), await individual("Eva")];
  const results = await Promise.allSettled([propose([ana, luis]), propose([ana, eva])]);
  assert.deepEqual(results.map((result) => result.status).sort(), ["fulfilled", "rejected"]);
  assert.equal(await db.matchProposal.count(), 1);
});

test("no se propone a quien tiene entregas", { skip }, async () => {
  const ana = await individual("Ana");
  const luis = await individual("Luis", {
    deliverables: { create: { title: "Resumen", fileType: "PDF", fileUrl: "x" } },
  });
  await assert.rejects(propose([ana, luis]), UnavailableMemberError);
  assert.equal(await db.matchProposal.count(), 0);
});

test("dos respuestas simultáneas forman un solo equipo", { skip }, async () => {
  const [ana, luis] = [await individual("Ana"), await individual("Luis")];
  const proposal = await propose([ana, luis]);
  const results = await Promise.all([answer(proposal, ana, "ACEPTADA"), answer(proposal, luis, "ACEPTADA")]);

  assert.equal(results.filter((result) => result.settlement?.kind === "FORMADO").length, 1);
  assert.equal(await db.team.count(), 1);
});

test("reenviar cambia el enlace y cancelar lo invalida", { skip }, async () => {
  const [ana, luis] = [await individual("Ana"), await individual("Luis")];
  const proposal = await propose([ana, luis]);
  const renewed = await renewPendingInvitations(db, proposal.proposalId);
  assert.equal(renewed.invites.length, 2);
  assert.equal((await answer(proposal, ana, "ACEPTADA")).accepted, false);

  assert.equal(await cancelProposal(db, proposal.proposalId), true);
  assert.equal(await cancelProposal(db, proposal.proposalId), false);
  assert.equal((await answer(renewed, ana, "ACEPTADA")).accepted, false);
});

async function team(names, extra = {}) {
  const created = await db.team.create({
    data: {
      name: "Equipo base",
      ...extra,
      members: {
        create: names.map((name, index) => {
          const id = crypto.randomUUID();
          return { id, name, email: `${id}@uni.pe`, isLeader: index === 0 };
        }),
      },
    },
    include: { members: true },
  });
  return { id: created.id, leader: created.members.find((member) => member.isLeader) };
}

test("una persona se suma a un equipo cuando ella y el líder aceptan", { skip }, async () => {
  const base = await team(["Marta", "Pablo"], { status: "ACEPTADA" });
  const eva = await individual("Eva");
  const proposal = await createJoinProposal(db, { teamId: base.id, userId: eva.id });
  assert.equal(proposal.invites.length, 2);

  assert.equal((await answer(proposal, eva, "ACEPTADA")).settlement, null);
  const { settlement } = await answer(proposal, base.leader, "ACEPTADA");

  assert.equal(settlement.teamId, base.id);
  assert.equal(settlement.members.length, 3);
  assert.deepEqual(settlement.newMember.needsCredentials, true);
  const joined = await db.user.findUnique({ where: { id: eva.id } });
  assert.equal(joined.teamId, base.id);
  assert.equal(joined.isLeader, false);
  assert.equal(await db.team.count(), 1);
});

test("si el líder dice que no, nadie cambia de equipo", { skip }, async () => {
  const base = await team(["Marta", "Pablo"]);
  const eva = await individual("Eva");
  const proposal = await createJoinProposal(db, { teamId: base.id, userId: eva.id });
  await answer(proposal, eva, "ACEPTADA");
  const { settlement } = await answer(proposal, base.leader, "RECHAZADA");

  assert.equal(settlement.kind, "CERRADO");
  assert.equal(settlement.accepted.length, 1);
  assert.equal((await db.user.findUnique({ where: { id: eva.id } })).teamId, eva.teamId);
});

test("no se ofrece un lugar en un equipo completo ni dos veces a la vez", { skip }, async () => {
  const full = await team(["A", "B", "C", "D"]);
  const base = await team(["Marta", "Pablo"]);
  const [eva, luis] = [await individual("Eva"), await individual("Luis")];
  await assert.rejects(createJoinProposal(db, { teamId: full.id, userId: eva.id }), UnavailableMemberError);
  await createJoinProposal(db, { teamId: base.id, userId: eva.id });
  await assert.rejects(createJoinProposal(db, { teamId: base.id, userId: luis.id }), UnavailableMemberError);
});

const emailOf = async (person) => (await db.user.findUnique({ where: { id: person.id } })).email;

test("una persona arma su equipo con su enlace y no necesita aceptar de nuevo", { skip }, async () => {
  const [ana, luis] = [await individual("Ana"), await individual("Luis")];
  const link = await createStartLink(db, (await emailOf(ana)).toUpperCase());
  assert.equal((await findStartLinkOwner(db, link.token)).name, "Ana");

  const result = await createAgreedProposal(db, { token: link.token, teamName: "Nosotros", emails: [await emailOf(luis)] });
  assert.equal(result.status, "ENVIADA");
  assert.deepEqual(result.invites.map((invite) => invite.userId), [luis.id]);
  assert.equal(await findStartLinkOwner(db, link.token), null);

  const { settlement } = await answer(result, luis, "ACEPTADA");
  assert.equal(settlement.kind, "FORMADO");
  assert.equal(settlement.members.find((member) => member.isLeader).name, "Ana");
});

test("el enlace no se envía a desconocidos ni se repite enseguida, y vence", { skip }, async () => {
  const ana = await individual("Ana");
  const email = await emailOf(ana);
  assert.equal(await createStartLink(db, "nadie@uni.pe"), null);
  const link = await createStartLink(db, email);
  assert.equal(await createStartLink(db, email), null);
  const tomorrow = new Date(Date.now() + 25 * 60 * 60 * 1000);
  assert.equal(await findStartLinkOwner(db, link.token, tomorrow), null);
  assert.ok(await createStartLink(db, email, tomorrow));
});

test("no se puede invitar a quien no está disponible", { skip }, async () => {
  const ana = await individual("Ana");
  const base = await team(["Marta", "Pablo"]);
  const link = await createStartLink(db, await emailOf(ana));
  const emails = ["nadie@uni.pe", base.leader.email, await emailOf(ana)];

  const result = await createAgreedProposal(db, { token: link.token, teamName: "Nosotros", emails });
  assert.deepEqual(result, { status: "NO_DISPONIBLES", emails });
  assert.equal(await db.matchProposal.count(), 0);
});


const external = (name) => individual(name, {}, { external: true });

test("no se propone un equipo formado solo por personas externas a la UNI", { skip }, async () => {
  const [ana, luis, eva] = [await external("Ana"), await external("Luis"), await individual("Eva")];
  await assert.rejects(propose([ana, luis]), NoUniMemberError);
  assert.equal(await db.matchProposal.count(), 0);
  await propose([ana, eva]);
  assert.equal(await db.matchProposal.count(), 1);
});

test("una persona con código UNI cuenta como UNI aunque use otro correo", { skip }, async () => {
  const [ana, luis] = [await external("Ana"), await external("Luis")];
  await db.user.update({ where: { id: luis.id }, data: { universityCode: "20231234A" } });
  assert.equal((await propose([ana, luis])).invites.length, 2);
});

test("el equipo no se forma si quien era de la UNI rechaza", { skip }, async () => {
  const [ana, luis, eva] = [await individual("Ana"), await external("Luis"), await external("Eva")];
  const proposal = await propose([ana, luis, eva]);
  await answer(proposal, luis, "ACEPTADA");
  await answer(proposal, eva, "ACEPTADA");
  const { settlement } = await answer(proposal, ana, "RECHAZADA");
  assert.equal(settlement.kind, "CERRADO");
  assert.equal(await db.team.count(), 3);
});

test("el equipo acordado por cuenta propia exige a alguien de la UNI", { skip }, async () => {
  const [ana, luis] = [await external("Ana"), await external("Luis")];
  const link = await createStartLink(db, await emailOf(ana));
  const result = await createAgreedProposal(db, { token: link.token, teamName: "Nosotros", emails: [await emailOf(luis)] });
  assert.deepEqual(result, { status: "SIN_UNI" });
  assert.equal(await db.matchProposal.count(), 0);
  assert.ok(await findStartLinkOwner(db, link.token));
});
