import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mock, test } from "node:test";
import nodemailer from "nodemailer";

// Ejecutar solo sobre una base local vacía y migrada, dedicada a esta prueba.
const databaseUrl = new URL(process.env.DATABASE_URL || "postgresql://localhost/unspecified");
const testDatabase = ["localhost", "127.0.0.1"].includes(databaseUrl.hostname)
  && /^\/registration_test_[a-z0-9]+$/.test(databaseUrl.pathname);

test("lista de espera: verifica UNI y asigna equipos sin duplicar postulantes", { skip: !testDatabase }, async () => {
  const closesAt = new Date(Date.now() + 60_000);
  process.env.NEXT_PUBLIC_REGISTRATION_CLOSE_ISO = closesAt.toISOString();
  process.env.NEXT_PUBLIC_SITE_URL = "https://example.org";
  process.env.GMAIL_USER = "fixture@example.org";
  process.env.GMAIL_APP_PASSWORD = "fixture-only";
  const sendMail = mock.fn(async () => {});
  const transport = mock.method(nodemailer, "createTransport", () => ({ sendMail }));
  const { prisma } = await import("../lib/prisma.ts");
  const { enqueueIndividual, processWaitlist } = await import("../lib/registration/waitlist.ts");
  const { confirmUniVerification, requestUniVerification } = await import("../lib/registration/uni-verification.ts");

  try {
    assert.equal(await prisma.waitlistEntry.count(), 0, "Se requiere una base vacía para la lista");
    const enqueue = async (email, universityCode) => {
      const authUserId = randomUUID();
      await enqueueIndividual({ authUserId, name: email, email, phone: "987654321", universityCode });
      return authUserId;
    };
    async function prepareLink(userId, expiresAt) {
      const token = randomBytes(32).toString("base64url");
      await prisma.waitlistEntry.update({
        where: { userId },
        data: { verificationHash: createHash("sha256").update(token).digest("hex"), verificationExpiresAt: expiresAt },
      });
      return token;
    }

    const externalIds = await Promise.all([
      enqueue("a@example.com", "20231234A"),
      enqueue("b@example.com"),
      enqueue("c@example.com"),
      enqueue("d@example.com"),
      enqueue("e@example.com"),
    ]);
    const anchor = await enqueue("anchor@uni.pe");
    assert.equal(await prisma.team.count(), 0);
    const expired = await prepareLink(anchor, new Date(Date.now() - 1));
    assert.equal(await confirmUniVerification(expired), "invalid");
    assert.equal(await prisma.team.count(), 0);

    assert.equal(await requestUniVerification("a@example.com"), false);
    assert.equal(await requestUniVerification("anchor@uni.pe"), true);
    assert.equal(await requestUniVerification("anchor@uni.pe"), false);
    assert.equal(sendMail.mock.callCount(), 1);
    const message = sendMail.mock.calls[0].arguments[0];
    assert.equal(message.to, "anchor@uni.pe");
    const verificationUrl = new URL(message.text.split("\n\n")[1]);
    assert.equal(verificationUrl.pathname, "/registro/verificar-uni");
    const valid = verificationUrl.searchParams.get("token");
    const confirmations = await Promise.all([confirmUniVerification(valid), confirmUniVerification(valid)]);
    assert.deepEqual(confirmations.sort(), ["assigned", "invalid"]);
    const full = await prisma.team.findFirstOrThrow({ include: { members: true } });
    assert.equal(full.members.length, 4);
    assert.equal(full.members.find(({ isLeader }) => isLeader)?.id, anchor);
    assert.equal(await prisma.user.count({ where: { id: { in: externalIds }, teamId: null } }), 2);

    const secondAnchor = await enqueue("second@uni.edu.pe");
    assert.equal(await confirmUniVerification(await prepareLink(secondAnchor, closesAt)), "waiting");
    assert.equal(await prisma.team.count(), 1);
    assert.equal(await processWaitlist(new Date(closesAt.getTime() + 1)), 1);
    const partial = await prisma.team.findFirstOrThrow({ where: { id: { not: full.id } }, include: { members: true } });
    assert.equal(partial.members.length, 3);
    assert.equal(partial.members.find(({ isLeader }) => isLeader)?.id, secondAnchor);
    assert.equal(await prisma.waitlistEntry.count({ where: { assignedAt: null } }), 0);

    const thirdAnchor = await enqueue("third@uni.pe");
    assert.equal(await confirmUniVerification(await prepareLink(thirdAnchor, closesAt)), "waiting");
    await Promise.all([enqueue("f@example.com"), enqueue("g@example.com"), enqueue("h@example.com")]);
    assert.equal(await prisma.team.count(), 3);
    assert.equal(await prisma.waitlistEntry.count({ where: { assignedAt: null } }), 0);
  } finally {
    transport.mock.restore();
    await prisma.$disconnect();
  }
});
