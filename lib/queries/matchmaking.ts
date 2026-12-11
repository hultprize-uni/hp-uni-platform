import "server-only";
import { prisma } from "../prisma.ts";
import { pairKey } from "../matchmaking/engine.ts";
import { firstName, invitationTokenSchema, type MatchAnswer } from "../matchmaking/proposal.ts";
import { hashToken } from "../matchmaking/proposal-store.ts";
import { canJoinNewTeam, sortIndividuals, type Individual } from "../matchmaking/team-formation.ts";

// Salvo getInvitation, que se autoriza con el token del enlace, cada página que invoque estas lecturas debe
// llamar antes a requireRole("ADMIN").

/** Personas que están solas en su postulación y no tienen una propuesta esperando respuesta. */
export async function listIndividuals(): Promise<Individual[]> {
  const teams = await prisma.team.findMany({
    where: {
      status: { not: "RECHAZADA" },
      deliverables: { none: {} },
      evaluations: { none: {} },
      judgeAssignments: { none: {} },
      members: { none: { matchInvitations: { some: { proposal: { status: "ENVIADA" } } } } },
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

/** Parejas que no se deben volver a sugerir porque una de las dos personas rechazó compartir equipo. */
export async function listRejectedPairs(): Promise<Set<string>> {
  const proposals = await prisma.matchProposal.findMany({
    where: { invitations: { some: { response: "RECHAZADA" } } },
    select: { invitations: { select: { userId: true, response: true } } },
  });
  const pairs = new Set<string>();
  for (const { invitations } of proposals) {
    for (const rejection of invitations.filter((item) => item.response === "RECHAZADA")) {
      for (const other of invitations) {
        if (other.userId !== rejection.userId) pairs.add(pairKey(rejection.userId, other.userId));
      }
    }
  }
  return pairs;
}

export type ProposalSummary = {
  id: string;
  teamName: string;
  status: "ENVIADA" | "CONFORMADA" | "CERRADA";
  expiresAt: string;
  resultTeamId: string | null;
  members: { userId: string; name: string; answer: MatchAnswer; sent: boolean }[];
};

/** Las propuestas abiertas primero y luego las resueltas más recientes. */
export async function listProposals(): Promise<ProposalSummary[]> {
  const include = {
    invitations: {
      orderBy: { user: { name: "asc" as const } },
      select: { userId: true, response: true, sentAt: true, user: { select: { name: true } } },
    },
  };
  const [open, resolved] = await Promise.all([
    prisma.matchProposal.findMany({ where: { status: "ENVIADA" }, orderBy: { expiresAt: "asc" }, include }),
    prisma.matchProposal.findMany({ where: { status: { not: "ENVIADA" } }, orderBy: { updatedAt: "desc" }, take: 15, include }),
  ]);
  // El equipo creado pudo eliminarse después; en ese caso no se ofrece el enlace.
  const teams = await prisma.team.findMany({
    where: { id: { in: resolved.flatMap((proposal) => proposal.resultTeamId ?? []) } },
    select: { id: true },
  });
  const existing = new Set(teams.map((team) => team.id));

  return [...open, ...resolved].map((proposal) => ({
    id: proposal.id,
    teamName: proposal.teamName,
    status: proposal.status,
    expiresAt: proposal.expiresAt.toISOString(),
    resultTeamId: proposal.resultTeamId && existing.has(proposal.resultTeamId) ? proposal.resultTeamId : null,
    members: proposal.invitations.map((invitation) => ({
      userId: invitation.userId,
      name: invitation.user.name,
      answer: invitation.response,
      sent: invitation.sentAt !== null,
    })),
  }));
}

export type InvitationView = {
  state: "ABIERTA" | "ACEPTADA" | "RECHAZADA" | "FORMADA" | "CERRADA";
  name: string;
  teamName: string;
  suggested: boolean;
  expiresAt: string;
  /** Compañeros propuestos, sin datos de contacto. Vacío cuando la propuesta ya no está abierta. */
  teammates: { name: string; skill: string | null; interests: string[]; availability: string[] }[];
};

export async function getInvitation(token: string): Promise<InvitationView | null> {
  if (!invitationTokenSchema.safeParse(token).success) return null;
  const invitation = await prisma.matchInvitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      userId: true,
      response: true,
      user: { select: { name: true } },
      proposal: {
        select: {
          teamName: true,
          origin: true,
          status: true,
          expiresAt: true,
          invitations: {
            orderBy: { user: { createdAt: "asc" } },
            select: {
              userId: true,
              user: {
                select: { name: true, matchProfile: { select: { skill: true, interests: true, availability: true } } },
              },
            },
          },
        },
      },
    },
  });
  if (!invitation) return null;

  const { proposal, response } = invitation;
  let state: InvitationView["state"] = "CERRADA";
  if (proposal.status === "CONFORMADA" && response === "ACEPTADA") state = "FORMADA";
  else if (proposal.status === "ENVIADA" && proposal.expiresAt > new Date())
    state = response === "PENDIENTE" ? "ABIERTA" : response;
  const open = state === "ABIERTA" || state === "ACEPTADA";

  return {
    state,
    name: firstName(invitation.user.name),
    teamName: proposal.teamName,
    suggested: proposal.origin === "SUGERIDA",
    expiresAt: proposal.expiresAt.toISOString(),
    teammates: open
      ? proposal.invitations
          .filter((item) => item.userId !== invitation.userId)
          .map(({ user }) => ({
            name: firstName(user.name),
            skill: user.matchProfile?.skill ?? null,
            interests: user.matchProfile?.interests ?? [],
            availability: user.matchProfile?.availability ?? [],
          }))
      : [],
  };
}
