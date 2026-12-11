// Escrituras de las propuestas de equipo. Cada operación es una transacción serializable: una persona no puede
// quedar en dos propuestas abiertas ni un equipo formarse dos veces.
import { createHash, randomBytes } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { findFreeMembers, moveIntoNewTeam, UnavailableMemberError } from "./form-team.ts";
import { proposalOutcome, RESPONSE_HOURS, type SendProposalInput } from "./proposal.ts";
import { MIN_TEAM_SIZE } from "./team-formation.ts";

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

const newToken = () => randomBytes(32).toString("base64url");

/** Enlace personal por enviar. El token solo existe en memoria y en el correo. */
export type Invite = { invitationId: string; userId: string; name: string; email: string; token: string };

export type Contact = { name: string; email: string; phone: string | null; isLeader: boolean };

/** Desenlace de una propuesta, con los datos necesarios para avisar por correo. */
export type Settlement =
  | { kind: "FORMADO"; teamName: string; teamId: string; members: Contact[] }
  | { kind: "CERRADO"; teamName: string; accepted: Contact[] };

async function serializable<T>(db: PrismaClient, run: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.$transaction(run, { isolationLevel: "Serializable" });
    } catch (error) {
      // Dos respuestas simultáneas chocan; la que pierde se repite sobre los datos ya actualizados.
      if (attempt >= 4 || (error as { code?: string }).code !== "P2034") throw error;
    }
  }
}

export async function createProposal(
  db: PrismaClient,
  { teamName, userIds, leaderId, origin }: SendProposalInput,
  now = new Date(),
): Promise<{ proposalId: string; expiresAt: Date; invites: Invite[] }> {
  const expiresAt = new Date(now.getTime() + RESPONSE_HOURS * 60 * 60 * 1000);
  const tokens = new Map(userIds.map((id) => [id, newToken()]));

  return serializable(db, async (tx) => {
    const free = await findFreeMembers(tx, userIds);
    const waiting = await tx.matchInvitation.count({
      where: { userId: { in: userIds }, proposal: { status: "ENVIADA" } },
    });
    if (free.length !== userIds.length || waiting > 0) throw new UnavailableMemberError();

    const proposal = await tx.matchProposal.create({
      data: {
        teamName,
        origin,
        expiresAt,
        invitations: {
          create: userIds.map((userId) => ({
            userId,
            isLeader: userId === leaderId,
            tokenHash: hashToken(tokens.get(userId) as string),
          })),
        },
      },
      select: { id: true, invitations: { select: { id: true, user: { select: { id: true, name: true, email: true } } } } },
    });

    return {
      proposalId: proposal.id,
      expiresAt,
      invites: proposal.invitations.map(({ id, user }) => ({
        invitationId: id,
        userId: user.id,
        name: user.name,
        email: user.email,
        token: tokens.get(user.id) as string,
      })),
    };
  });
}

/** Cierra o conforma una propuesta si ya corresponde. Devuelve `null` si todavía debe esperar. */
async function settle(tx: Prisma.TransactionClient, proposalId: string, now: Date): Promise<Settlement | null> {
  const proposal = await tx.matchProposal.findUnique({
    where: { id: proposalId },
    include: {
      invitations: {
        orderBy: { user: { createdAt: "asc" } },
        include: { user: { select: { id: true, name: true, email: true, phone: true } } },
      },
    },
  });
  if (!proposal || proposal.status !== "ENVIADA") return null;

  const outcome = proposalOutcome(
    proposal.invitations.map((invitation) => invitation.response),
    now >= proposal.expiresAt,
  );
  if (outcome === "ESPERAR") return null;

  const accepted = proposal.invitations.filter((invitation) => invitation.response === "ACEPTADA");
  const contact = (invitation: (typeof accepted)[number], isLeader: boolean): Contact => ({
    name: invitation.user.name,
    email: invitation.user.email,
    phone: invitation.user.phone,
    isLeader,
  });

  if (outcome === "FORMAR") {
    // Entre la invitación y la respuesta alguien pudo dejar de estar disponible.
    const free = new Set((await findFreeMembers(tx, accepted.map((item) => item.userId))).map((item) => item.id));
    const joining = accepted.filter((invitation) => free.has(invitation.userId));
    if (joining.length >= MIN_TEAM_SIZE) {
      const leader = joining.find((invitation) => invitation.isLeader) ?? joining[0];
      const { teamId } = await moveIntoNewTeam(tx, {
        teamName: proposal.teamName,
        userIds: joining.map((invitation) => invitation.userId),
        leaderId: leader.userId,
      });
      await tx.matchProposal.update({ where: { id: proposalId }, data: { status: "CONFORMADA", resultTeamId: teamId } });
      return {
        kind: "FORMADO",
        teamName: proposal.teamName,
        teamId,
        members: joining.map((invitation) => contact(invitation, invitation === leader)),
      };
    }
  }

  await tx.matchProposal.update({ where: { id: proposalId }, data: { status: "CERRADA" } });
  return { kind: "CERRADO", teamName: proposal.teamName, accepted: accepted.map((item) => contact(item, false)) };
}

