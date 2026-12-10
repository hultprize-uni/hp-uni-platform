import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

// Envío por Gmail con una contraseña de aplicación (no la contraseña de la cuenta).
// Variables de entorno exclusivas del servidor: GMAIL_USER, GMAIL_APP_PASSWORD y, opcionalmente, MAIL_FROM_NAME.

type InlineAttachment = { filename: string; cid: string; contentType: string; encoding: string; content: string };

export type MailMessage = { to: string; subject: string; html: string; text: string; attachments?: InlineAttachment[] };

export function isMailConfigured(): boolean {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Falta configuración de correo (GMAIL_USER y GMAIL_APP_PASSWORD).");
  transporter ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return transporter;
}

export async function sendMail(message: MailMessage): Promise<void> {
  const from = `"${process.env.MAIL_FROM_NAME ?? "Hult Prize at UNI"}" <${process.env.GMAIL_USER}>`;
  await getTransporter().sendMail({ from, ...message });
}
