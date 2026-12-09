import "server-only";
import { prisma } from "../prisma.ts";

/**
 * Nombre visible de la cuenta en el panel. Es solo presentación: la autorización depende del rol del token.
 * Si la consulta falla, el panel muestra la parte local del correo.
 */
export async function getAdminName(authUserId: string, email: string | null): Promise<string> {
  const fallback = email?.split("@")[0] || "Directiva";
  try {
    const row = await prisma.user.findUnique({ where: { id: authUserId }, select: { name: true } });
    return row?.name.trim() || fallback;
  } catch {
    return fallback;
  }
}
