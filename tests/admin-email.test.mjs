import test from "node:test";
import assert from "node:assert/strict";
import { credentialsEmail, escapeHtml } from "../lib/email/credentials-email.ts";

test("credentials email escapes member data and includes what the participant needs", () => {
  const mail = credentialsEmail({
    memberName: '<script>alert("x")</script>',
    teamName: "Equipo & Co",
    loginEmail: "ana@uni.pe",
    temporaryPassword: "Abc234xyz789",
    portalUrl: "https://example.org/login",
    whatsappUrl: "https://chat.whatsapp.com/abc",
  });
  assert.ok(!mail.html.includes("<script>"));
  assert.ok(mail.html.includes("&lt;script&gt;"));
  assert.ok(mail.html.includes("Equipo &amp; Co"));
  for (const part of ["ana@uni.pe", "Abc234xyz789", "https://example.org/login", "https://chat.whatsapp.com/abc"]) {
    assert.ok(mail.html.includes(part), `html incluye ${part}`);
    assert.ok(mail.text.includes(part), `texto incluye ${part}`);
  }
  assert.equal(escapeHtml(`<>&"'`), "&lt;&gt;&amp;&quot;&#39;");
});

test("credentials email omits the WhatsApp button when no group link is configured", () => {
  const mail = credentialsEmail({
    memberName: "Ana",
    teamName: "Equipo",
    loginEmail: "ana@uni.pe",
    temporaryPassword: "Abc234xyz789",
    portalUrl: "https://example.org/login",
    whatsappUrl: null,
  });
  assert.ok(!mail.html.includes("WhatsApp"));
  assert.ok(!mail.text.includes("WhatsApp"));
});
