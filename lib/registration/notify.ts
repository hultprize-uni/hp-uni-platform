import "server-only";
import { isMailConfigured, sendMail } from "../email/mailer.ts";
import { registrationEmail } from "../email/registration-email.ts";
import { canSelfFormTeam, SELF_TEAM_DEADLINE } from "../matchmaking/proposal.ts";
import { WHATSAPP_GROUP_URL } from "../public-content.ts";
import { CONTACT_CHANNELS } from "../site-config.ts";
import type { TeamRegistrationFormValues } from "../validations/team-schema.ts";

/**
 * Confirma la inscripción a cada integrante con el enlace de la comunidad de WhatsApp. Un correo que falla no
 * deshace la inscripción, que ya está guardada: la pantalla de confirmación muestra el mismo enlace.
 */
export async function sendRegistrationEmails(data: TeamRegistrationFormValues): Promise<void> {
  if (!isMailConfigured()) {
    console.error("[REGISTRATION_EMAIL_NOT_CONFIGURED]");
    return;
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org").replace(/\/+$/, "");
  const selfTeam = canSelfFormTeam() ? { deadline: SELF_TEAM_DEADLINE.label, url: `${site}/formar-equipo` } : null;
  const leaderIndex = data.leaderIndex ?? 0;
  for (const [index, member] of data.members.entries()) {
    try {
      const message = registrationEmail({
        memberName: member.fullName,
        leaderName: data.registrationType === "TEAM" ? data.members[leaderIndex].fullName : null,
        isLeader: index === leaderIndex,
        selfTeam,
        whatsappUrl: WHATSAPP_GROUP_URL,
        contactEmail: CONTACT_CHANNELS.email || null,
      });
      await sendMail({ to: member.email, ...message });
    } catch {
      // Solo se registra la etiqueta: el error puede contener datos personales.
      console.error("[REGISTRATION_EMAIL_ERROR]");
    }
  }
}
