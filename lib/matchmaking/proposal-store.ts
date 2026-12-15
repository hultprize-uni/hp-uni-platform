// Escrituras de las propuestas de equipo. Cada operación es una transacción serializable: una persona no puede
// quedar en dos propuestas abiertas ni un equipo formarse dos veces.
import { createHash, randomBytes } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { findFreeMembers, includesUniMember, moveIntoNewTeam, NoUniMemberError, UnavailableMemberError } from "./form-team.ts";
import { joinOutcome, proposalOutcome, RESPONSE_HOURS, type SendProposalInput } from "./proposal.ts";
import { MAX_TEAM_SIZE, MIN_TEAM_SIZE } from "./team-formation.ts";

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

const newToken = () => randomBytes(32).toString("base64url");
const hoursFrom = (date: Date, hours: number) => new Date(date.getTime() + hours * 60 * 60 * 1000);

/** Enlace personal por enviar. El token solo existe en memoria y en el correo. */
export type Invite = { invitationId: string; userId: string; name: string; email: string; token: string };

export type Contact = { name: string; email: string; phone: string | null; isLeader: boolean };

/** Persona que se sumó a un equipo existente. Si el equipo ya estaba admitido, le faltan las credenciales. */
export type NewMember = { id: string; name: string; email: string; needsCredentials: boolean };

/** Desenlace de una propuesta, con los datos necesarios para avisar por correo. */
export type Settlement =
  | { kind: "FORMADO"; teamName: string; teamId: string; members: Contact[]; newMember?: NewMember }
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

const hasOpenProposal = async (tx: Prisma.TransactionClient, userIds: string[]) =>
  (await tx.matchInvitation.count({ where: { userId: { in: userIds }, proposal: { status: "ENVIADA" } } })) > 0;

type ProposalData = {
  teamName: string;
  origin: SendProposalInput["origin"];
  targetTeamId?: string;
  userIds: string[];
  leaderId: string;
  /** Quien arma su propio equipo ya está de acuerdo y no recibe invitación. */
  acceptedBy?: string;
};

export type CreatedProposal = { proposalId: string; expiresAt: Date; invites: Invite[] };

async function insertProposal(
  tx: Prisma.TransactionClient,
  { teamName, origin, targetTeamId, userIds, leaderId, acceptedBy }: ProposalData,
  now: Date,
): Promise<CreatedProposal> {
  const expiresAt = hoursFrom(now, RESPONSE_HOURS);
  const tokens = new Map(userIds.map((id) => [id, newToken()]));
  const proposal = await tx.matchProposal.create({
    data: {
      teamName,
      origin,
      targetTeamId,
      expiresAt,
      invitations: {
        create: userIds.map((userId) => ({
          userId,
          isLeader: userId === leaderId,
          tokenHash: hashToken(tokens.get(userId) as string),
          ...(userId === acceptedBy ? { response: "ACEPTADA" as const, respondedAt: now, sentAt: now } : {}),
        })),
      },
    },
    select: { id: true, invitations: { select: { id: true, user: { select: { id: true, name: true, email: true } } } } },
  });

  return {
    proposalId: proposal.id,
    expiresAt,
    invites: proposal.invitations
      .filter(({ user }) => user.id !== acceptedBy)
      .map(({ id, user }) => ({
        invitationId: id,
        userId: user.id,
        name: user.name,
        email: user.email,
        token: tokens.get(user.id) as string,
      })),
  };
}

/** Propone un equipo nuevo a personas que hoy están solas. */
export async function createProposal(
  db: PrismaClient,
  input: SendProposalInput,
  now = new Date(),
): Promise<CreatedProposal> {
  return serializable(db, async (tx) => {
    const free = await findFreeMembers(tx, input.userIds);
    if (free.length !== input.userIds.length || (await hasOpenProposal(tx, input.userIds)))
      throw new UnavailableMemberError();
    if (!(await includesUniMember(tx, input.userIds))) throw new NoUniMemberError();
    return insertProposal(tx, input, now);
  });
}

const targetTeam = (tx: Prisma.TransactionClient, teamId: string) =>
  tx.team.findUnique({
    where: { id: teamId },
    select: {
      id: true,
      name: true,
      status: true,
      members: {
        where: { role: "POSTULANTE" },
        orderBy: [{ isLeader: "desc" }, { createdAt: "asc" }],
        select: { id: true, name: true, email: true, phone: true, isLeader: true },
      },
    },
  });

const hasFreeSeat = (team: { status: string; members: unknown[] }) =>
  team.status !== "RECHAZADA" && team.members.length >= MIN_TEAM_SIZE && team.members.length < MAX_TEAM_SIZE;

