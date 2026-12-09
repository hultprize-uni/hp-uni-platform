"use server";

import {
  hasUniEmail,
  teamRegistrationSchema,
  type TeamRegistrationFormValues,
} from "@/lib/validations/team-schema";
import type { ActionResult } from "@/lib/actions/types";
import { registerTeam } from "@/lib/registration/team-registration-service";
import { requestUniVerification } from "@/lib/registration/uni-verification";
import {
  createPostulanteAuthAdmin,
  prismaTeamRegistrationStore,
} from "@/lib/registration/adapters";

// Reexportado para no romper imports existentes (Issue #15: contrato movido a lib/actions/types.ts).
export type { ActionResult };

// Deuda del Sprint 1 saldada en #11: se persiste con el esquema real de Prisma (Team + User),
// sin `prisma as any` y sin el fallback que respondía éxito sin guardar.
export async function registerTeamAction(
  rawData: TeamRegistrationFormValues
): Promise<ActionResult<{ teamId: string | null; teamName: string | null }>> {
  const validationResult = teamRegistrationSchema.safeParse(rawData);

  if (!validationResult.success) {
    const formattedErrors = validationResult.error.flatten().fieldErrors;
    return {
      success: false,
      message: "Error de validación en los datos enviados",
      errors: formattedErrors as Record<string, string[]>,
    };
  }

  const data = validationResult.data;

  try {
    const result = await registerTeam(data, prismaTeamRegistrationStore, createPostulanteAuthAdmin());

    if (result.ok) {
      const resultData = { teamId: result.teamId, teamName: result.teamName };
      if (data.registrationType === "INDIVIDUAL") {
        const email = data.members[0].email;
        let message = "Te anotaste en la lista de espera. El sistema te asignará un equipo cuando haya suficientes postulantes y un estudiante UNI verificado.";
        if (hasUniEmail(email)) {
          const sent = await requestUniVerification(email);
          message = sent
            ? "Te anotaste en la lista de espera. Revisa tu correo institucional para verificarlo."
            : "Te anotaste en la lista de espera. Si no recibes el correo, solicita otro enlace de verificación.";
        } else if (result.teamId) {
          message = "Ya se formó tu equipo. Su inscripción está pendiente de revisión.";
        }
        return { success: true, message, data: resultData };
      }
      return {
        success: true,
        message: `¡El equipo "${result.teamName}" se ha registrado exitosamente!`,
        data: resultData,
      };
    }

    const messages = {
      DUPLICATE: "Uno de los correos ya se encuentra registrado.",
      UNAVAILABLE: "El servicio no está disponible en este momento. Inténtalo más tarde.",
      ROLLED_BACK: "No se completó la inscripción y no se guardó ningún dato. Inténtalo nuevamente.",
      RECONCILIATION_REQUIRED:
        "No pudimos confirmar tu inscripción. No vuelvas a enviarla: escríbenos para revisarla.",
    };
    if (result.code === "RECONCILIATION_REQUIRED") console.error("[REGISTER_TEAM_RECONCILIATION_REQUIRED]");
    // Mensaje genérico: no se indica qué correo existe (evita enumeración de cuentas).
    return { success: false, message: messages[result.code] };
  } catch (error) {
    // Configuración faltante (p. ej. SUPABASE_SERVICE_ROLE_KEY): no se creó nada.
    console.error("[REGISTER_TEAM_ACTION_ERROR]:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al procesar la inscripción.",
    };
  }
}
