import "server-only";
import { prisma } from "../prisma.ts";
import { canJoinNewTeam, sortIndividuals, type Individual } from "../matchmaking/team-formation.ts";

// Cada página que invoque estas lecturas debe llamar antes a requireRole("ADMIN").

/** Personas que están solas en su postulación y pueden pasar a un equipo nuevo. */
export async function listIndividuals(): Promise<Individual[]> {
  const teams = await prisma.team.findMany({
    where: {
      status: { not: "RECHAZADA" },
      deliverables: { none: {} },
      evaluations: { none: {} },
      judgeAssignments: { none: {} },
    },
    select: {
      status: true,
      createdAt: true,
      _count: { select: { members: true, deliverables: true, evaluations: true, judgeAssignments: true } },
      members: {
        where: { role: "POSTULANTE" },
        take: 1,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          matchProfile: { select: { lookingForTeam: true, skill: true, interests: true, availability: true } },
        },
      },
    },
  });

  return sortIndividuals(
    teams.flatMap((team) => {
      const [member] = team.members;
      if (!member || !canJoinNewTeam({ status: team.status, ...team._count })) return [];
      return [
        {
          userId: member.id,
          name: member.name,
          email: member.email,
          phone: member.phone,
          registeredAt: team.createdAt.toISOString(),
          accepted: team.status === "ACEPTADA",
          profile: member.matchProfile,
        },
      ];
    }),
  );
}
