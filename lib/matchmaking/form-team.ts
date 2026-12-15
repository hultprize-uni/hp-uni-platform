// Formación de un equipo a partir de inscripciones individuales. Se ejecuta dentro de una transacción.
import type { Prisma } from "@prisma/client";
import { isUniMember } from "../validations/team-schema.ts";
import { canJoinNewTeam } from "./team-formation.ts";

/** Alguna persona ya no está libre: cambió de equipo, fue rechazada o tiene entregas registradas. */
export class UnavailableMemberError extends Error {}

/** El grupo propuesto no incluye a nadie de la UNI. */
export class NoUniMemberError extends Error {}

export type NewTeam = { teamName: string; userIds: string[]; leaderId: string };

/** De las personas indicadas, las que siguen solas en una postulación que se puede disolver. */
export async function findFreeMembers(tx: Prisma.TransactionClient, userIds: string[]) {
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
  return users.flatMap(({ id, team }) =>
    team && canJoinNewTeam({ status: team.status, ...team._count }) ? [{ id, team }] : [],
  );
}

/** Crea el equipo (pendiente de admisión), traslada a las personas y elimina las postulaciones que quedan vacías. */
export async function moveIntoNewTeam(
  tx: Prisma.TransactionClient,
  { teamName, userIds, leaderId }: NewTeam,
): Promise<{ teamId: string }> {
  const free = await findFreeMembers(tx, userIds);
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

/** Indica si al menos una de las personas es de la UNI. Consulta la base: el cliente no es de fiar. */
export async function includesUniMember(tx: Prisma.TransactionClient, userIds: string[]): Promise<boolean> {
  const users = await tx.user.findMany({
    where: { id: { in: userIds } },
    select: { email: true, universityCode: true },
  });
  return users.some((user) => isUniMember({ email: user.email, universityCode: user.universityCode ?? undefined }));
}
