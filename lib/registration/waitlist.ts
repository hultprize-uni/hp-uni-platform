import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "../prisma.ts";
import { REGISTRATION_CLOSE_ISO } from "../site-config.ts";
import { MAX_TEAM_MEMBERS, UNI_EMAIL_DOMAINS } from "../validations/team-schema.ts";
import type { RegistrationMember } from "./team-registration-service";

const pending = {
  assignedAt: null,
  user: { role: "POSTULANTE", teamId: null },
} satisfies Prisma.WaitlistEntryWhereInput;
const institutionalEmail = UNI_EMAIL_DOMAINS.map((domain) => ({ email: { endsWith: domain } }));

async function inWaitlistTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    // Las altas, verificaciones y el cron comparten el mismo bloqueo entre instancias.
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(4886712027::bigint)`;
    return work(tx);
  });
}

async function matchTeam(tx: Prisma.TransactionClient, now: Date) {
  const afterClose = REGISTRATION_CLOSE_ISO !== null && now.getTime() >= Date.parse(REGISTRATION_CLOSE_ISO);
  const nextEntries = {
    select: { userId: true },
    orderBy: [{ queuedAt: "asc" }, { userId: "asc" }],
    take: MAX_TEAM_MEMBERS + 1,
  } satisfies Prisma.WaitlistEntryFindManyArgs;

  const verified = await tx.waitlistEntry.findMany({
    ...nextEntries,
    where: { ...pending, uniVerifiedAt: { not: null }, user: { ...pending.user, OR: institutionalEmail } },
  });
  if (!verified.length) return null;

  const others = await tx.waitlistEntry.findMany({
    ...nextEntries,
    where: { ...pending, user: { ...pending.user, NOT: institutionalEmail } },
  });
  const available = verified.length + others.length;
  if (available < (afterClose ? 2 : MAX_TEAM_MEMBERS)) return null;

  // Si quedan cinco al cierre y hay dos alumnos UNI, formar 3 y 2 evita dejar a una persona sola.
  const size = afterClose && available === MAX_TEAM_MEMBERS + 1 && verified.length >= 2 ? MAX_TEAM_MEMBERS - 1 : MAX_TEAM_MEMBERS;
  const [leader, ...companions] = [verified[0], ...others, ...verified.slice(1)].slice(0, size);
  const ids = [leader, ...companions].map(({ userId }) => userId);
  const team = await tx.team.create({
    data: { name: `Equipo de lista de espera ${leader.userId.slice(0, 8).toUpperCase()}` },
    select: { id: true, name: true },
  });

  const linked = await tx.user.updateMany({
    where: { id: { in: ids }, teamId: null, role: "POSTULANTE" },
    data: { teamId: team.id, isLeader: false },
  });
  if (linked.count !== ids.length) throw new Error("Cambió la disponibilidad de un postulante.");
  await tx.user.update({ where: { id: leader.userId }, data: { isLeader: true } });
  await tx.waitlistEntry.updateMany({ where: { userId: { in: ids } }, data: { assignedAt: now } });
  return { team, ids };
}

export function enqueueIndividual(member: RegistrationMember & { authUserId: string }) {
  return inWaitlistTransaction(async (tx) => {
    await tx.user.create({
      data: {
        id: member.authUserId,
        name: member.name,
        email: member.email,
        universityCode: member.universityCode,
        phone: member.phone,
        waitlistEntry: { create: {} },
      },
    });
    const match = await matchTeam(tx, new Date());
    return match?.ids.includes(member.authUserId) ? match.team : null;
  });
}

export function verifyUniWaitlistEntry(verificationHash: string) {
  return inWaitlistTransaction(async (tx) => {
    const now = new Date();
    const entry = await tx.waitlistEntry.findUnique({
      where: { verificationHash },
      select: { userId: true },
    });
    if (!entry) return "invalid" as const;

    const verified = await tx.waitlistEntry.updateMany({
      where: {
        ...pending,
        userId: entry.userId,
        verificationHash,
        verificationExpiresAt: { gt: now },
        uniVerifiedAt: null,
        user: { ...pending.user, OR: institutionalEmail },
      },
      data: { uniVerifiedAt: now, verificationHash: null, verificationExpiresAt: null },
    });
    if (!verified.count) return "invalid" as const;
    const matched = await matchTeam(tx, now);
    return matched?.ids.includes(entry.userId) ? "assigned" as const : "waiting" as const;
  });
}

export async function processWaitlist(now = new Date()) {
  for (let count = 0; count < 50; count++) {
    const matched = await inWaitlistTransaction((tx) => matchTeam(tx, now));
    if (!matched) return count;
  }
  return 50;
}
