import "server-only";

import { isMailConfigured, sendMail } from "@/lib/email/mailer";
import type { RegistrationEmailProvider } from "./confirmation-email";

const noopLoggerProvider: RegistrationEmailProvider = {
  async send(message) {
    console.info(
      `[REGISTRATION_CONFIRMATION_SKIPPED] SMTP no configurado; confirmación pendiente para ${message.to}`
    );
  },
};

const smtpRegistrationProvider: RegistrationEmailProvider = {
  async send(message) {
    await sendMail(message);
  },
};

export function getRegistrationEmailProvider(): RegistrationEmailProvider {
  return isMailConfigured() ? smtpRegistrationProvider : noopLoggerProvider;
}
