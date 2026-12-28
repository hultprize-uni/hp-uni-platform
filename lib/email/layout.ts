// Plantilla y piezas comunes de los correos. Los clientes de correo no admiten variables CSS.
import { LOGO_CID } from "./logo.ts";

/** Recordatorio al pie de los correos de admisión: el grupo por equipo es distinto de la comunidad general. */
export const TEAM_GROUP_NOTICE =
  "Importante: mantente al pendiente. Pronto se le asignará a tu equipo su propio grupo de WhatsApp.";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const BRAND = { ink: "#191919", pink: "#ea4899", cyan: "#12b1e7", panel: "#201d2e", line: "#3a3550" };

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const button = (href: string, label: string) =>
  `<p style="margin:0 0 18px;"><a href="${href}" style="display:inline-block;padding:14px 26px;border-radius:4px;background:${BRAND.pink};color:${BRAND.ink};font-size:16px;font-weight:700;text-decoration:none;">${label}</a></p>`;

export const paragraph = (html: string) =>
  `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#d6d4de;">${html}</p>`;

export const smallPrint = (text: string) =>
  `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#a9a5b8;">${escapeHtml(text)}</p>`;

export const panel = (rows: { title: string; detail: string }[]) =>
  `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;background:${BRAND.panel};border:1px solid ${BRAND.line};border-radius:4px;">${rows
    .map(
      ({ title, detail }) =>
        `<tr><td style="padding:12px 20px;"><p style="margin:0;font-size:16px;line-height:1.5;font-weight:700;color:#ffffff;">${title}</p><p style="margin:2px 0 0;font-size:14px;line-height:1.5;color:#a9a5b8;word-break:break-word;">${detail}</p></td></tr>`,
    )
    .join("")}</table>`;

export function layout(subject: string, body: string, contactEmail: string | null): string {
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

export const footerLines = (contactEmail: string | null) => [
  "",
  "Si no te inscribiste en Hult Prize at UNI, ignora este correo.",
  ...(contactEmail ? [`Consultas: ${contactEmail}`] : []),
];
