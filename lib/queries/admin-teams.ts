import "server-only";
import { prisma } from "../prisma.ts";
import type { TeamStatusValue } from "../admin/team-review.ts";

// Lecturas de la pestaña de inscripciones de /admin (ADM-03, NEC-05).
// Cada página que las invoque debe llamar antes a requireRole("ADMIN").

export type EnrollmentStats = {
  participants: number;
  accepted: number;
  rejected: number;
  pending: number;
  teams: number;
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

export type TeamDetailView = TeamRowView & {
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
  const [teams, participants, accepted, rejected, pending] = await Promise.all([
    prisma.team.count(),
    prisma.user.count({ where: { role: "POSTULANTE", teamId: { not: null } } }),
    prisma.user.count({ where: { role: "POSTULANTE", team: { status: "ACEPTADA" } } }),
    prisma.user.count({ where: { role: "POSTULANTE", team: { status: "RECHAZADA" } } }),
    prisma.user.count({ where: { role: "POSTULANTE", team: { status: "PENDIENTE" } } }),
  ]);
  return { teams, participants, accepted, rejected, pending };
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
      members: { orderBy: memberOrder, select: memberSelect },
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
