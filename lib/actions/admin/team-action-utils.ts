import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/actions/types";

// Piezas compartidas por las Server Actions de revisión de postulaciones. Sin "use server": un archivo con
// esa directiva solo puede exportar funciones asíncronas.

export const teamIdSchema = z.object({ teamId: z.string().uuid("Identificador inválido.") });
export const INVALID = "La postulación indicada no es válida.";
const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo nuevamente.";

export function fail(error: unknown, tag: string): ActionResult<never> {
  unstable_rethrow(error);
  // Solo se registra la etiqueta: el error puede contener datos de cuentas.
  console.error(`[${tag}]`, error instanceof Error ? error.name : "error");
  return { success: false, message: GENERIC_ERROR };
}
