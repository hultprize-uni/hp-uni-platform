import "server-only";
import { cache } from "react";
import { prisma } from "../prisma.ts";

/** Nombre y equipo del participante en sesión; una sola consulta por solicitud aunque varias partes la pidan. */
export const getPortalUser = cache(async (authUserId: string) =>
  prisma.user.findUnique({ where: { id: authUserId }, select: { name: true, teamId: true } }),
);
