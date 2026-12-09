// Contenido del correo de aceptación (NEC-08, PTE-01): credenciales del portal, enlace del portal y grupo
// de WhatsApp. Función pura: no envía nada, solo construye asunto, HTML y texto plano.

export type CredentialsEmailInput = {
  memberName: string;
  teamName: string;
  loginEmail: string;
  temporaryPassword: string;
  portalUrl: string;
  whatsappUrl: string | null;
};

const BRAND = { ink: "#191919", pink: "#ea4899", pinkSoft: "#f384bc", navy: "#292563", card: "#201d2e" };

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function credentialsEmail(input: CredentialsEmailInput): { subject: string; html: string; text: string } {
  const name = escapeHtml(input.memberName);
  const team = escapeHtml(input.teamName);
  const email = escapeHtml(input.loginEmail);
  const password = escapeHtml(input.temporaryPassword);
  const portal = escapeHtml(input.portalUrl);
  const whatsapp = input.whatsappUrl ? escapeHtml(input.whatsappUrl) : null;
  const subject = "Tu postulación a Hult Prize at UNI 2027 fue aceptada";

  const button = (href: string, label: string, filled: boolean) =>
    `<a href="${href}" style="display:inline-block;margin:6px 8px 6px 0;padding:14px 26px;border-radius:6px;font-size:15px;font-weight:700;text-decoration:none;${
      filled
        ? `background:${BRAND.pink};color:${BRAND.ink};`
        : `border:1px solid ${BRAND.pinkSoft};color:${BRAND.pinkSoft};`
    }">${label}</a>`;

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.ink};font-family:'Space Grotesk',Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.ink};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${BRAND.card};border:1px solid #ffffff1f;border-radius:10px;">
<tr><td style="padding:28px 32px 0;"><p style="margin:0;font-size:13px;letter-spacing:.18em;color:${BRAND.pinkSoft};font-weight:700;">HULT PRIZE AT UNI 2027</p></td></tr>
<tr><td style="padding:14px 32px 0;"><h1 style="margin:0;font-size:26px;line-height:1.2;color:#ffffff;">Tu postulación fue aceptada</h1></td></tr>
<tr><td style="padding:16px 32px 0;"><p style="margin:0;font-size:16px;line-height:1.6;color:#ffffffbf;">Hola ${name}, el equipo <strong style="color:#ffffff;">${team}</strong> ya forma parte de Hult Prize at UNI 2027. Estas son tus credenciales para ingresar al portal del participante.</p></td></tr>
<tr><td style="padding:22px 32px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.ink};border:1px solid ${BRAND.pink};border-radius:8px;">
<tr><td style="padding:16px 20px 4px;font-size:12px;letter-spacing:.12em;color:${BRAND.pinkSoft};font-weight:700;">USUARIO</td></tr>
<tr><td style="padding:0 20px 12px;font-size:17px;color:#ffffff;word-break:break-all;">${email}</td></tr>
<tr><td style="padding:4px 20px 4px;font-size:12px;letter-spacing:.12em;color:${BRAND.pinkSoft};font-weight:700;">CONTRASEÑA TEMPORAL</td></tr>
<tr><td style="padding:0 20px 18px;font-size:20px;color:#ffffff;font-family:'Courier New',monospace;letter-spacing:.08em;">${password}</td></tr>
</table></td></tr>
<tr><td style="padding:22px 32px 0;">${button(portal, "Ingresar al portal", true)}${whatsapp ? button(whatsapp, "Unirme al grupo de WhatsApp", false) : ""}</td></tr>
<tr><td style="padding:22px 32px 30px;"><p style="margin:0;font-size:13px;line-height:1.6;color:#ffffff8c;">Por seguridad, cambia la contraseña la primera vez que ingreses y no compartas este correo. Si no esperabas este mensaje, ignóralo.</p></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `Hola ${input.memberName},`,
    "",
    `Tu postulación con el equipo "${input.teamName}" a Hult Prize at UNI 2027 fue aceptada.`,
    "",
    "Credenciales del portal del participante:",
    `Usuario: ${input.loginEmail}`,
    `Contraseña temporal: ${input.temporaryPassword}`,
    "",
    `Portal: ${input.portalUrl}`,
    ...(input.whatsappUrl ? [`Grupo de WhatsApp: ${input.whatsappUrl}`] : []),
    "",
    "Por seguridad, cambia la contraseña la primera vez que ingreses y no compartas este correo.",
  ].join("\n");

  return { subject, html, text };
}