/** Propone sumar una persona sola a un equipo con lugar libre. Responden ella y quien lidera el equipo. */
export async function createJoinProposal(
  db: PrismaClient,
  { teamId, userId }: { teamId: string; userId: string },
  now = new Date(),
): Promise<CreatedProposal> {
  return serializable(db, async (tx) => {
    const team = await targetTeam(tx, teamId);
    if (!team || !hasFreeSeat(team)) throw new UnavailableMemberError();
    const leader = team.members[0];
    const pending = await tx.matchProposal.count({ where: { targetTeamId: teamId, status: "ENVIADA" } });
    const free = await findFreeMembers(tx, [userId]);
    if (pending > 0 || free.length !== 1 || (await hasOpenProposal(tx, [userId, leader.id])))
      throw new UnavailableMemberError();
    return insertProposal(
      tx,
      { teamName: team.name, origin: "SUGERIDA", targetTeamId: teamId, userIds: [userId, leader.id], leaderId: leader.id },
      now,
    );
  });
}

type OpenProposal = Prisma.MatchProposalGetPayload<{
  include: { invitations: { include: { user: { select: { id: true; name: true; email: true; phone: true } } } } };
}>;

const contact = (invitation: OpenProposal["invitations"][number], isLeader: boolean): Contact => ({
  name: invitation.user.name,
  email: invitation.user.email,
  phone: invitation.user.phone,
  isLeader,
});

async function close(tx: Prisma.TransactionClient, proposal: OpenProposal): Promise<Settlement> {
  await tx.matchProposal.update({ where: { id: proposal.id }, data: { status: "CERRADA" } });
  // En una propuesta para completar un equipo, solo espera noticias quien iba a entrar.
  const waiting = proposal.invitations.filter(
    (invitation) => invitation.response === "ACEPTADA" && !(proposal.targetTeamId && invitation.isLeader),
  );
  return { kind: "CERRADO", teamName: proposal.teamName, accepted: waiting.map((item) => contact(item, false)) };
}

async function formNewTeam(tx: Prisma.TransactionClient, proposal: OpenProposal): Promise<Settlement> {
  const accepted = proposal.invitations.filter((invitation) => invitation.response === "ACEPTADA");
  // Entre la invitación y la respuesta alguien pudo dejar de estar disponible.
  const free = new Set((await findFreeMembers(tx, accepted.map((item) => item.userId))).map((item) => item.id));
  const joining = accepted.filter((invitation) => free.has(invitation.userId));
  if (joining.length < MIN_TEAM_SIZE) return close(tx, proposal);
  // Si quien era de la UNI rechazó o dejó de estar disponible, el grupo restante no puede formar equipo.
  if (!(await includesUniMember(tx, joining.map((invitation) => invitation.userId)))) return close(tx, proposal);

  const leader = joining.find((invitation) => invitation.isLeader) ?? joining[0];
  const { teamId } = await moveIntoNewTeam(tx, {
    teamName: proposal.teamName,
    userIds: joining.map((invitation) => invitation.userId),
    leaderId: leader.userId,
  });
  await tx.matchProposal.update({ where: { id: proposal.id }, data: { status: "CONFORMADA", resultTeamId: teamId } });
  return {
    kind: "FORMADO",
    teamName: proposal.teamName,
    teamId,
    members: joining.map((invitation) => contact(invitation, invitation === leader)),
  };
}

async function addToTeam(tx: Prisma.TransactionClient, proposal: OpenProposal, teamId: string): Promise<Settlement> {
  const newcomer = proposal.invitations.find((invitation) => !invitation.isLeader);
  const team = await targetTeam(tx, teamId);
  const [free] = newcomer ? await findFreeMembers(tx, [newcomer.userId]) : [];
  if (!newcomer || !free || !team || !hasFreeSeat(team)) return close(tx, proposal);

  const moved = await tx.user.updateMany({
    where: { id: newcomer.userId, teamId: free.team.id },
    data: { teamId, isLeader: false },
  });
  if (moved.count !== 1) throw new UnavailableMemberError();
  // Las condiciones repiten la comprobación: borrar un equipo borra en cascada sus entregas y calificaciones.
  await tx.team.deleteMany({
    where: { id: free.team.id, members: { none: {} }, deliverables: { none: {} }, evaluations: { none: {} } },
  });
  await tx.matchProposal.update({ where: { id: proposal.id }, data: { status: "CONFORMADA", resultTeamId: teamId } });

  return {
    kind: "FORMADO",
    teamName: team.name,
    teamId,
    members: [
      ...team.members.map(({ name, email, phone, isLeader }) => ({ name, email, phone, isLeader })),
      contact(newcomer, false),
    ],
    newMember: {
      id: newcomer.userId,
      name: newcomer.user.name,
      email: newcomer.user.email,
      needsCredentials: team.status === "ACEPTADA",
    },
  };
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

  const answers = proposal.invitations.map((invitation) => invitation.response);
  const rule = proposal.targetTeamId ? joinOutcome : proposalOutcome;
  const outcome = rule(answers, now >= proposal.expiresAt);
  if (outcome === "ESPERAR") return null;
  if (outcome === "CERRAR") return close(tx, proposal);
  return proposal.targetTeamId ? addToTeam(tx, proposal, proposal.targetTeamId) : formNewTeam(tx, proposal);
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
): Promise<CreatedProposal | null> {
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
    return { proposalId, expiresAt: proposal.expiresAt, invites };
  });
}

