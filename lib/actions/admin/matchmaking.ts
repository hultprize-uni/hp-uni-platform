"use server";

// Registro de un grupo que ya acordó trabajar junto (ADR 0003, fase 1).
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { createTeamFromIndividuals, UnavailableMemberError } from "@/lib/matchmaking/form-team";
import { formTeamSchema } from "@/lib/matchmaking/team-formation";
import { fail } from "./team-action-utils";

export async function formTeamAction(input: unknown): Promise<ActionResult<{ teamId: string }>> {
  await requireRole("ADMIN");
  const parsed = formTeamSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  try {
    const data = await createTeamFromIndividuals(prisma, parsed.data);
    revalidatePath("/admin", "layout");
    return { success: true, message: "Equipo creado.", data };
  } catch (error) {
    if (error instanceof UnavailableMemberError) {
      revalidatePath("/admin", "layout");
      return {
        success: false,
        message: "Alguna de estas personas ya no está disponible. Revisa la lista actualizada e inténtalo de nuevo.",
      };
    }
    return fail(error, "FORM_TEAM_ERROR");
  }
}
