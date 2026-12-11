// Pruebas contra una base PostgreSQL desechable con las migraciones aplicadas. Se omiten si no se define
// MATCHMAKING_TEST_DATABASE_URL. Borran datos: nunca apuntar a desarrollo ni a producción.
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { UnavailableMemberError } from "../lib/matchmaking/form-team.ts";
import {
  cancelProposal,
  createProposal,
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

async function individual(name, team = {}) {
  const id = crypto.randomUUID();
  const created = await db.team.create({
    data: {
      name: `Postulación individual de ${name}`,
      ...team,
      members: { create: { id, name, email: `${id}@uni.pe`, isLeader: true } },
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
