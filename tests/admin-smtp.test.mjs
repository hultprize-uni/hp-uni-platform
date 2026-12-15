import test from "node:test";
import assert from "node:assert/strict";
import { smtpSettings } from "../lib/email/smtp-settings.ts";

const gmail = { GMAIL_USER: "cuenta@gmail.com", GMAIL_APP_PASSWORD: "clave" };
const domain = { SMTP_HOST: "smtp.example.org", SMTP_USER: "usuario", SMTP_PASSWORD: "clave", MAIL_FROM_ADDRESS: "inscripciones@example.org" };

test("the own domain takes precedence over gmail", () => {
  const settings = smtpSettings({ ...gmail, ...domain });
  assert.equal(settings.from, "inscripciones@example.org");
  assert.equal(settings.transport.host, "smtp.example.org");
});

test("gmail is used while the own domain is incomplete", () => {
  const settings = smtpSettings({ ...gmail, ...domain, SMTP_PASSWORD: "" });
  assert.equal(settings.from, "cuenta@gmail.com");
  assert.equal(settings.transport.host, "smtp.gmail.com");
});

test("mail is not configured without credentials", () => {
  assert.equal(smtpSettings({}), null);
});
