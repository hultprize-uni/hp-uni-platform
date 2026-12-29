// Correo con el que cada jurado recibe su acceso (JUR-01). Función pura: no envía nada, solo construye asunto, HTML
// y texto plano.
import { button, escapeHtml, footerLines, layout, panel, paragraph, smallPrint } from "./layout.ts";
import { LOGO_ATTACHMENT } from "./logo.ts";

export type JuryAccessEmailInput = {
  accessName: string;
  password: string;
  portalUrl: string;
  contactEmail: string | null;
};

export function juryAccessEmail({ accessName, password, portalUrl, contactEmail }: JuryAccessEmailInput) {
  const subject = "Tu acceso como jurado de Hult Prize at UNI 2027";
  const thanks = "Gracias por evaluar a los equipos de Hult Prize at UNI 2027. Con estos datos ingresas al portal del jurado.";
  const how =
    "Calificarás a cada equipo del 1 al 5 en cuatro criterios: equipo, idea, impacto y viabilidad. Puedes corregir tus notas hasta que la directiva cierre la etapa.";
  const body = [
    paragraph(escapeHtml(thanks)),
    panel([
      { title: escapeHtml(accessName), detail: "Nombre" },
      { title: escapeHtml(password), detail: "Clave de jurado" },
    ]),
    button(escapeHtml(portalUrl), "Ingresar al portal"),
    paragraph(escapeHtml(how)),
    smallPrint("Esta clave es personal: no la compartas ni reenvíes este correo."),
  ].join("");
  const text = [
    thanks,
    "",
    `Nombre: ${accessName}`,
    `Clave de jurado: ${password}`,
    `Portal: ${portalUrl}`,
    "",
    how,
    "",
    "Esta clave es personal: no la compartas ni reenvíes este correo.",
    ...footerLines(contactEmail),
  ].join("\n");
  return { subject, html: layout(subject, body, contactEmail), text, attachments: [LOGO_ATTACHMENT] };
}
