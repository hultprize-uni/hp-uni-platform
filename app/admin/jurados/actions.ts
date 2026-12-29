"use server";

// Cuentas del jurado (RF-37, JUR-01): alta, renovación de la clave y retiro.
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail } from "@/lib/actions/admin/team-action-utils";
import type { ActionResult } from "@/lib/actions/types";
import { temporaryPassword } from "@/lib/admin/team-review";
import { requireRole } from "@/lib/auth/session";
import { registerJury, validateNewJury } from "@/lib/auth/jury-registration";
import { getJuryUserStore } from "@/lib/auth/jury-store";
import { juryAccessEmail } from "@/lib/email/jury-access-email";
import { sendMail } from "@/lib/email/mailer";
import { accessName } from "@/lib/jurado/access-name";
import { prisma } from "@/lib/prisma";
import { getContactInfo } from "@/lib/queries/public";
import { createCredentialsAuthAdmin, createJuryAuthAdmin } from "@/lib/supabase/admin";

/** Datos de acceso que se muestran una sola vez a la directiva; la clave no se guarda en la base. */
export type JudgeAccess = { accessName: string; password: string; portalUrl: string; emailed: boolean };

const judgeIdSchema = z.object({ judgeId: z.string().uuid(), sendEmail: z.boolean() });

const portalUrl = () =>
  `${(process.env.NEXT_PUBLIC_SITE_URL || "https://www.hultprizeuni.org").replace(/\/+$/, "")}/login/jurado`;

const newPassword = () => temporaryPassword((max) => randomInt(max));

async function access(judge: { id: string; name: string; email: string }, password: string, sendEmail: boolean): Promise<JudgeAccess> {
  const judges = await prisma.user.findMany({ where: { role: "JURADO" }, select: { name: true } });
  const name = accessName(judge.name, judges.map((row) => row.name));
  const result = { accessName: name, password, portalUrl: portalUrl(), emailed: false };
  if (!sendEmail) return result;
  try {
    const { email: contactEmail } = await getContactInfo();
    await sendMail({ to: judge.email, ...juryAccessEmail({ ...result, contactEmail }) });
    return { ...result, emailed: true };
  } catch (error) {
    // La cuenta ya existe: la directiva ve la clave en pantalla y la entrega por otro medio.
    console.error("[JURY_ACCESS_EMAIL_ERROR]", error instanceof Error ? error.name : "error");
    return result;
  }
}

const REGISTRATION_ERRORS = {
  INVALID_INPUT: "Revisa el nombre, el correo y la clave (8 caracteres como mínimo).",
  DUPLICATE: "Ya existe una cuenta con ese correo.",
  UNAVAILABLE: "El servicio no está disponible. Inténtalo más tarde.",
  ROLLED_BACK: "No se pudo crear la cuenta. Inténtalo de nuevo.",
  RECONCILIATION_REQUIRED: "No pudimos confirmar si la cuenta se creó. Revisa Supabase Auth antes de intentarlo de nuevo.",
};

/** Crea la cuenta del jurado. Sin clave indicada se genera una. */
export async function createJudgeAction(input: unknown): Promise<ActionResult<JudgeAccess>> {
  await requireRole("ADMIN"); // Siempre antes de validar, configurar o usar privilegios.
  const raw = (input ?? {}) as Record<string, unknown>;
  const typed = typeof raw.password === "string" ? raw.password.trim() : "";
  const valid = validateNewJury({ name: raw.name, email: raw.email, temporaryPassword: typed || newPassword() });
  if (!valid) return { success: false, message: REGISTRATION_ERRORS.INVALID_INPUT };
  try {
    const result = await registerJury(valid, getJuryUserStore(), createJuryAuthAdmin());
    if (!result.ok) return { success: false, message: REGISTRATION_ERRORS[result.code] };
    const data = await access({ id: result.authUserId, ...valid }, valid.temporaryPassword, raw.sendEmail === true);
    revalidatePath("/admin/jurados");
    return { success: true, message: "Cuenta de jurado creada.", data };
  } catch (error) {
    return fail(error, "CREATE_JUDGE_ERROR");
  }
}

/** Reemplaza la clave de un jurado; la anterior deja de funcionar. */
export async function renewJudgeAccessAction(input: unknown): Promise<ActionResult<JudgeAccess>> {
  await requireRole("ADMIN");
  const parsed = judgeIdSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "El jurado indicado no es válido." };
  try {
    const judge = await prisma.user.findFirst({
      where: { id: parsed.data.judgeId, role: "JURADO" },
      select: { id: true, name: true, email: true },
    });
    if (!judge) return { success: false, message: "El jurado ya no existe." };
    const password = newPassword();
    await createCredentialsAuthAdmin().setTemporaryPassword(judge.id, password);
    return { success: true, message: "Clave renovada.", data: await access(judge, password, parsed.data.sendEmail) };
  } catch (error) {
    return fail(error, "RENEW_JUDGE_ACCESS_ERROR");
  }
}

/** Retira la cuenta de un jurado que todavía no calificó. */
export async function removeJudgeAction(judgeId: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = z.string().uuid().safeParse(judgeId);
  if (!parsed.success) return { success: false, message: "El jurado indicado no es válido." };
  try {
    const judge = await prisma.user.findFirst({
      where: { id: parsed.data, role: "JURADO" },
      select: { _count: { select: { evaluationsGiven: true } } },
    });
    if (!judge) return { success: false, message: "El jurado ya no existe." };
    if (judge._count.evaluationsGiven > 0)
      return { success: false, message: "Este jurado ya tiene calificaciones y su cuenta no se puede quitar." };
    // Primero se retira el acceso; el registro solo se borra si la cuenta ya no existe.
    await createJuryAuthAdmin().deleteCreatedUser(parsed.data);
    await getJuryUserStore().deleteLinked(parsed.data);
    revalidatePath("/admin/jurados");
    return { success: true, message: "Jurado retirado." };
  } catch (error) {
    return fail(error, "REMOVE_JUDGE_ERROR");
  }
}