// --- Equipos armados por los propios participantes ---

export const START_LINK_HOURS = 24;
const RESEND_WAIT_MINUTES = 5;

const isAvailable = async (tx: Prisma.TransactionClient, userId: string) =>
  (await findFreeMembers(tx, [userId])).length === 1 && !(await hasOpenProposal(tx, [userId]));

const findByEmail = (tx: Prisma.TransactionClient, email: string) =>
  tx.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, role: "POSTULANTE" },
    select: { id: true, name: true, email: true },
  });

/**
 * Prepara el enlace con el que una persona arma su equipo. Devuelve `null` si el correo no corresponde a
 * alguien disponible o si ya se le envió un enlace hace poco; quien lo pide no distingue un caso de otro.
 */
export async function createStartLink(
  db: PrismaClient,
  email: string,
  now = new Date(),
): Promise<{ name: string; email: string; token: string } | null> {
  const token = newToken();
  return serializable(db, async (tx) => {
    const user = await findByEmail(tx, email);
    if (!user || !(await isAvailable(tx, user.id))) return null;
    const previous = await tx.matchStartLink.findUnique({ where: { userId: user.id }, select: { sentAt: true } });
    if (previous && now.getTime() - previous.sentAt.getTime() < RESEND_WAIT_MINUTES * 60 * 1000) return null;
    const link = { tokenHash: hashToken(token), expiresAt: hoursFrom(now, START_LINK_HOURS), sentAt: now };
    await tx.matchStartLink.upsert({ where: { userId: user.id }, create: { userId: user.id, ...link }, update: link });
    return { name: user.name, email: user.email, token };
  });
}

/** Persona dueña de un enlace vigente, o `null` si venció, ya se usó o ella dejó de estar disponible. */
export async function findStartLinkOwner(
  db: PrismaClient,
  token: string,
  now = new Date(),
): Promise<{ name: string; email: string } | null> {
  const link = await db.matchStartLink.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { userId: true, expiresAt: true, user: { select: { name: true, email: true } } },
  });
  if (!link || link.expiresAt <= now) return null;
  return (await db.$transaction((tx) => isAvailable(tx, link.userId))) ? link.user : null;
}

export type AgreedResult =
  | ({ status: "ENVIADA" } & CreatedProposal)
  | { status: "ENLACE_NO_VALIDO" }
  /** Ninguna de las personas del equipo es de la UNI. */
  | { status: "SIN_UNI" }
  /** Correos que no corresponden a una persona inscrita por su cuenta y disponible. */
  | { status: "NO_DISPONIBLES"; emails: string[] };

export async function createAgreedProposal(
  db: PrismaClient,
  { token, teamName, emails }: { token: string; teamName: string; emails: string[] },
  now = new Date(),
): Promise<AgreedResult> {
  return serializable(db, async (tx): Promise<AgreedResult> => {
    const link = await tx.matchStartLink.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!link || link.expiresAt <= now || !(await isAvailable(tx, link.userId))) return { status: "ENLACE_NO_VALIDO" };

    const mates: string[] = [];
    const unavailable: string[] = [];
    for (const email of emails) {
      const user = await findByEmail(tx, email);
      if (user && user.id !== link.userId && (await isAvailable(tx, user.id))) mates.push(user.id);
      else unavailable.push(email);
    }
    if (unavailable.length) return { status: "NO_DISPONIBLES", emails: unavailable };
    if (!(await includesUniMember(tx, [link.userId, ...mates]))) return { status: "SIN_UNI" };

    const proposal = await insertProposal(
      tx,
      { teamName, origin: "ACORDADA", userIds: [link.userId, ...mates], leaderId: link.userId, acceptedBy: link.userId },
      now,
    );
    await tx.matchStartLink.delete({ where: { userId: link.userId } });
    return { status: "ENVIADA", ...proposal };
  });
}
