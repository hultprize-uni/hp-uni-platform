import "server-only";
import { randomInt } from "node:crypto";
import { temporaryPassword } from "@/lib/admin/team-review";
import { credentialsEmail } from "@/lib/email/credentials-email";
import { sendMail } from "@/lib/email/mailer";
import { createCredentialsAuthAdmin } from "@/lib/supabase/admin";
import { WHATSAPP_GROUP_URL } from "@/lib/public-content";
import { CONTACT_CHANNELS } from "@/lib/site-config";

// Entrega de credenciales a los integrantes de un equipo aceptado (NEC-08, PTE-01).
// Archivo sin "use server": solo lo importan las Server Actions de lib/actions/admin/teams.ts.

function portalUrl(): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org").replace(/\/+$/, "");
  return `${base}/login`;
}

export type TeamForDelivery = {
  id: string;
  name: string;
  members: { id: string; name: string; email: string }[];
};

/** Asigna una contraseña temporal a cada integrante y le envía su correo. Devuelve los correos que fallaron. */
export async function deliverCredentials(team: TeamForDelivery): Promise<string[]> {
  const auth = createCredentialsAuthAdmin();
  const failed: string[] = [];
  for (const member of team.members) {
    try {
      const password = temporaryPassword((max) => randomInt(max));
      await auth.setTemporaryPassword(member.id, password);
      const message = credentialsEmail({
        memberName: member.name,
        teamName: team.name,
        loginEmail: member.email,
        temporaryPassword: password,
        portalUrl: portalUrl(),
        whatsappUrl: WHATSAPP_GROUP_URL,
        contactEmail: CONTACT_CHANNELS.email || null,
      });
      await sendMail({ to: member.email, ...message });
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
  members: { where: { role: "POSTULANTE" as const }, select: { id: true, name: true, email: true } },
};
