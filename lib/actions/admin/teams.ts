"use server";

// Aceptar una postulación y entregar las credenciales (NEC-06, NEC-08), y reenviarlas si hace falta.
// Toda acción llama primero a requireRole("ADMIN") y valida con Zod.
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { canAdmit, canTransition, NEEDS_TEAM_MESSAGE } from "@/lib/admin/team-review";
import { deliverCredentials, teamForDelivery } from "@/lib/admin/credentials-delivery";
import { isMailConfigured } from "@/lib/email/mailer";
import { fail, INVALID, teamIdSchema } from "./team-action-utils";

async function acceptAndSend(teamId: string, options: { resend: boolean }): Promise<ActionResult> {
  if (!isMailConfigured())
    return { success: false, message: "El envío de correos no está configurado. No se realizó ningún cambio." };

  const team = await prisma.team.findUnique({ where: { id: teamId }, select: teamForDelivery });
  if (!team) return { success: false, message: "La postulación ya no existe." };
  if (!team.members.length) return { success: false, message: "La postulación no tiene integrantes con cuenta." };

  if (options.resend) {
    if (team.status !== "ACEPTADA")
      return { success: false, message: "Solo se pueden reenviar credenciales a postulaciones aceptadas." };
  } else {
    if (team.status === "ACEPTADA" && team.credentialsSentAt)
      return { success: true, message: "La postulación ya estaba aceptada." };
    if (team.status !== "ACEPTADA" && !canAdmit(team.members.length))
      return { success: false, message: NEEDS_TEAM_MESSAGE };
    if (team.status !== "ACEPTADA" && !canTransition(team.status, "ACEPTADA"))
      return { success: false, message: "La postulación no se puede aceptar en su estado actual." };
  }

  const failed = await deliverCredentials(team);
  if (failed.length) {
    return {
      success: false,
      message: `No se pudo enviar el correo a: ${failed.join(", ")}. El estado de la postulación no cambió; reintenta la acción.`,
    };
  }

  const now = new Date();
  await prisma.team.update({
    where: { id: team.id },
    data: { status: "ACEPTADA", statusUpdatedAt: now, credentialsSentAt: now },
  });
  revalidatePath("/admin", "layout");
  return {
    success: true,
    message: options.resend
      ? `Credenciales reenviadas a ${team.members.length} integrante(s).`
      : `Postulación aceptada. Se enviaron las credenciales a ${team.members.length} integrante(s).`,
  };
}

export async function acceptTeamAction(input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = teamIdSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID };
  try {
    return await acceptAndSend(parsed.data.teamId, { resend: false });
  } catch (error) {
    return fail(error, "ACCEPT_TEAM_ERROR");
  }
}

export async function resendCredentialsAction(input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = teamIdSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID };
  try {
    return await acceptAndSend(parsed.data.teamId, { resend: true });
  } catch (error) {
    return fail(error, "RESEND_CREDENTIALS_ERROR");
  }
}