/**
 * Registra la respuesta de una persona. `accepted: false` indica que el enlace ya no admite respuesta: no
 * existe, venció, la propuesta se cerró o ya se había respondido.
 */
export async function respondToInvitation(
  db: PrismaClient,
  token: string,
  answer: "ACEPTADA" | "RECHAZADA",
  now = new Date(),
): Promise<{ accepted: false } | { accepted: true; settlement: Settlement | null }> {
  return serializable(db, async (tx) => {
    const updated = await tx.matchInvitation.updateMany({
      where: {
        tokenHash: hashToken(token),
        response: "PENDIENTE",
        proposal: { status: "ENVIADA", expiresAt: { gt: now } },
      },
      data: { response: answer, respondedAt: now },
    });
    if (updated.count !== 1) return { accepted: false as const };
    const invitation = await tx.matchInvitation.findUniqueOrThrow({
      where: { tokenHash: hashToken(token) },
      select: { proposalId: true },
    });
    return { accepted: true as const, settlement: await settle(tx, invitation.proposalId, now) };
  });
}

export async function settleExpiredProposals(db: PrismaClient, now = new Date()): Promise<Settlement[]> {
  const expired = await db.matchProposal.findMany({
    where: { status: "ENVIADA", expiresAt: { lte: now } },
    select: { id: true },
  });
  const settlements: Settlement[] = [];
  for (const { id } of expired) {
    const settlement = await serializable(db, (tx) => settle(tx, id, now));
    if (settlement) settlements.push(settlement);
  }
  return settlements;
}

/** La directiva retira una propuesta; sus integrantes vuelven a la lista. */
export async function cancelProposal(db: PrismaClient, proposalId: string): Promise<boolean> {
  const result = await db.matchProposal.updateMany({
    where: { id: proposalId, status: "ENVIADA" },
    data: { status: "CERRADA" },
  });
  return result.count === 1;
}

/** Genera enlaces nuevos para quienes no han respondido. Los enlaces anteriores dejan de funcionar. */
export async function renewPendingInvitations(
  db: PrismaClient,
  proposalId: string,
  now = new Date(),
): Promise<{ teamName: string; origin: SendProposalInput["origin"]; expiresAt: Date; invites: Invite[] } | null> {
  return serializable(db, async (tx) => {
    const proposal = await tx.matchProposal.findFirst({
      where: { id: proposalId, status: "ENVIADA", expiresAt: { gt: now } },
      include: {
        invitations: { where: { response: "PENDIENTE" }, include: { user: { select: { name: true, email: true } } } },
      },
    });
    if (!proposal) return null;
    const invites: Invite[] = [];
    for (const invitation of proposal.invitations) {
      const token = newToken();
      await tx.matchInvitation.update({ where: { id: invitation.id }, data: { tokenHash: hashToken(token), sentAt: null } });
      invites.push({ invitationId: invitation.id, userId: invitation.userId, ...invitation.user, token });
    }
    return { teamName: proposal.teamName, origin: proposal.origin, expiresAt: proposal.expiresAt, invites };
  });
}
