import "server-only";
import { prisma } from "../prisma.ts";
import { DELIVERABLE_SLOTS, isStoragePath } from "../deliverables/rules.ts";
import { weightedTotal } from "../evaluations/rules.ts";

// Contratos de lectura del panel de jurado (RF-27 a RF-32).
// `judgeId` debe provenir de la sesión verificada (requireRole("JURADO")); jamás del cliente.

export type CriterionView = {
  id: string;
  name: string;
  description: string | null;
  maxScore: number;
  weight: number;
  order: number;
};

export type RubricView = {
  id: string;
  title: string;
  description: string | null;
  criteria: CriterionView[];
};

export type EvaluationState = "pending" | "in-progress" | "completed";

export type AssignedTeamSummary = {
  id: string;
  name: string;
  memberCount: number;
  deliverables: { required: number; uploaded: number };
  evaluationState: EvaluationState;
};

export type JuryDeliverableView = {
  title: string;
  fileType: string;
  status: "PENDIENTE" | "SUBIDO" | "RECIBIDO";
  reviewStatus: "SIN_REVISAR" | "VALIDO" | "OBSERVADO";
  // "storage": ruta privada que debe firmarse con signedUrl(); "link": enlace de video listo para abrir.
  source: { kind: "storage" | "link"; value: string };
  uploadedAt: string | null;
};

export type EvaluationView = {
  id: string;
  rubricId: string;
  isCompleted: boolean;
  feedback: string | null;
  scores: { criterionId: string; score: number; comments: string | null }[];
  total: number;
  updatedAt: string;
};

export type AssignedTeamDetail = {
  id: string;
  name: string;
  memberCount: number;
  deliverables: JuryDeliverableView[];
  evaluation: EvaluationView | null;
};

/** Rúbrica vigente: la activa de modificación más reciente. */
export async function getActiveRubric(): Promise<RubricView | null> {
  const rubric = await prisma.rubric.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      criteria: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: { id: true, name: true, description: true, maxScore: true, weight: true, order: true },
      },
    },
  });
  return rubric;
}

/** RF-28: equipos asignados al jurado, con avance de entregables y de su evaluación. */
export async function listAssignedTeams(judgeId: string, rubricId: string | null): Promise<AssignedTeamSummary[]> {
  const assignments = await prisma.judgeAssignment.findMany({
    where: { judgeId },
    orderBy: { team: { name: "asc" } },
    select: {
      team: {
        select: {
          id: true,
          name: true,
          _count: { select: { members: true } },
          deliverables: {
            where: { title: { in: DELIVERABLE_SLOTS.map((slot) => slot.title) }, status: { not: "PENDIENTE" } },
            select: { title: true },
          },
          evaluations: { where: { judgeId }, select: { rubricId: true, isCompleted: true } },
        },
      },
    },
  });
  return assignments.map(({ team }) => {
    const evaluation = rubricId ? team.evaluations.find((item) => item.rubricId === rubricId) : undefined;
    return {
      id: team.id,
      name: team.name,
      memberCount: team._count.members,
      deliverables: {
        required: DELIVERABLE_SLOTS.length,
        uploaded: new Set(team.deliverables.map((item) => item.title)).size,
      },
      evaluationState: !evaluation ? "pending" : evaluation.isCompleted ? "completed" : "in-progress",
    };
  });
}

/** RF-29, RF-30: detalle de un equipo asignado; null si no está asignado a este jurado. */
export async function getAssignedTeamDetail(
  judgeId: string,
  teamId: string,
  rubricId: string | null,
): Promise<AssignedTeamDetail | null> {
  const assignment = await prisma.judgeAssignment.findUnique({
    where: { judgeId_teamId: { judgeId, teamId } },
    select: {
      team: {
        select: {
          id: true,
          name: true,
          _count: { select: { members: true } },
          deliverables: {
            where: { title: { in: DELIVERABLE_SLOTS.map((slot) => slot.title) }, status: { not: "PENDIENTE" } },
            orderBy: { updatedAt: "desc" },
          },
        },
      },
    },
  });
  if (!assignment) return null; // Mismo resultado si no existe o no está asignado.
  const { team } = assignment;

  const latest = DELIVERABLE_SLOTS.flatMap((slot) => team.deliverables.find((row) => row.title === slot.title) ?? []);
  const deliverables: JuryDeliverableView[] = latest.map((row) => ({
    title: row.title,
    fileType: row.fileType,
    status: row.status,
    reviewStatus: row.reviewStatus,
    source: { kind: isStoragePath(row.fileUrl) ? "storage" : "link", value: row.fileUrl },
    uploadedAt: row.uploadedAt?.toISOString() ?? null,
  }));

  let evaluation: EvaluationView | null = null;
  if (rubricId) {
    const row = await prisma.evaluation.findUnique({
      where: { judgeId_teamId_rubricId: { judgeId, teamId, rubricId } },
      select: {
        id: true,
        rubricId: true,
        isCompleted: true,
        feedback: true,
        updatedAt: true,
        scores: { select: { criterionId: true, score: true, comments: true } },
        rubric: { select: { criteria: { select: { id: true, name: true, maxScore: true, weight: true } } } },
      },
    });
    if (row)
      evaluation = {
        id: row.id,
        rubricId: row.rubricId,
        isCompleted: row.isCompleted,
        feedback: row.feedback,
        scores: row.scores,
        total: weightedTotal(row.rubric.criteria, row.scores.map(({ criterionId, score }) => ({ criterionId, score }))),
        updatedAt: row.updatedAt.toISOString(),
      };
  }

  return { id: team.id, name: team.name, memberCount: team._count.members, deliverables, evaluation };
}
