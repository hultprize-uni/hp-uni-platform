import "server-only";
import { prisma } from "../prisma.ts";
import type { TeamKind, TeamStatusValue } from "../admin/team-review.ts";
import { INDIVIDUAL_TEAM_PREFIX } from "../registration/individual-team.ts";
import type { StoredMatchProfile } from "../matchmaking/profile.ts";

// Lecturas de la pestaña de inscripciones de /admin (ADM-03, NEC-05).
// Cada página que las invoque debe llamar antes a requireRole("ADMIN").

export type EnrollmentStats = {
  participants: number;
  accepted: number;
  rejected: number;
  pending: number;
  teams: number;
  /** Equipos por estado; alimenta los contadores de los filtros. */
  teamsByStatus: Record<TeamStatusValue, number>;
  /** Inscripciones por tipo; alimenta los contadores del filtro de tipo. */
  teamsByKind: Record<TeamKind, number>;
};

export type TeamMemberView = {
  id: string;
  name: string;
  email: string;
  universityCode: string | null;
  phone: string | null;
  isLeader: boolean;
};

export type TeamRowView = {
  id: string;
  name: string;
  status: TeamStatusValue;
  registeredAt: string;
  credentialsSentAt: string | null;
  members: TeamMemberView[];
};

/** Integrante con sus respuestas de matchmaking; solo existen en inscripciones individuales. */
export type TeamDetailMember = TeamMemberView & { matchProfile: StoredMatchProfile | null };

export type TeamDetailView = Omit<TeamRowView, "members"> & {
  members: TeamDetailMember[];
  projectDescription: string | null;
  statusUpdatedAt: string | null;
};

export type TeamPage = { items: TeamRowView[]; total: number; page: number; pageSize: number };

export const TEAM_PAGE_SIZE = 15;

export const memberSelect = {
  id: true,
  name: true,
  email: true,
  universityCode: true,
  phone: true,
  isLeader: true,
} as const;

export const memberOrder = [{ isLeader: "desc" as const }, { createdAt: "asc" as const }, { id: "asc" as const }];

export async function getEnrollmentStats(): Promise<EnrollmentStats> {
  const [teams, participants, accepted, rejected, pending, grouped, individuals] = await Promise.all([
    prisma.team.count(),
    prisma.user.count({ where: { role: "POSTULANTE", teamId: { not: null } } }),
    prisma.user.count({ where: { role: "POSTULANTE", team: { status: "ACEPTADA" } } }),
    prisma.user.count({ where: { role: "POSTULANTE", team: { status: "RECHAZADA" } } }),
    prisma.user.count({ where: { role: "POSTULANTE", team: { status: "PENDIENTE" } } }),
    prisma.team.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.team.count({ where: { name: { startsWith: INDIVIDUAL_TEAM_PREFIX } } }),
  ]);
  const teamsByStatus: Record<TeamStatusValue, number> = { PENDIENTE: 0, ACEPTADA: 0, RECHAZADA: 0 };
  for (const row of grouped) teamsByStatus[row.status] = row._count._all;
  const teamsByKind: Record<TeamKind, number> = { equipos: teams - individuals, individuales: individuals };
  return { teams, participants, accepted, rejected, pending, teamsByStatus, teamsByKind };
}

export async function getTeamForReview(teamId: string): Promise<TeamDetailView | null> {
  const row = await prisma.team.findUnique({
    where: { id: teamId },
    select: {
      id: true,
      name: true,
      status: true,
      createdAt: true,
      statusUpdatedAt: true,
      credentialsSentAt: true,
      projectDescription: true,
      members: {
        orderBy: memberOrder,
        select: {
          ...memberSelect,
          matchProfile: { select: { lookingForTeam: true, skill: true, interests: true, availability: true } },
        },
      },
    },
  });
  if (!row) return null;
  const { createdAt, statusUpdatedAt, credentialsSentAt, ...rest } = row;
  return {
    ...rest,
    registeredAt: createdAt.toISOString(),
    statusUpdatedAt: statusUpdatedAt?.toISOString() ?? null,
    credentialsSentAt: credentialsSentAt?.toISOString() ?? null,
  };
}
