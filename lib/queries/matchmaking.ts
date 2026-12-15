import "server-only";
import { prisma } from "../prisma.ts";
import { isUniMember } from "../validations/team-schema.ts";
import { pairKey, toCandidates, type OpenTeam } from "../matchmaking/engine.ts";
import { firstName, invitationKind, invitationTokenSchema, type InvitationKind, type MatchAnswer } from "../matchmaking/proposal.ts";
import { hashToken } from "../matchmaking/proposal-store.ts";
import {
  canJoinNewTeam,
  MAX_TEAM_SIZE,
  MIN_TEAM_SIZE,
  sortIndividuals,
  type Individual,
} from "../matchmaking/team-formation.ts";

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
          universityCode: true,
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
          isUni: isUniMember({ email: member.email, universityCode: member.universityCode ?? undefined }),
          profile: member.matchProfile,
        },
      ];
    }),
  );
}

/** Equipos de 2 o 3 personas que no tienen una propuesta de integrante esperando respuesta. */
export async function listOpenTeams(): Promise<OpenTeam[]> {
  const [teams, pending] = await Promise.all([
    prisma.team.findMany({
      where: { status: { not: "RECHAZADA" } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        members: {
          where: { role: "POSTULANTE" },
          select: {
            id: true,
            createdAt: true,
            email: true,
            universityCode: true,
            matchProfile: { select: { lookingForTeam: true, skill: true, interests: true, availability: true } },
            matchInvitations: { where: { proposal: { status: "ENVIADA" } }, select: { id: true } },
          },
        },
      },
    }),
    prisma.matchProposal.findMany({ where: { status: "ENVIADA", targetTeamId: { not: null } }, select: { targetTeamId: true } }),
  ]);
  const taken = new Set(pending.map((proposal) => proposal.targetTeamId));

  return teams.flatMap(({ id, name, members }) => {
    const busy = members.some((member) => member.matchInvitations.length > 0);
    if (busy || taken.has(id) || members.length < MIN_TEAM_SIZE || members.length >= MAX_TEAM_SIZE) return [];
    const profiles = toCandidates(
      members.map((member) => ({
        userId: member.id,
        registeredAt: member.createdAt.toISOString(),
        profile: member.matchProfile,
        name: "",
        email: "",
        phone: null,
        accepted: false,
        isUni: isUniMember({ email: member.email, universityCode: member.universityCode ?? undefined }),
      })),
    );
    return [{ teamId: id, teamName: name, memberIds: members.map((member) => member.id), profiles }];
  });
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
  /** Propuesta para sumar una persona a un equipo que ya existe. */
  completion: boolean;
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
    completion: proposal.targetTeamId !== null,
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
  kind: InvitationKind;
  name: string;
  teamName: string;
  expiresAt: string;
  /** Personas de la propuesta, sin datos de contacto. Vacío cuando ya no está abierta. */
  teammates: { name: string; skill: string | null; interests: string[]; availability: string[] }[];
};

const profiledUser = {
  select: { name: true, matchProfile: { select: { skill: true, interests: true, availability: true } } },
} as const;

export async function getInvitation(token: string): Promise<InvitationView | null> {
  if (!invitationTokenSchema.safeParse(token).success) return null;
  const invitation = await prisma.matchInvitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      userId: true,
      isLeader: true,
      response: true,
      user: { select: { name: true } },
      proposal: {
        select: {
          teamName: true,
          origin: true,
          targetTeamId: true,
          status: true,
          expiresAt: true,
          invitations: { orderBy: { user: { createdAt: "asc" } }, select: { userId: true, user: profiledUser } },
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
  const kind = invitationKind(proposal, invitation.isLeader);

  let others: { name: string; matchProfile: { skill: string | null; interests: string[]; availability: string[] } | null }[] = [];
  if (open) {
    others =
      kind === "UNIRSE" && proposal.targetTeamId
        ? await prisma.user.findMany({ where: { teamId: proposal.targetTeamId, role: "POSTULANTE" }, ...profiledUser })
        : proposal.invitations.filter((item) => item.userId !== invitation.userId).map((item) => item.user);
  }

  return {
    state,
    kind,
    name: firstName(invitation.user.name),
    teamName: proposal.teamName,
    expiresAt: proposal.expiresAt.toISOString(),
    teammates: others.map((user) => ({
      name: firstName(user.name),
      skill: user.matchProfile?.skill ?? null,
      interests: user.matchProfile?.interests ?? [],
      availability: user.matchProfile?.availability ?? [],
    })),
  };
}
