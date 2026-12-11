import "server-only";
import { prisma } from "../prisma.ts";
import { invitationEmail, teamFormedEmail, teamNotFormedEmail } from "../email/match-proposal-email.ts";
import { sendMail } from "../email/mailer.ts";
import { WHATSAPP_GROUP_URL } from "../public-content.ts";
import { CONTACT_CHANNELS } from "../site-config.ts";
import { AVAILABILITY, INTERESTS, labelFor, SKILLS } from "./profile.ts";
import { firstName, formatDeadline, type SendProposalInput } from "./proposal.ts";
import { settleExpiredProposals, type Invite, type Settlement } from "./proposal-store.ts";

// Envío de los correos del matchmaking. Un correo que falla no deshace la operación: la directiva puede
// reenviarlo desde el panel.

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org").replace(/\/+$/, "");
}

const contactEmail = () => CONTACT_CHANNELS.email || null;

/** Envía a cada persona su enlace y devuelve los nombres a los que no se pudo escribir. */
export async function sendInvitations(
  proposal: { proposalId: string; teamName: string; origin: SendProposalInput["origin"]; expiresAt: Date },
  invites: Invite[],
): Promise<string[]> {
  const members = await prisma.matchInvitation.findMany({
    where: { proposalId: proposal.proposalId },
    select: {
      userId: true,
      user: {
        select: { name: true, matchProfile: { select: { skill: true, interests: true, availability: true } } },
      },
    },
  });

  const failed: string[] = [];
  for (const invite of invites) {
    try {
      const teammates = members
        .filter((member) => member.userId !== invite.userId)
        .map(({ user }) => {
          const profile = user.matchProfile;
          const detail = [
            profile?.skill ? labelFor(SKILLS, profile.skill) : null,
            profile?.interests.map((value) => labelFor(INTERESTS, value)).join(", "),
            profile?.availability.map((value) => labelFor(AVAILABILITY, value)).join(", "),
          ]
            .filter(Boolean)
            .join(" · ");
          return { firstName: firstName(user.name), detail: detail || "Participante inscrito" };
        });
      const message = invitationEmail({
        memberName: firstName(invite.name),
        teamName: proposal.teamName,
        origin: proposal.origin,
        teammates,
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
}

/** Resuelve las propuestas vencidas y avisa a sus integrantes. Devuelve cuántas resolvió. */
export async function resolveExpiredProposals(): Promise<number> {
  const settlements = await settleExpiredProposals(prisma);
  for (const settlement of settlements) await notifySettlement(settlement);
  return settlements.length;
}
