// Correo de confirmación de inscripción (RF-23, Issue #31).
// Desacoplado del transporte SMTP real mediante un proveedor inyectable para poder
// probarlo sin dependencias externas y conectarlo al mailer real cuando corresponda.

import { escapeHtml } from "../email/credentials-email.ts";

export type RegistrationConfirmationMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export interface RegistrationEmailProvider {
  send(message: RegistrationConfirmationMessage): Promise<void>;
}

export type RegistrationConfirmationMember = {
  name: string;
  email: string;
};

export type RegistrationConfirmationInput = {
  teamId: string;
  teamName: string;
  registrationType: "INDIVIDUAL" | "TEAM";
  members: RegistrationConfirmationMember[];
};

export type RegistrationConfirmationResult = {
  sent: string[];
  failed: { email: string; reason: string }[];
};

const BRAND = {
  ink: "#191919",
  pink: "#ea4899",
  cyan: "#12b1e7",
  panel: "#201d2e",
  line: "#3a3550",
};

export function buildRegistrationConfirmationEmail(input: {
  memberName: string;
  teamName: string;
  registrationType: "INDIVIDUAL" | "TEAM";
  teamId: string;
}): Omit<RegistrationConfirmationMessage, "to"> {
  const safeName = escapeHtml(input.memberName);
  const safeTeam = escapeHtml(input.teamName);
  const safeTeamId = escapeHtml(input.teamId);

  const isTeam = input.registrationType === "TEAM";
  const subject = isTeam
    ? `Confirmación de inscripción: ${input.teamName} — Hult Prize at UNI`
    : "Confirmación de inscripción individual — Hult Prize at UNI";

  const introHtml = isTeam
    ? `Hola ${safeName}, hemos recibido correctamente la inscripción del equipo <strong style="color:#ffffff;">${safeTeam}</strong> en Hult Prize at UNI.`
    : `Hola ${safeName}, hemos recibido correctamente tu inscripción individual en Hult Prize at UNI.`;

  const introText = isTeam
    ? `Hola ${input.memberName}, hemos recibido correctamente la inscripción del equipo "${input.teamName}" en Hult Prize at UNI.`
    : `Hola ${input.memberName}, hemos recibido correctamente tu inscripción individual en Hult Prize at UNI.`;

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#0f0f0f;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0f0f0f;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:${BRAND.ink};border-radius:8px;overflow:hidden;">
<tr><td bgcolor="#7f8bc8" style="padding:28px 36px;background-color:#7f8bc8;background-image:linear-gradient(90deg,${BRAND.cyan},${BRAND.pink});">
<h1 style="margin:0;font-size:24px;line-height:1.25;color:${BRAND.ink};">¡Inscripción registrada!</h1>
</td></tr>
<tr><td style="padding:28px 36px 0;"><p style="margin:0;font-size:16px;line-height:1.6;color:#d6d4de;">${introHtml}</p></td></tr>
<tr><td style="padding:20px 36px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.panel};border:1px solid ${BRAND.line};border-radius:4px;">
<tr><td style="padding:16px 20px;">
<p style="margin:0;font-size:12px;line-height:1.5;color:#a9a5b8;">Código de registro</p>
<p style="margin:2px 0 0;font-size:15px;line-height:1.5;font-weight:700;color:#ffffff;font-family:'Courier New',monospace;">${safeTeamId}</p>
</td></tr>
</table></td></tr>
<tr><td style="padding:20px 36px 32px;"><p style="margin:0;font-size:14px;line-height:1.6;color:#a9a5b8;">Nuestro equipo revisará tu postulación y te avisará por este medio cuando se habilite el acceso a tu portal de participante. Si no realizaste este registro, puedes ignorar este mensaje.</p></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    introText,
    "",
    `Código de registro: ${input.teamId}`,
    "",
    "Nuestro equipo revisará tu postulación y te avisará por este medio cuando se habilite el acceso a tu portal de participante.",
    "Si no realizaste este registro, puedes ignorar este mensaje.",
  ].join("\n");

  return { subject, html, text };
}

export async function sendRegistrationConfirmation(
  input: RegistrationConfirmationInput,
  provider: RegistrationEmailProvider
): Promise<RegistrationConfirmationResult> {
  const sent: string[] = [];
  const failed: { email: string; reason: string }[] = [];

  const uniqueMembers = new Map<string, RegistrationConfirmationMember>();
  for (const member of input.members) {
    const normalizedEmail = member.email.trim().toLowerCase();
    if (!normalizedEmail || uniqueMembers.has(normalizedEmail)) continue;
    uniqueMembers.set(normalizedEmail, {
      name: member.name.trim() || "Postulante",
      email: normalizedEmail,
    });
  }

  const deliveries = Array.from(uniqueMembers.values()).map(async (member) => {
    const content = buildRegistrationConfirmationEmail({
      memberName: member.name,
      teamName: input.teamName,
      registrationType: input.registrationType,
      teamId: input.teamId,
    });

    try {
      await provider.send({ to: member.email, ...content });
      sent.push(member.email);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Error desconocido al enviar correo";
      failed.push({ email: member.email, reason });
    }
  });

  await Promise.all(deliveries);
  return { sent, failed };
}

/** Implementación de prueba en memoria para tests unitarios y entornos sin SMTP. */
export function createTestRegistrationEmailProvider(): RegistrationEmailProvider & {
  sentMessages: RegistrationConfirmationMessage[];
  clear(): void;
} {
  const sentMessages: RegistrationConfirmationMessage[] = [];
  return {
    sentMessages,
    async send(message) {
      sentMessages.push(message);
    },
    clear() {
      sentMessages.length = 0;
    },
  };
}
