// Contenido del correo de aceptación para quien lidera el equipo (NEC-08, PTE-01): credenciales y enlace del portal,
// comunidad de WhatsApp, aviso del grupo por equipo y correo de contacto. Función pura: no envía nada, solo construye asunto, HTML y texto plano.

import { escapeHtml, TEAM_GROUP_NOTICE } from "./layout.ts";
import { LOGO_ATTACHMENT, LOGO_CID } from "./logo.ts";

export type CredentialsEmailInput = {
  memberName: string;
  teamName: string;
  loginEmail: string;
  temporaryPassword: string;
  portalUrl: string;
  whatsappUrl: string | null;
  contactEmail: string | null;
};

// Colores del diseño del correo de bienvenida. Los clientes de correo no admiten variables CSS.
const BRAND = { ink: "#191919", pink: "#ea4899", cyan: "#12b1e7", panel: "#201d2e", raised: "#2b2740", line: "#3a3550" };

export function credentialsEmail(input: CredentialsEmailInput) {
  const name = escapeHtml(input.memberName);
  const team = escapeHtml(input.teamName);
  const email = escapeHtml(input.loginEmail);
  const password = escapeHtml(input.temporaryPassword);
  const portal = escapeHtml(input.portalUrl);
  const whatsapp = input.whatsappUrl ? escapeHtml(input.whatsappUrl) : null;
  const contact = input.contactEmail ? escapeHtml(input.contactEmail) : null;
  const subject = "Ya eres parte de Hult Prize at UNI 2027";

  const button = (href: string, label: string, filled: boolean) =>
    `<a href="${href}" style="display:inline-block;margin:0 10px 10px 0;padding:13px 22px;border-radius:4px;font-size:15px;font-weight:700;text-decoration:none;${
      filled
        ? `background:${BRAND.pink};border:1px solid ${BRAND.pink};color:${BRAND.ink};`
        : `background:${BRAND.raised};border:1px solid ${BRAND.line};color:#ffffff;`
    }">${label}</a>`;
  const field = (label: string, value: string, extra = "") =>
    `<p style="margin:0;font-size:12px;line-height:1.5;color:#a9a5b8;">${label}</p><p style="margin:2px 0 0;font-size:16px;line-height:1.5;font-weight:700;color:#ffffff;word-break:break-all;${extra}">${value}</p>`;

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#0f0f0f;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0f0f0f;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:${BRAND.ink};border-radius:8px;overflow:hidden;">
<tr><td bgcolor="#7f8bc8" style="padding:32px 36px;background-color:#7f8bc8;background-image:linear-gradient(90deg,${BRAND.cyan},${BRAND.pink});">
<img src="cid:${LOGO_CID}" alt="Hult Prize at UNI" width="83" height="56" style="display:block;height:56px;width:83px;border:0;">
<h1 style="margin:20px 0 0;font-size:28px;line-height:1.2;color:${BRAND.ink};">Ya eres parte de Hult Prize at UNI 2027</h1>
</td></tr>
<tr><td style="padding:30px 36px 0;"><p style="margin:0;font-size:16px;line-height:1.6;color:#d6d4de;">Hola ${name}, tu postulación fue admitida. Con estos datos entras a tu portal de participante, donde subirás los entregables de tu equipo <strong style="color:#ffffff;">${team}</strong>.</p></td></tr>
<tr><td style="padding:22px 36px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.panel};border:1px solid ${BRAND.line};border-radius:4px;">
<tr><td style="padding:18px 20px 12px;">${field("Usuario", email)}</td></tr>
<tr><td style="padding:0 20px 18px;">${field("Contraseña temporal", password, "font-family:'Courier New',monospace;font-size:19px;letter-spacing:.06em;")}</td></tr>
</table></td></tr>
<tr><td style="padding:22px 36px 0;">${button(portal, "Entrar al portal", true)}${whatsapp ? button(whatsapp, "Unirme a la comunidad de WhatsApp", false) : ""}</td></tr>
<tr><td style="padding:10px 36px 0;"><p style="margin:0;font-size:14px;line-height:1.6;color:#d6d4de;">${escapeHtml(TEAM_GROUP_NOTICE)}</p></td></tr>
<tr><td style="padding:14px 36px 34px;"><p style="margin:0;font-size:13px;line-height:1.6;color:#8f8c9b;">No compartas este correo. Si no te inscribiste en Hult Prize at UNI, ignóralo.${contact ? ` Consultas: <a href="mailto:${contact}" style="color:#d6d4de;">${contact}</a>` : ""}</p></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `Hola ${input.memberName},`,
    "",
    `Tu postulación con el equipo "${input.teamName}" a Hult Prize at UNI 2027 fue admitida.`,
    "",
    "Con estos datos entras a tu portal de participante:",
    `Usuario: ${input.loginEmail}`,
    `Contraseña temporal: ${input.temporaryPassword}`,
    "",
    `Portal: ${input.portalUrl}`,
    ...(input.whatsappUrl ? [`Comunidad de WhatsApp: ${input.whatsappUrl}`] : []),
    "",
    TEAM_GROUP_NOTICE,
    "",
    "No compartas este correo. Si no te inscribiste en Hult Prize at UNI, ignóralo.",
    ...(input.contactEmail ? [`Consultas: ${input.contactEmail}`] : []),
  ].join("\n");

  return { subject, html, text, attachments: [LOGO_ATTACHMENT] };
}
