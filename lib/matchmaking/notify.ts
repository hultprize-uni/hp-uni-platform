import "server-only";
import { deliverCredentials } from "../admin/credentials-delivery.ts";
import { invitationEmail, startLinkEmail, teamFormedEmail, teamNotFormedEmail } from "../email/match-proposal-email.ts";
import { sendMail } from "../email/mailer.ts";
import { prisma } from "../prisma.ts";
import { WHATSAPP_GROUP_URL } from "../public-content.ts";
import { CONTACT_CHANNELS } from "../site-config.ts";
import { AVAILABILITY, INTERESTS, labelFor, SKILLS } from "./profile.ts";
import { firstName, formatDeadline, invitationKind } from "./proposal.ts";
import { settleExpiredProposals, START_LINK_HOURS, type Invite, type Settlement } from "./proposal-store.ts";

// Envío de los correos del matchmaking. Un correo que falla no deshace la operación: la directiva puede
// reenviarlo desde el panel.

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org").replace(/\/+$/, "");
}

const contactEmail = () => CONTACT_CHANNELS.email || null;

const person = {
  select: { name: true, matchProfile: { select: { skill: true, interests: true, availability: true } } },
} as const;

function describe(user: {
  name: string;
  matchProfile: { skill: string | null; interests: string[]; availability: string[] } | null;
}) {
  const profile = user.matchProfile;
  const detail = [
    profile?.skill ? labelFor(SKILLS, profile.skill) : null,
    profile?.interests.map((value) => labelFor(INTERESTS, value)).join(", "),
    profile?.availability.map((value) => labelFor(AVAILABILITY, value)).join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
  return { firstName: firstName(user.name), detail: detail || "Participante inscrito" };
}

/** Envía a cada persona su enlace y devuelve los nombres a los que no se pudo escribir. */
export async function sendInvitations(proposalId: string, invites: Invite[]): Promise<string[]> {
  const proposal = await prisma.matchProposal.findUniqueOrThrow({
    where: { id: proposalId },
    select: {
      teamName: true,
      origin: true,
      targetTeamId: true,
      expiresAt: true,
      invitations: { select: { userId: true, isLeader: true, user: person } },
    },
  });
  const team = proposal.targetTeamId
    ? await prisma.user.findMany({ where: { teamId: proposal.targetTeamId, role: "POSTULANTE" }, ...person })
    : [];

  const failed: string[] = [];
  for (const invite of invites) {
    try {
      const own = proposal.invitations.find((item) => item.userId === invite.userId);
      const kind = invitationKind(proposal, own?.isLeader ?? false);
      // Quien se une ve al equipo; en los demás casos, a las otras personas de la propuesta.
      const others =
        kind === "UNIRSE"
          ? team
          : proposal.invitations.filter((item) => item.userId !== invite.userId).map((item) => item.user);
      const message = invitationEmail({
        memberName: firstName(invite.name),
        teamName: proposal.teamName,
        kind,
        teammates: others.map(describe),
        url: `${siteUrl()}/propuesta/${invite.token}`,
        deadline: formatDeadline(proposal.expiresAt),
        contactEmail: contactEmail(),
      });
      await sendMail({ to: invite.email, ...message });
      await prisma.matchInvitation.update({ where: { id: invite.invitationId }, data: { sentAt: new Date() } });
    } catch {
      failed.push(invite.name);
    }
  }
  return failed;
}

export async function sendStartLink(link: { name: string; email: string; token: string }): Promise<void> {
  try {
    const message = startLinkEmail({
      memberName: firstName(link.name),
      url: `${siteUrl()}/formar-equipo/${link.token}`,
      hours: START_LINK_HOURS,
      contactEmail: contactEmail(),
    });
    await sendMail({ to: link.email, ...message });
  } catch {
    console.error("[MATCH_START_LINK_ERROR]");
  }
}

export async function notifySettlement(settlement: Settlement): Promise<void> {
  const messages =
    settlement.kind === "FORMADO"
      ? settlement.members.map((member) => ({
          to: member.email,
          ...teamFormedEmail({
            memberName: firstName(member.name),
            teamName: settlement.teamName,
            members: settlement.members,
            whatsappUrl: WHATSAPP_GROUP_URL,
            contactEmail: contactEmail(),
            joined: settlement.newMember?.name,
          }),
        }))
      : settlement.accepted.map((member) => ({
          to: member.email,
          ...teamNotFormedEmail({
            memberName: firstName(member.name),
            teamName: settlement.teamName,
            contactEmail: contactEmail(),
          }),
        }));
  for (const message of messages) {
    try {
      await sendMail(message);
    } catch {
      // Solo se registra la etiqueta: el error puede contener datos personales.
      console.error("[MATCH_NOTIFY_ERROR]");
    }
  }

  // El equipo ya estaba admitido: quien se suma necesita su acceso al portal, sin tocar el de los demás.
  if (settlement.kind === "FORMADO" && settlement.newMember?.needsCredentials) {
    const { id, name, email } = settlement.newMember;
    const failed = await deliverCredentials({ id: settlement.teamId, name: settlement.teamName, members: [{ id, name, email }] });
    if (failed.length) console.error("[MATCH_CREDENTIALS_ERROR]");
  }
}

/** Resuelve las propuestas vencidas y avisa a sus integrantes. Devuelve cuántas resolvió. */
export async function resolveExpiredProposals(): Promise<number> {
  const settlements = await settleExpiredProposals(prisma);
  for (const settlement of settlements) await notifySettlement(settlement);
  return settlements.length;
}
