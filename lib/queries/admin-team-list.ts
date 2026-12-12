import "server-only";
import { prisma } from "../prisma.ts";
import { searchTerms, type TeamKind, type TeamStatusValue } from "../admin/team-review.ts";
import { INDIVIDUAL_TEAM_PREFIX } from "../registration/individual-team.ts";
import { memberOrder, memberSelect, TEAM_PAGE_SIZE, type TeamPage } from "./admin-teams.ts";

// Listado paginado de postulaciones con búsqueda por palabras clave (NEC-05).
// Cada página que lo invoque debe llamar antes a requireRole("ADMIN").

/** Cada palabra debe aparecer en el equipo, en la descripción o en algún integrante (nombre, correo o código). */
function searchFilter(search: string | undefined) {
  const terms = searchTerms(search);
  if (!terms.length) return {};
  return {
    AND: terms.map((term) => {
      const contains = { contains: term, mode: "insensitive" as const };
      return {
        OR: [
          { name: contains },
          { projectDescription: contains },
          {
            members: {
              some: { OR: [{ name: contains }, { email: contains }, { universityCode: contains }] },
            },
          },
        ],
      };
    }),
  };
}

/** Una inscripción individual se reconoce por el prefijo del nombre con el que se guarda. */
function kindFilter(kind: TeamKind | null | undefined) {
  if (kind === "individuales") return { name: { startsWith: INDIVIDUAL_TEAM_PREFIX } };
  if (kind === "equipos") return { NOT: { name: { startsWith: INDIVIDUAL_TEAM_PREFIX } } };
  return {};
}

export async function listTeamsForReview(
  options: { search?: string; status?: TeamStatusValue | null; kind?: TeamKind | null; page?: number } = {},
): Promise<TeamPage> {
  const page = Math.max(Math.trunc(options.page ?? 1) || 1, 1);
  const where = {
    ...(options.status ? { status: options.status } : {}),
    ...kindFilter(options.kind),
    ...searchFilter(options.search),
  };
  const [rows, total] = await Promise.all([
    prisma.team.findMany({
      where,
      // Primero lo pendiente de revisión (PENDIENTE precede a los demás en el enum) y luego lo más reciente.
      orderBy: [{ status: "asc" }, { createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * TEAM_PAGE_SIZE,
      take: TEAM_PAGE_SIZE,
      select: {
        id: true,
        name: true,
        status: true,
        createdAt: true,
        credentialsSentAt: true,
        members: { orderBy: memberOrder, select: memberSelect },
      },
    }),
    prisma.team.count({ where }),
  ]);
  return {
    items: rows.map(({ createdAt, credentialsSentAt, ...row }) => ({
      ...row,
      registeredAt: createdAt.toISOString(),
      credentialsSentAt: credentialsSentAt?.toISOString() ?? null,
    })),
    total,
    page,
    pageSize: TEAM_PAGE_SIZE,
  };
}

/** Todas las postulaciones que cumplen los filtros activos, para la exportación a CSV. */
export async function listTeamsForExport(
  options: { search?: string; status?: TeamStatusValue | null; kind?: TeamKind | null } = {},
) {
  return prisma.team.findMany({
    where: {
      ...(options.status ? { status: options.status } : {}),
      ...kindFilter(options.kind),
      ...searchFilter(options.search),
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { name: true, status: true, createdAt: true, members: { orderBy: memberOrder, select: memberSelect } },
  });
}
