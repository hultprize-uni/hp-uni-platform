// Correos del matchmaking (ADR 0003): invitación, equipo formado y propuesta que no se completó. Funciones
// puras: no envían nada, solo construyen asunto, HTML y texto plano.
import { escapeHtml } from "./credentials-email.ts";
import { LOGO_ATTACHMENT, LOGO_CID } from "./logo.ts";

const BRAND = { ink: "#191919", pink: "#ea4899", cyan: "#12b1e7", panel: "#201d2e", line: "#3a3550" };

const paragraph = (html: string) =>
  `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#d6d4de;">${html}</p>`;

const panel = (rows: { title: string; detail: string }[]) =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;background:${BRAND.panel};border:1px solid ${BRAND.line};border-radius:4px;">${rows
    .map(
      ({ title, detail }) =>
        `<tr><td style="padding:12px 20px;"><p style="margin:0;font-size:16px;line-height:1.5;font-weight:700;color:#ffffff;">${title}</p><p style="margin:2px 0 0;font-size:14px;line-height:1.5;color:#a9a5b8;word-break:break-word;">${detail}</p></td></tr>`,
    )
    .join("")}</table>`;

function layout(subject: string, body: string, contactEmail: string | null): string {
  const contact = contactEmail ? escapeHtml(contactEmail) : null;
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#0f0f0f;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0f0f0f;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:${BRAND.ink};border-radius:8px;overflow:hidden;">
<tr><td bgcolor="#7f8bc8" style="padding:32px 36px;background-color:#7f8bc8;background-image:linear-gradient(90deg,${BRAND.cyan},${BRAND.pink});">
<img src="cid:${LOGO_CID}" alt="Hult Prize at UNI" width="83" height="56" style="display:block;height:56px;width:83px;border:0;">
<h1 style="margin:20px 0 0;font-size:26px;line-height:1.25;color:${BRAND.ink};">${escapeHtml(subject)}</h1>
</td></tr>
<tr><td style="padding:30px 36px 0;">${body}</td></tr>
<tr><td style="padding:14px 36px 34px;"><p style="margin:0;font-size:13px;line-height:1.6;color:#8f8c9b;">Si no te inscribiste en Hult Prize at UNI, ignora este correo.${contact ? ` Consultas: <a href="mailto:${contact}" style="color:#d6d4de;">${contact}</a>` : ""}</p></td></tr>
</table></td></tr></table></body></html>`;
}

const footerLines = (contactEmail: string | null) => [
  "",
  "Si no te inscribiste en Hult Prize at UNI, ignora este correo.",
  ...(contactEmail ? [`Consultas: ${contactEmail}`] : []),
];

export type InvitationEmailInput = {
  memberName: string;
  teamName: string;
  origin: "SUGERIDA" | "ACORDADA";
  /** Compañeros propuestos: solo nombre de pila y perfil, sin datos de contacto. */
  teammates: { firstName: string; detail: string }[];
  url: string;
  deadline: string;
  contactEmail: string | null;
};

export function invitationEmail(input: InvitationEmailInput) {
  const suggested = input.origin === "SUGERIDA";
  const subject = suggested ? "Te proponemos un equipo" : "Confirma tu equipo";
  const intro = suggested
    ? `Armamos un equipo que combina contigo: «${input.teamName}».`
    : `Registramos que quieres formar el equipo «${input.teamName}».`;
  const rule = `Tienes hasta el ${input.deadline} para responder. El equipo se forma con quienes acepten, si son al menos dos.`;
  const url = escapeHtml(input.url);

  const body = [
    paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(intro.charAt(0).toLowerCase() + intro.slice(1))}`),
    panel(input.teammates.map((mate) => ({ title: escapeHtml(mate.firstName), detail: escapeHtml(mate.detail) }))),
    `<p style="margin:0 0 18px;"><a href="${url}" style="display:inline-block;padding:14px 26px;border-radius:4px;background:${BRAND.pink};color:${BRAND.ink};font-size:16px;font-weight:700;text-decoration:none;">Ver y responder</a></p>`,
    paragraph(escapeHtml(rule)),
  ].join("");

  const text = [
    `Hola ${input.memberName},`,
    "",
    intro,
    "",
    ...input.teammates.map((mate) => `- ${mate.firstName}: ${mate.detail}`),
    "",
    `Ver y responder: ${input.url}`,
    rule,
    ...footerLines(input.contactEmail),
  ].join("\n");

  return { subject, html: layout(subject, body, input.contactEmail), text, attachments: [LOGO_ATTACHMENT] };
}

export type TeamFormedEmailInput = {
  memberName: string;
  teamName: string;
  members: { name: string; email: string; phone: string | null; isLeader: boolean }[];
  whatsappUrl: string | null;
  contactEmail: string | null;
};

export function teamFormedEmail(input: TeamFormedEmailInput) {
  const subject = "Tu equipo está formado";
  const intro = `ya tienes equipo: «${input.teamName}». Estos son sus datos de contacto para que se organicen.`;
  const next = "La organización revisará la inscripción y te enviará el acceso al portal cuando quede admitida.";
  const rows = input.members.map((member) => ({
    name: member.isLeader ? `${member.name} (lidera)` : member.name,
    detail: [member.email, member.phone].filter(Boolean).join(" · "),
  }));

  const body = [
    paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(intro)}`),
    panel(rows.map((row) => ({ title: escapeHtml(row.name), detail: escapeHtml(row.detail) }))),
    paragraph(escapeHtml(next)),
    input.whatsappUrl
      ? paragraph(`<a href="${escapeHtml(input.whatsappUrl)}" style="color:#ffffff;">Unirme al grupo de WhatsApp</a>`)
      : "",
  ].join("");

  const text = [
    `Hola ${input.memberName},`,
    "",
    intro.charAt(0).toUpperCase() + intro.slice(1),
    "",
    ...rows.map((row) => `- ${row.name}: ${row.detail}`),
    "",
    next,
    ...(input.whatsappUrl ? [`Grupo de WhatsApp: ${input.whatsappUrl}`] : []),
    ...footerLines(input.contactEmail),
  ].join("\n");

  return { subject, html: layout(subject, body, input.contactEmail), text, attachments: [LOGO_ATTACHMENT] };
}

export function teamNotFormedEmail(input: { memberName: string; teamName: string; contactEmail: string | null }) {
  const subject = "Seguimos buscando tu equipo";
  const message = `el equipo «${input.teamName}» no llegó a completarse. No tienes que hacer nada: sigues en la lista y te escribiremos con otra propuesta.`;
  const text = [`Hola ${input.memberName},`, "", message.charAt(0).toUpperCase() + message.slice(1), ...footerLines(input.contactEmail)].join("\n");
  return {
    subject,
    html: layout(subject, paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(message)}`), input.contactEmail),
    text,
    attachments: [LOGO_ATTACHMENT],
  };
}
