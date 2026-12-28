import "server-only";
import { randomInt } from "node:crypto";
import { temporaryPassword } from "@/lib/admin/team-review";
import { credentialsEmail } from "@/lib/email/credentials-email";
import { admittedEmail } from "@/lib/email/registration-email";
import { sendMail } from "@/lib/email/mailer";
import { memberOrder } from "@/lib/queries/admin-teams";
import { createCredentialsAuthAdmin } from "@/lib/supabase/admin";
import { getContactInfo } from "@/lib/queries/public";

// Correos de un equipo aceptado (NEC-08, PTE-01): las credenciales solo las recibe quien lidera; el resto recibe el
// aviso de admisión. Archivo sin "use server": lo importan las Server Actions y lib/matchmaking/notify.ts.

function portalUrl(): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org").replace(/\/+$/, "");
  return `${base}/login`;
}

type Recipient = { id: string; name: string; email: string };

async function links() {
  const { whatsappUrl, email } = await getContactInfo();
  return { whatsappUrl, contactEmail: email };
}

/** Asigna una contraseña temporal a quien lidera y se la envía. Devuelve `false` si algo falla. */
export async function deliverCredentials(teamName: string, leader: Recipient): Promise<boolean> {
  try {
    const password = temporaryPassword((max) => randomInt(max));
    await createCredentialsAuthAdmin().setTemporaryPassword(leader.id, password);
    const message = credentialsEmail({
      memberName: leader.name,
      teamName,
      loginEmail: leader.email,
      temporaryPassword: password,
      portalUrl: portalUrl(),
      ...(await links()),
    });
    await sendMail({ to: leader.email, ...message });
    return true;
  } catch {
    return false;
  }
}

/** Avisa a quienes no lideran que el equipo quedó admitido. Devuelve los correos que fallaron. */
export async function notifyAdmitted(teamName: string, members: Recipient[]): Promise<string[]> {
  const failed: string[] = [];
  const contact = await links();
  for (const member of members) {
    try {
      await sendMail({ to: member.email, ...admittedEmail({ memberName: member.name, teamName, ...contact }) });
    } catch {
      failed.push(member.email);
    }
  }
  return failed;
}

export const teamForDelivery = {
  id: true,
  name: true,
  status: true,
  credentialsSentAt: true,
  // Quien lidera va primero. Si nadie figura como líder, ocupa su lugar la persona inscrita antes.
  members: {
    where: { role: "POSTULANTE" as const },
    orderBy: memberOrder,
    select: { id: true, name: true, email: true },
  },
};
