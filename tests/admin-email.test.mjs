import test from "node:test";
import assert from "node:assert/strict";
import { credentialsEmail } from "../lib/email/credentials-email.ts";
import { escapeHtml, TEAM_GROUP_NOTICE } from "../lib/email/layout.ts";
import { canSelfFormTeam } from "../lib/matchmaking/proposal.ts";
import { admittedEmail, registrationEmail } from "../lib/email/registration-email.ts";

test("credentials email escapes member data and includes what the participant needs", () => {
  const mail = credentialsEmail({
    memberName: '<script>alert("x")</script>',
    teamName: "Equipo & Co",
    loginEmail: "ana@uni.pe",
    temporaryPassword: "Abc234xyz789",
    portalUrl: "https://example.org/login",
    whatsappUrl: "https://chat.whatsapp.com/abc",
    contactEmail: "contacto@example.org",
  });
  assert.ok(!mail.html.includes("<script>"));
  assert.ok(mail.html.includes("&lt;script&gt;"));
  assert.ok(mail.html.includes("Equipo &amp; Co"));
  assert.ok(mail.html.includes('href="mailto:contacto@example.org"'));
  for (const part of ["ana@uni.pe", "Abc234xyz789", "https://example.org/login", "https://chat.whatsapp.com/abc", "contacto@example.org", TEAM_GROUP_NOTICE]) {
    assert.ok(mail.html.includes(part), `html incluye ${part}`);
    assert.ok(mail.text.includes(part), `texto incluye ${part}`);
  }
  assert.equal(escapeHtml(`<>&"'`), "&lt;&gt;&amp;&quot;&#39;");
  const [logo] = mail.attachments;
  assert.ok(mail.html.includes(`src="cid:${logo.cid}"`), "el logo viaja dentro del correo");
  assert.equal(Buffer.from(logo.content, "base64").subarray(1, 4).toString(), "PNG");
});

test("credentials email omits the WhatsApp button and the contact line when they are not configured", () => {
  const mail = credentialsEmail({
    memberName: "Ana",
    teamName: "Equipo",
    loginEmail: "ana@uni.pe",
    temporaryPassword: "Abc234xyz789",
    portalUrl: "https://example.org/login",
    whatsappUrl: null,
    contactEmail: null,
  });
  assert.ok(!mail.html.includes("comunidad de WhatsApp"));
  assert.ok(!mail.text.includes("Comunidad de WhatsApp"));
  assert.ok(!mail.html.includes("Consultas"));
  assert.ok(!mail.text.includes("Consultas"));
});

const selfTeam = { deadline: "12 de enero", url: "https://example.org/formar-equipo" };
const community = { whatsappUrl: "https://chat.whatsapp.com/abc", contactEmail: "contacto@example.org" };

test("registration email shares the community link and adapts to the registration type", () => {
  const send = (leaderName, isLeader) => registrationEmail({ memberName: "Ana <b>", leaderName, isLeader, selfTeam, ...community });
  const individual = send(null, true);
  const leader = send("Ana", true);
  const member = send("Luis", false);
  for (const mail of [individual, leader, member]) {
    assert.ok(mail.html.includes('href="https://chat.whatsapp.com/abc"'));
    assert.ok(mail.text.includes("https://chat.whatsapp.com/abc"));
    assert.ok(mail.html.includes("Ana &lt;b&gt;"));
  }
  assert.ok(individual.text.includes("inscripción individual"));
  for (const part of [individual.html, individual.text]) {
    assert.ok(part.includes("hasta el 12 de enero"));
    assert.ok(part.includes(selfTeam.url));
  }
  for (const mail of [leader, member]) assert.ok(!mail.text.includes("12 de enero"));
  assert.ok(leader.text.includes("la inscripción de tu equipo"));
  assert.ok(member.text.includes("equipo que lidera Luis"));

  const withoutLink = registrationEmail({ memberName: "Ana", leaderName: null, isLeader: true, selfTeam: null, whatsappUrl: null, contactEmail: null });
  assert.ok(!withoutLink.html.includes("WhatsApp"));
  assert.ok(withoutLink.text.includes("La organización formará tu equipo"));
  assert.equal(canSelfFormTeam(new Date("2027-01-12T23:00:00-05:00")), true);
  assert.equal(canSelfFormTeam(new Date("2027-01-13T00:00:00-05:00")), false);
});

test("admitted email announces the team group and carries no credentials", () => {
  const mail = admittedEmail({ memberName: "Luis", teamName: "Equipo & Co", ...community });
  assert.ok(mail.html.includes("Equipo &amp; Co"));
  for (const part of [mail.html, mail.text]) {
    assert.ok(part.includes(TEAM_GROUP_NOTICE));
    assert.ok(!/contraseña|usuario/i.test(part));
  }
});
