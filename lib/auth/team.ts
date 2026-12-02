import "server-only";
import { findTeamIdByUserId } from "../queries/portal.ts";
import { requireRole } from "./session";

/**
 * Equipo del postulante autenticado. Falla de forma cerrada: sin sesión o con otro rol redirige;
 * con sesión válida sin equipo devuelve null. Nunca acepta un teamId enviado por el cliente.
 */
export async function getCurrentTeamId(): Promise<string | null> {
  const session = await requireRole("POSTULANTE");
  return findTeamIdByUserId(session.authUserId);
}
