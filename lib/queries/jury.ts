import "server-only";
import { prisma } from "../prisma.ts";
import { DELIVERABLE_SLOTS, isStoragePath } from "../deliverables/rules.ts";
import type { Stage, StageStatus } from "../jurado/stages.ts";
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
  /** Descripción de cada nota, de 1 al máximo; vacío si la rúbrica no la define. */
  levels: string[];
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
  project: string | null;
  memberCount: number;
  deliverables: { required: number; uploaded: number };
  evaluationState: EvaluationState;
  /** Notas guardadas por el jurado, por criterio. */
  scores: Record<string, number>;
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
  project: string | null;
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
        select: { id: true, name: true, description: true, maxScore: true, weight: true, order: true, levels: true },
      },
    },
  });
  return rubric;
}

/** Estado de cada etapa. Sin fila registrada, la etapa se considera bloqueada. */
export async function getStageStatuses(): Promise<Record<Stage, StageStatus>> {
  const rows = await prisma.evaluationStage.findMany({ select: { stage: true, status: true } });
  const statusOf = (stage: Stage) => rows.find((row) => row.stage === stage)?.status ?? "BLOQUEADA";
  return { SEMIFINAL: statusOf("SEMIFINAL"), FINAL: statusOf("FINAL") };
}

/** RF-28: equipos asignados al jurado en una etapa, con avance de entregables y de su evaluación. */
export async function listAssignedTeams(judgeId: string, rubricId: string | null, stage: Stage): Promise<AssignedTeamSummary[]> {
  const assignments = await prisma.judgeAssignment.findMany({
    where: { judgeId, stage },
    select: {
      team: {
        select: {
          id: true,
          name: true,
          projectDescription: true,
          _count: { select: { members: true } },
          deliverables: {
            where: { title: { in: DELIVERABLE_SLOTS.map((slot) => slot.title) }, status: { not: "PENDIENTE" } },
            select: { title: true },
          },
          evaluations: { where: { judgeId, stage }, select: { rubricId: true, isCompleted: true, scores: { select: { criterionId: true, score: true } } } },
        },
      },
    },
  });
  // El orden se resuelve aquí: el de la base depende de su configuración regional y ubica la Ñ al final.
  return assignments.map(({ team }): AssignedTeamSummary => {
    const evaluation = rubricId ? team.evaluations.find((item) => item.rubricId === rubricId) : undefined;
    return {
      id: team.id,
      name: team.name,
      project: team.projectDescription,
      memberCount: team._count.members,
      deliverables: {
        required: DELIVERABLE_SLOTS.length,
        uploaded: new Set(team.deliverables.map((item) => item.title)).size,
      },
      evaluationState: !evaluation ? "pending" : evaluation.isCompleted ? "completed" : "in-progress",
      scores: Object.fromEntries((evaluation?.scores ?? []).map((item) => [item.criterionId, item.score])),
    };
  }).sort((a, b) => a.name.localeCompare(b.name, "es") || a.id.localeCompare(b.id));
}

/** RF-29, RF-30: detalle de un equipo asignado en la etapa; null si no está asignado a este jurado. */
export async function getAssignedTeamDetail(
  judgeId: string,
  teamId: string,
  rubricId: string | null,
  stage: Stage,
): Promise<AssignedTeamDetail | null> {
  const assignment = await prisma.judgeAssignment.findUnique({
    where: { judgeId_teamId_stage: { judgeId, teamId, stage } },
    select: {
      team: {
        select: {
          id: true,
          name: true,
          projectDescription: true,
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
      where: { judgeId_teamId_rubricId_stage: { judgeId, teamId, rubricId, stage } },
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

  return {
    id: team.id,
    name: team.name,
    project: team.projectDescription,
    memberCount: team._count.members,
    deliverables,
    evaluation,
  };
}
