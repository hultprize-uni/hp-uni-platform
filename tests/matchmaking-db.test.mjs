// Pruebas contra una base PostgreSQL desechable con las migraciones aplicadas. Se omiten si no se define
// MATCHMAKING_TEST_DATABASE_URL. Borran datos: nunca apuntar a desarrollo ni a producción.
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { createTeamFromIndividuals, UnavailableMemberError } from "../lib/matchmaking/form-team.ts";

const url = process.env.MATCHMAKING_TEST_DATABASE_URL;
const skip = url ? false : "sin MATCHMAKING_TEST_DATABASE_URL";
if (url && !/@(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error("La base de pruebas debe ser local.");
const db = url ? new PrismaClient({ datasourceUrl: url }) : null;

after(async () => db?.$disconnect());
beforeEach(async () => {
  if (!db) return;
  await db.user.deleteMany();
  await db.team.deleteMany();
});

async function individual(name, { profile, ...team } = {}) {
  const id = crypto.randomUUID();
  const created = await db.team.create({
    data: {
      name: `Postulación individual de ${name}`,
      ...team,
      members: {
        create: {
          id,
          name,
          email: `${id}@uni.pe`,
          isLeader: true,
          ...(profile ? { matchProfile: { create: profile } } : {}),
        },
      },
    },
  });
  return { id, teamId: created.id };
}

test("junta a las personas en un equipo pendiente y retira sus postulaciones", { skip }, async () => {
  const ana = await individual("Ana", {
    status: "ACEPTADA",
    profile: { skill: "DISENO", interests: ["SALUD"], availability: ["NOCHES"] },
  });
  const luis = await individual("Luis", { projectDescription: "Reciclaje" });

  const { teamId } = await createTeamFromIndividuals(db, {
    teamName: "Los Andes",
    userIds: [ana.id, luis.id],
    leaderId: luis.id,
  });

  const team = await db.team.findUnique({ where: { id: teamId }, include: { members: { include: { matchProfile: true } } } });
  assert.equal(team.status, "PENDIENTE");
  assert.equal(team.projectDescription, "Reciclaje");
  assert.deepEqual(team.members.filter((member) => member.isLeader).map((member) => member.id), [luis.id]);
  assert.equal(team.members.length, 2);
  assert.equal(team.members.find((member) => member.id === ana.id).matchProfile.skill, "DISENO");
  assert.equal(await db.team.count(), 1);
});

test("no cambia nada si una persona tiene entregas", { skip }, async () => {
  const ana = await individual("Ana");
  const luis = await individual("Luis", {
    deliverables: { create: { title: "Resumen", fileType: "PDF", fileUrl: "x" } },
  });

  await assert.rejects(
    createTeamFromIndividuals(db, { teamName: "Los Andes", userIds: [ana.id, luis.id], leaderId: ana.id }),
    UnavailableMemberError,
  );
  assert.equal(await db.team.count(), 2);
  assert.equal(await db.deliverable.count(), 1);
});

test("una persona no puede quedar en dos equipos a la vez", { skip }, async () => {
  const [ana, luis, eva] = [await individual("Ana"), await individual("Luis"), await individual("Eva")];
  const results = await Promise.allSettled([
    createTeamFromIndividuals(db, { teamName: "Uno", userIds: [ana.id, luis.id], leaderId: ana.id }),
    createTeamFromIndividuals(db, { teamName: "Dos", userIds: [ana.id, eva.id], leaderId: ana.id }),
  ]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(await db.team.count(), 2);
});
