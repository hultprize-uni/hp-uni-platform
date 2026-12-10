import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../prisma.ts";
import { isMailConfigured, sendMail } from "../email/mailer.ts";
import { hasUniEmail } from "../validations/team-schema.ts";
import { verifyUniWaitlistEntry } from "./waitlist.ts";

const TOKEN_LIFETIME = 24 * 60 * 60 * 1000;
const RESEND_INTERVAL = 10 * 60 * 1000;

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function verificationUrl(token: string) {
  const preview = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL;
  const base = preview ? `https://${preview}` : process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org";
  const url = new URL("/registro/verificar-uni", base);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("La verificación requiere una URL pública HTTPS.");
  }
  url.searchParams.set("token", token);
  return url.href;
}

export async function requestUniVerification(email: string) {
  if (!hasUniEmail(email) || !isMailConfigured()) return false;

  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  try {
    const link = verificationUrl(token);
    const updated = await prisma.waitlistEntry.updateMany({
      where: {
        user: { email, role: "POSTULANTE", teamId: null },
        uniVerifiedAt: null,
        assignedAt: null,
        OR: [
          { verificationRequestedAt: null },
          { verificationRequestedAt: { lte: new Date(now.getTime() - RESEND_INTERVAL) } },
        ],
      },
      data: {
        verificationHash: tokenHash(token),
        verificationExpiresAt: new Date(now.getTime() + TOKEN_LIFETIME),
        verificationRequestedAt: now,
      },
    });
    if (!updated.count) return false;

    const instructions = "Confirma tu correo institucional para participar como estudiante UNI en la lista de espera de Hult Prize at UNI. El enlace caduca en 24 horas.";
    await sendMail({
      to: email,
      subject: "Confirma tu correo UNI · Hult Prize at UNI",
      text: `${instructions}\n\n${link}`,
      html: `<p>${instructions}</p><p><a href="${link}">Confirmar correo UNI</a></p>`,
    });
    return true;
  } catch {
    console.error("[WAITLIST_VERIFICATION_DELIVERY_FAILED]");
    return false;
  }
}

export function confirmUniVerification(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return Promise.resolve("invalid" as const);
  return verifyUniWaitlistEntry(tokenHash(token));
}
