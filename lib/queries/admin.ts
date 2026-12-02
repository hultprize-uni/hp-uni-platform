import "server-only";
import { prisma } from "../prisma.ts";
import { DELIVERABLE_SLOTS } from "../deliverables/rules.ts";
import { weightedTotal } from "../evaluations/rules.ts";
import type { CriterionView } from "./jury.ts";

// Contratos de lectura del panel de administración (RF-37 a RF-40).
// Cada página que los invoque debe llamar antes a requireRole("ADMIN").

export type AdminSummary = {
  teams: number;
  registrants: number;
  judges: number;
  deliverables: { required: number; uploaded: number; valid: number; observed: number; unreviewed: number };
  evaluations: { assigned: number; completed: number };
};

export type RegistrantView = {
  id: string;
  name: string;
  email: string;
  universityCode: string | null;
  phone: string | null;
  isLeader: boolean;
  team: { id: string; name: string } | null;
  registeredAt: string;
};

export type Page<T> = { items: T[]; total: number; page: number; pageSize: number };

export type ReviewableDeliverable = {
  id: string;
  teamId: string;
  teamName: string;
  title: string;
  fileType: string;
  fileUrl: string;
  status: "PENDIENTE" | "SUBIDO" | "RECIBIDO";
  reviewStatus: "SIN_REVISAR" | "VALIDO" | "OBSERVADO";
  reviewNotes: string | null;
  uploadedAt: string | null;
};

export type JudgeView = {
  id: string;
  name: string;
  email: string;
  assignedTeams: { id: string; name: string }[];
  completedEvaluations: number;
};

export type RubricAdminView = {
  id: string;
  title: string;
  description: string | null;
  isActive: boolean;
  criteria: CriterionView[];
};

export type RankingRow = { teamId: string; teamName: string; evaluations: number; averageTotal: number };

const MAX_PAGE_SIZE = 100;

function pagination(page: number | undefined, pageSize: number | undefined) {
  const size = Math.min(Math.max(Math.trunc(pageSize ?? 25), 1), MAX_PAGE_SIZE);
  const current = Math.max(Math.trunc(page ?? 1), 1);
  return { page: current, pageSize: size, skip: (current - 1) * size, take: size };
}

/** Resumen del inicio de /admin. */
export async function getAdminSummary(): Promise<AdminSummary> {
  const required = DELIVERABLE_SLOTS.map((slot) => slot.title);
  const [teams, registrants, judges, uploaded, valid, observed, assigned, completed] = await Promise.all([
    prisma.team.count(),
    prisma.user.count({ where: { role: "POSTULANTE" } }),
    prisma.user.count({ where: { role: "JURADO" } }),
    prisma.deliverable.count({ where: { title: { in: required }, status: { not: "PENDIENTE" } } }),
    prisma.deliverable.count({ where: { title: { in: required }, reviewStatus: "VALIDO" } }),
    prisma.deliverable.count({ where: { title: { in: required }, reviewStatus: "OBSERVADO" } }),
    prisma.judgeAssignment.count(),
    prisma.evaluation.count({ where: { isCompleted: true } }),
  ]);
  return {
    teams,
    registrants,
    judges,
    deliverables: {
      required: teams * required.length,
      uploaded,
      valid,
      observed,
      unreviewed: Math.max(uploaded - valid - observed, 0),
    },
    evaluations: { assigned, completed },
  };
}

