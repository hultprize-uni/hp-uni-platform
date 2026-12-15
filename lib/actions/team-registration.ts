"use server";

import { headers } from "next/headers";

import {
  teamRegistrationSchema,
  TeamRegistrationFormValues,
} from "@/lib/validations/team-schema";
import type { ActionResult } from "@/lib/actions/types";
import { registerTeam } from "@/lib/registration/team-registration-service";
import {
  createPostulanteAuthAdmin,
  prismaTeamRegistrationStore,
} from "@/lib/registration/adapters";
import { getRegistrationStatus } from "@/lib/registration/status";
import {
  extractClientIp,
  getRateLimitConfigFromEnv,
  registrationRateLimitStore,
} from "@/lib/registration/rate-limit";
import { sendRegistrationConfirmation } from "@/lib/registration/confirmation-email";
import { getRegistrationEmailProvider } from "@/lib/registration/confirmation-provider";

// Reexportado para no romper imports existentes (Issue #15: contrato movido a lib/actions/types.ts).
export type { ActionResult };

// Deuda del Sprint 1 saldada en #11; protección de apertura, rate limit y confirmación añadidos en #31.
export async function registerTeamAction(
  rawData: TeamRegistrationFormValues
): Promise<ActionResult<{ teamId: string; teamName: string }>> {
  const access = await getRegistrationStatus();
  if (!access.open) {
    return {
      success: false,
      message: access.message,
    };
  }

  const requestHeaders = await headers();
  const clientIp = extractClientIp(requestHeaders);
  const rateLimit = registrationRateLimitStore.consume(clientIp, getRateLimitConfigFromEnv());
  if (!rateLimit.allowed) {
    const minutes = Math.max(1, Math.ceil(rateLimit.retryAfterSeconds / 60));
    return {
      success: false,
      message: `Has realizado demasiados intentos de inscripción. Inténtalo nuevamente en aproximadamente ${minutes} ${minutes === 1 ? "minuto" : "minutos"}.`,
    };
  }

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
      try {
        const confirmation = await sendRegistrationConfirmation(
          {
            teamId: result.teamId,
            teamName: result.teamName,
            registrationType: data.registrationType,
            members: data.members.map((member) => ({
              name: member.fullName,
              email: member.email,
            })),
          },
          getRegistrationEmailProvider()
        );
        if (confirmation.failed.length > 0) {
          console.error("[REGISTER_TEAM_CONFIRMATION_FAILED]", {
            teamId: result.teamId,
            failedCount: confirmation.failed.length,
          });
        }
      } catch (mailError) {
        console.error("[REGISTER_TEAM_CONFIRMATION_ERROR]", mailError);
      }

      return {
        success: true,
        message:
          data.registrationType === "TEAM"
            ? `¡El equipo "${result.teamName}" se ha registrado exitosamente!`
            : data.matchProfile?.lookingForTeam
              ? "¡Te inscribiste! Con tus respuestas buscaremos un equipo para ti."
              : "¡Tu inscripción individual ha sido registrada con éxito!",
        data: { teamId: result.teamId, teamName: result.teamName },
      };
    }

    const messages = {
      DUPLICATE: "Uno de los correos ya se encuentra registrado.",
      DUPLICATE_CODE: "Uno de los códigos UNI ya se encuentra registrado. Si crees que es un error, escríbenos.",
      UNAVAILABLE: "El servicio no está disponible en este momento. Inténtalo más tarde.",
      ROLLED_BACK: "No se completó la inscripción y no se guardó ningún dato. Inténtalo nuevamente.",
      RECONCILIATION_REQUIRED:
        "No pudimos confirmar tu inscripción. No vuelvas a enviarla: escríbenos para revisarla.",
    };
    if (result.code === "RECONCILIATION_REQUIRED") {
      console.error("[REGISTER_TEAM_RECONCILIATION_REQUIRED]", {
        registrationType: data.registrationType,
        memberCount: data.members.length,
        timestamp: new Date().toISOString(),
      });
    }
    // Mensaje genérico: no se indica qué correo o código existe (evita enumeración de cuentas).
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
