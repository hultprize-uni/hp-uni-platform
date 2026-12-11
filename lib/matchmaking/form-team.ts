// Formación de un equipo a partir de inscripciones individuales, en una sola transacción.
import type { Prisma, PrismaClient } from "@prisma/client";
import { canJoinNewTeam } from "./team-formation.ts";

/** Alguna persona ya no está libre: cambió de equipo, fue rechazada o tiene entregas registradas. */
export class UnavailableMemberError extends Error {}

export type NewTeam = { teamName: string; userIds: string[]; leaderId: string };

/**
 * Crea el equipo (pendiente de admisión), traslada a las personas y elimina las postulaciones individuales
 * que quedan vacías. Serializable: dos personas de la directiva no pueden repartir a la misma persona.
 */
export function createTeamFromIndividuals(db: PrismaClient, input: NewTeam): Promise<{ teamId: string }> {
  return db.$transaction((tx) => moveIntoNewTeam(tx, input), { isolationLevel: "Serializable" });
}

export async function moveIntoNewTeam(
  tx: Prisma.TransactionClient,
  { teamName, userIds, leaderId }: NewTeam,
): Promise<{ teamId: string }> {
  const users = await tx.user.findMany({
    where: { id: { in: userIds }, role: "POSTULANTE" },
    select: {
      id: true,
      team: {
        select: {
          id: true,
          status: true,
          projectDescription: true,
          _count: { select: { members: true, deliverables: true, evaluations: true, judgeAssignments: true } },
        },
      },
    },
  });
  const free = users.flatMap(({ id, team }) =>
    team && canJoinNewTeam({ status: team.status, ...team._count }) ? [{ id, team }] : [],
  );
  if (free.length !== userIds.length) throw new UnavailableMemberError();

  // Si alguien ya había descrito su proyecto, se conserva; tiene prioridad quien lidera.
  const described = [...free].sort((a, b) => Number(b.id === leaderId) - Number(a.id === leaderId));
  const projectDescription = described.find(({ team }) => team.projectDescription)?.team.projectDescription ?? null;

  const created = await tx.team.create({ data: { name: teamName, projectDescription }, select: { id: true } });
  for (const { id, team } of free) {
    const moved = await tx.user.updateMany({
      where: { id, teamId: team.id },
      data: { teamId: created.id, isLeader: id === leaderId },
    });
    if (moved.count !== 1) throw new UnavailableMemberError();
  }

  // Las condiciones repiten la comprobación: borrar un equipo borra en cascada sus entregas y calificaciones.
  await tx.team.deleteMany({
    where: {
      id: { in: free.map(({ team }) => team.id) },
      members: { none: {} },
      deliverables: { none: {} },
      evaluations: { none: {} },
    },
  });
  return { teamId: created.id };
}