/** RF-40: inscritos con datos de contacto, con búsqueda y paginación. */
export async function listRegistrants(
  options: { search?: string; page?: number; pageSize?: number } = {},
): Promise<Page<RegistrantView>> {
  const { page, pageSize, skip, take } = pagination(options.page, options.pageSize);
  const search = options.search?.trim();
  const where = {
    role: "POSTULANTE" as const,
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
            { universityCode: { contains: search, mode: "insensitive" as const } },
            { team: { name: { contains: search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip,
      take,
      select: {
        id: true,
        name: true,
        email: true,
        universityCode: true,
        phone: true,
        isLeader: true,
        createdAt: true,
        team: { select: { id: true, name: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);
  return {
    items: rows.map(({ createdAt, ...row }) => ({ ...row, registeredAt: createdAt.toISOString() })),
    total,
    page,
    pageSize,
  };
}

/** RF-38: entregables subidos, con filtro por estado de revisión y búsqueda por equipo o título. */
export async function listDeliverablesForReview(
  options: { reviewStatus?: ReviewableDeliverable["reviewStatus"]; search?: string; page?: number; pageSize?: number } = {},
): Promise<Page<ReviewableDeliverable>> {
  const { page, pageSize, skip, take } = pagination(options.page, options.pageSize);
  const search = options.search?.trim();
  const where = {
    status: { not: "PENDIENTE" as const },
    ...(options.reviewStatus ? { reviewStatus: options.reviewStatus } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { team: { name: { contains: search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.deliverable.findMany({
      where,
      orderBy: [{ uploadedAt: "desc" }, { id: "asc" }],
      skip,
      take,
      include: { team: { select: { name: true } } },
    }),
    prisma.deliverable.count({ where }),
  ]);
  return {
    items: rows.map((row) => ({
      id: row.id,
      teamId: row.teamId,
      teamName: row.team.name,
      title: row.title,
      fileType: row.fileType,
      fileUrl: row.fileUrl,
      status: row.status,
      reviewStatus: row.reviewStatus,
      reviewNotes: row.reviewNotes,
      uploadedAt: row.uploadedAt?.toISOString() ?? null,
    })),
    total,
    page,
    pageSize,
  };
}

/** RF-37: jurados con sus equipos asignados y evaluaciones finalizadas. */
export async function listJudges(): Promise<JudgeView[]> {
  const rows = await prisma.user.findMany({
    where: { role: "JURADO" },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      judgeAssignments: { select: { team: { select: { id: true, name: true } } }, orderBy: { team: { name: "asc" } } },
      _count: { select: { evaluationsGiven: { where: { isCompleted: true } } } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    assignedTeams: row.judgeAssignments.map((assignment) => assignment.team),
    completedEvaluations: row._count.evaluationsGiven,
  }));
}

/** RF-39: rúbricas con sus criterios. */
export async function listRubrics(): Promise<RubricAdminView[]> {
  return prisma.rubric.findMany({
    orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      description: true,
      isActive: true,
      criteria: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: { id: true, name: true, description: true, maxScore: true, weight: true, order: true },
      },
    },
  });
}

/** Ranking por equipo: promedio del puntaje ponderado (0 a 100) de las evaluaciones finalizadas. */
export async function getRanking(rubricId: string): Promise<RankingRow[]> {
  const evaluations = await prisma.evaluation.findMany({
    where: { rubricId, isCompleted: true },
    select: {
      teamId: true,
      team: { select: { name: true } },
      scores: { select: { criterionId: true, score: true } },
      rubric: { select: { criteria: { select: { id: true, name: true, maxScore: true, weight: true } } } },
    },
  });
  const byTeam = new Map<string, { teamName: string; totals: number[] }>();
  for (const evaluation of evaluations) {
    const entry = byTeam.get(evaluation.teamId) ?? { teamName: evaluation.team.name, totals: [] };
    entry.totals.push(weightedTotal(evaluation.rubric.criteria, evaluation.scores));
    byTeam.set(evaluation.teamId, entry);
  }
  return [...byTeam.entries()]
    .map(([teamId, { teamName, totals }]) => ({
      teamId,
      teamName,
      evaluations: totals.length,
      averageTotal: Math.round((totals.reduce((sum, total) => sum + total, 0) / totals.length) * 100) / 100,
    }))
    .sort((a, b) => b.averageTotal - a.averageTotal || a.teamName.localeCompare(b.teamName));
}
