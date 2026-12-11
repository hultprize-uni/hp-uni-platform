"use server";

// Respuesta de un participante a su invitación. No exige sesión: las cuentas todavía no tienen contraseña, así
// que el enlace personal del correo es la credencial.
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/lib/actions/types";
import { notifySettlement } from "@/lib/matchmaking/notify";
import { invitationTokenSchema } from "@/lib/matchmaking/proposal";
import { respondToInvitation } from "@/lib/matchmaking/proposal-store";

const inputSchema = z.object({ token: invitationTokenSchema, answer: z.enum(["ACEPTADA", "RECHAZADA"]) });
const UNAVAILABLE = "Esta invitación ya no admite respuesta.";

export async function respondProposalAction(input: unknown): Promise<ActionResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: UNAVAILABLE };
  try {
    const result = await respondToInvitation(prisma, parsed.data.token, parsed.data.answer);
    revalidatePath(`/propuesta/${parsed.data.token}`);
    if (!result.accepted) return { success: false, message: UNAVAILABLE };
    const { settlement } = result;
    if (settlement) {
      revalidatePath("/admin", "layout");
      after(() => notifySettlement(settlement));
    }
    return { success: true, message: "Respuesta registrada." };
  } catch (error) {
    // Solo se registra la etiqueta: el error puede contener datos personales.
    console.error("[MATCH_RESPONSE_ERROR]", error instanceof Error ? error.name : "error");
    return { success: false, message: "No pudimos guardar tu respuesta. Inténtalo de nuevo." };
  }
}
