// Correos de la inscripción para quienes no reciben credenciales: confirmación al inscribirse y aviso de admisión.
// Funciones puras: no envían nada, solo construyen asunto, HTML y texto plano.
import { button, capitalize, escapeHtml, footerLines, layout, paragraph, smallPrint, TEAM_GROUP_NOTICE } from "./layout.ts";
import { LOGO_ATTACHMENT } from "./logo.ts";

const COMMUNITY_LABEL = "Unirme a la comunidad de WhatsApp";

export type RegistrationEmailInput = {
  memberName: string;
  /** Quien lidera el equipo, o `null` en una inscripción individual. */
  leaderName: string | null;
  isLeader: boolean;
  /** Plazo y página para armar equipo por cuenta propia; `null` si el plazo ya venció. Solo en individuales. */
  selfTeam: { deadline: string; url: string } | null;
  whatsappUrl: string | null;
  contactEmail: string | null;
};

/**
 * No incluye el nombre del equipo: es texto libre de un formulario público y el correo llega a direcciones que
 * todavía nadie ha comprobado.
 */
export function registrationEmail(input: RegistrationEmailInput) {
  const subject = "Recibimos tu inscripción";
  const intro = !input.leaderName
    ? "recibimos tu inscripción individual en Hult Prize at UNI 2027."
    : input.isLeader
      ? "recibimos la inscripción de tu equipo en Hult Prize at UNI 2027."
      : `recibimos la inscripción en Hult Prize at UNI 2027 del equipo que lidera ${input.leaderName}, del que eres parte.`;
  const next = input.leaderName
    ? "La organización la revisará y les avisaremos por correo cuando el equipo quede admitido."
    : input.selfTeam
      ? `Tienes hasta el ${input.selfTeam.deadline} para armar tu propio equipo con otras personas inscritas. Pasado ese plazo, la organización formará los equipos.`
      : "La organización formará tu equipo y te avisará por correo cuando quede admitido.";
  const selfTeamUrl = !input.leaderName && input.selfTeam ? input.selfTeam.url : null;
  const invite = "Mientras tanto, únete a la comunidad de Hult Prize at UNI en WhatsApp para enterarte de todas las novedades.";

  const body = [
    paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(intro)}`),
    paragraph(escapeHtml(next)),
    ...(selfTeamUrl
      ? [paragraph(`¿Ya sabes con quiénes? <a href="${escapeHtml(selfTeamUrl)}" style="color:#ffffff;font-weight:700;">Armar mi equipo</a>`)]
      : []),
    ...(input.whatsappUrl ? [paragraph(escapeHtml(invite)), button(escapeHtml(input.whatsappUrl), COMMUNITY_LABEL)] : []),
  ].join("");
  const text = [
    `Hola ${input.memberName},`,
    "",
    capitalize(intro),
    next,
    ...(selfTeamUrl ? [`Armar mi equipo: ${selfTeamUrl}`] : []),
    ...(input.whatsappUrl ? ["", invite, `${COMMUNITY_LABEL}: ${input.whatsappUrl}`] : []),
    ...footerLines(input.contactEmail),
  ].join("\n");
  return { subject, html: layout(subject, body, input.contactEmail), text, attachments: [LOGO_ATTACHMENT] };
}

export type AdmittedEmailInput = {
  memberName: string;
  teamName: string;
  whatsappUrl: string | null;
  contactEmail: string | null;
};

/** Aviso de admisión para quienes no lideran. Quien lidera recibe `credentialsEmail`. */
export function admittedEmail(input: AdmittedEmailInput) {
  const subject = "Ya eres parte de Hult Prize at UNI 2027";
  const intro = `tu inscripción fue admitida y ya participas con el equipo «${input.teamName}».`;
  const access = "Quien lidera el equipo recibe el acceso al portal, donde se suben los entregables.";
  const body = [
    paragraph(`Hola ${escapeHtml(input.memberName)}, ${escapeHtml(intro)}`),
    paragraph(escapeHtml(access)),
    input.whatsappUrl ? button(escapeHtml(input.whatsappUrl), COMMUNITY_LABEL) : "",
    smallPrint(TEAM_GROUP_NOTICE),
  ].join("");
  const text = [
    `Hola ${input.memberName},`,
    "",
    capitalize(intro),
    access,
    ...(input.whatsappUrl ? ["", `${COMMUNITY_LABEL}: ${input.whatsappUrl}`] : []),
    "",
    TEAM_GROUP_NOTICE,
    ...footerLines(input.contactEmail),
  ].join("\n");
  return { subject, html: layout(subject, body, input.contactEmail), text, attachments: [LOGO_ATTACHMENT] };
}
