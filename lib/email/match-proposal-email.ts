// Correos del matchmaking (ADR 0003): invitación, enlace para armar equipo, equipo formado y propuesta que no se
// completó. Funciones puras: no envían nada, solo construyen asunto, HTML y texto plano.
import type { InvitationKind } from "../matchmaking/proposal.ts";
import { escapeHtml } from "./credentials-email.ts";
import { LOGO_ATTACHMENT, LOGO_CID } from "./logo.ts";

const BRAND = { ink: "#191919", pink: "#ea4899", cyan: "#12b1e7", panel: "#201d2e", line: "#3a3550" };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const button = (href: string, label: string) =>
  `<p style="margin:0 0 18px;"><a href="${href}" style="display:inline-block;padding:14px 26px;border-radius:4px;background:${BRAND.pink};color:${BRAND.ink};font-size:16px;font-weight:700;text-decoration:none;">${label}</a></p>`;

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
  kind: InvitationKind;
  /** Personas de la propuesta: solo nombre de pila y perfil, sin datos de contacto. */
  teammates: { firstName: string; detail: string }[];
  url: string;
  deadline: string;
  contactEmail: string | null;
};

const INVITATIONS: Record<InvitationKind, { subject: string; intro: (team: string) => string; rule: string }> = {
  SUGERIDA: {
    subject: "Te proponemos un equipo",
    intro: (team) => `armamos un equipo que combina contigo: «${team}».`,
    rule: "El equipo se forma con quienes acepten, si son al menos dos.",
  },
  ACORDADA: {
    subject: "Confirma tu equipo",
    intro: (team) => `quieren formar contigo el equipo «${team}».`,
    rule: "El equipo se forma con quienes acepten, si son al menos dos.",
  },
  UNIRSE: {
    subject: "Un equipo tiene un lugar para ti",
    intro: (team) => `el equipo «${team}» tiene un lugar libre y creemos que encajas. Estas personas lo forman:`,
    rule: "Te unes solo si tú y quien lidera el equipo aceptan.",
  },
  SUMAR: {
    subject: "Te proponemos sumar a alguien a tu equipo",
    intro: (team) => `tu equipo «${team}» tiene un lugar libre y creemos que esta persona encaja:`,
    rule: "Se suma solo si tú y esa persona aceptan.",
  },
};

export function invitationEmail(input: InvitationEmailInput) {
  const { subject, intro, rule } = INVITATIONS[input.kind];
  const greeting = intro(input.teamName);
  const deadline = `Tienes hasta el ${input.deadline} para responder. ${rule}`;
  const url = escapeHtml(input.url);

  const body = [
    paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(greeting)}`),
    panel(input.teammates.map((mate) => ({ title: escapeHtml(mate.firstName), detail: escapeHtml(mate.detail) }))),
    button(url, "Ver y responder"),
    paragraph(escapeHtml(deadline)),
  ].join("");

  const text = [
    `Hola ${input.memberName},`,
    "",
    capitalize(greeting),
    "",
    ...input.teammates.map((mate) => `- ${mate.firstName}: ${mate.detail}`),
    "",
    `Ver y responder: ${input.url}`,
    deadline,
    ...footerLines(input.contactEmail),
  ].join("\n");

  return { subject, html: layout(subject, body, input.contactEmail), text, attachments: [LOGO_ATTACHMENT] };
}

/** Enlace con el que una persona invita por su cuenta a quienes quiere en su equipo. */
export function startLinkEmail(input: { memberName: string; url: string; hours: number; contactEmail: string | null }) {
  const subject = "Arma tu equipo";
  const message = "con este enlace puedes invitar a quienes quieres en tu equipo.";
  const note = `El enlace vence en ${input.hours} horas. Si no lo pediste, ignora este correo.`;
  const body = [
    paragraph(`Hola ${escapeHtml(input.memberName)}, ${message}`),
    button(escapeHtml(input.url), "Invitar a mi equipo"),
    paragraph(escapeHtml(note)),
  ].join("");
  const text = [
    `Hola ${input.memberName},`,
    "",
    capitalize(message),
    `Invitar a mi equipo: ${input.url}`,
    note,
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
  /** Nombre de quien se sumó, cuando el equipo ya existía. */
  joined?: string;
};

export function teamFormedEmail(input: TeamFormedEmailInput) {
  const subject = input.joined ? "Tu equipo tiene un nuevo integrante" : "Tu equipo está formado";
  const intro = input.joined
    ? `${input.joined} ya es parte de «${input.teamName}». Estos son los datos de contacto del equipo.`
    : `ya tienes equipo: «${input.teamName}». Estos son sus datos de contacto para que se organicen.`;
  const next = input.joined
    ? "Quien se suma a un equipo ya admitido recibe su acceso al portal en un correo aparte."
    : "La organización revisará la inscripción y te enviará el acceso al portal cuando quede admitida.";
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
    capitalize(intro),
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
  const text = [`Hola ${input.memberName},`, "", capitalize(message), ...footerLines(input.contactEmail)].join("\n");
  return {
    subject,
    html: layout(subject, paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(message)}`), input.contactEmail),
    text,
    attachments: [LOGO_ATTACHMENT],
  };
}
