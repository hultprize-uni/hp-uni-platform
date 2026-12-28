import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { getContactInfo } from "../queries/public.ts";
import { smtpSettings } from "./smtp-settings.ts";

// Envío por SMTP. Variables de entorno exclusivas del servidor: SMTP_HOST, SMTP_USER, SMTP_PASSWORD y
// MAIL_FROM_ADDRESS para el dominio propio, o GMAIL_USER y GMAIL_APP_PASSWORD (contraseña de aplicación, no la
// de la cuenta). Opcional: MAIL_FROM_NAME. Las respuestas llegan al correo de contacto del CMS.

type InlineAttachment = { filename: string; cid: string; contentType: string; encoding: string; content: string };

export type MailMessage = { to: string; subject: string; html: string; text: string; attachments?: InlineAttachment[] };

export function isMailConfigured(): boolean {
  return smtpSettings(process.env) !== null;
}

let transporter: Transporter | null = null;

export async function sendMail(message: MailMessage): Promise<void> {
  const settings = smtpSettings(process.env);
  if (!settings) throw new Error("Falta la configuración de correo.");
  transporter ??= nodemailer.createTransport(settings.transport);
  await transporter.sendMail({
    from: { name: process.env.MAIL_FROM_NAME ?? "Hult Prize at UNI", address: settings.from },
    replyTo: (await getContactInfo()).email ?? undefined,
    ...message,
  });
}
