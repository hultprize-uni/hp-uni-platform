"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { canTransition } from "@/lib/admin/team-review";
import { fail, INVALID, teamIdSchema } from "./team-action-utils";

/** El rechazo es reversible: la postulación puede volver a aceptarse con acceptTeamAction. */
export async function rejectTeamAction(input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = teamIdSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID };
  try {
    const team = await prisma.team.findUnique({ where: { id: parsed.data.teamId }, select: { status: true } });
    if (!team) return { success: false, message: "La postulación ya no existe." };
    if (!canTransition(team.status, "RECHAZADA")) return { success: true, message: "La postulación ya estaba rechazada." };
    await prisma.team.update({
      where: { id: parsed.data.teamId },
      data: { status: "RECHAZADA", statusUpdatedAt: new Date() },
    });
    revalidatePath("/admin", "layout");
    return { success: true, message: "Postulación rechazada. Se puede volver a aceptar en cualquier momento." };
  } catch (error) {
    return fail(error, "REJECT_TEAM_ERROR");
  }
}
