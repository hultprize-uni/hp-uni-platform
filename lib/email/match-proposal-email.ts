// Correos del matchmaking (ADR 0003): invitación, enlace para armar equipo, equipo formado y propuesta que no se
// completó. Funciones puras: no envían nada, solo construyen asunto, HTML y texto plano.
import type { InvitationKind } from "../matchmaking/proposal.ts";
import { button, capitalize, escapeHtml, footerLines, layout, panel, paragraph } from "./layout.ts";
import { LOGO_ATTACHMENT } from "./logo.ts";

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
    ? "Quien se suma a un equipo ya admitido recibe la confirmación en un correo aparte."
    : "La organización revisará la inscripción y te avisará por correo cuando quede admitida. El acceso al portal le llega a quien lidera el equipo.";
  const rows = input.members.map((member) => ({
    name: member.isLeader ? `${member.name} (lidera)` : member.name,
    detail: [member.email, member.phone].filter(Boolean).join(" · "),
  }));

  const body = [
    paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(intro)}`),
    panel(rows.map((row) => ({ title: escapeHtml(row.name), detail: escapeHtml(row.detail) }))),
    paragraph(escapeHtml(next)),
    input.whatsappUrl
      ? paragraph(`<a href="${escapeHtml(input.whatsappUrl)}" style="color:#ffffff;">Unirme a la comunidad de WhatsApp</a>`)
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
    ...(input.whatsappUrl ? [`Comunidad de WhatsApp: ${input.whatsappUrl}`] : []),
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
