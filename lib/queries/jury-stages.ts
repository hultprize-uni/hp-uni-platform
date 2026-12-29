import "server-only";
import { prisma } from "../prisma.ts";
import { accessName } from "../jurado/access-name.ts";
import {
  computeStageResults,
  openingBlocker,
  STAGE_SLOTS,
  type Stage,
  type StageResults,
  type StageStatus,
} from "../jurado/stages.ts";
import { getScoring } from "./admin-deliverables.ts";
import { getActiveRubric, getStageStatuses, type RubricView } from "./jury.ts";

// Lecturas de /admin/jurados y de los resultados del jurado en el portal. Cada página que las invoque debe llamar
// antes a requireRole.

export type StageCandidate = { id: string; name: string; rank: number | null; qualified: boolean; tied: boolean };

export type StageJudge = {
  id: string;
  name: string;
  email: string;
  /** Nombre con el que ingresa al portal. */
  accessName: string;
  teamIds: string[];
  submitted: number;
  /** Tiene evaluaciones en alguna etapa, así que su cuenta no se puede quitar. */
  hasEvaluations: boolean;
};

export type StageBoard = {
  stage: Stage;
  status: StageStatus;
  statuses: Record<Stage, StageStatus>;
  /** Motivo por el que no se puede abrir; null si se puede. */
  blocker: string | null;
  publishedAt: string | null;
  rubric: RubricView | null;
  /** Equipos confirmados en la etapa. */
  teamIds: string[];
  /** Equipos que se pueden confirmar, ordenados por su puesto en la fase anterior. */
  candidates: StageCandidate[];
  /** El resultado de la fase anterior aún puede cambiar. */
  candidatesProvisional: boolean;
  judges: StageJudge[];
  results: StageResults;
};

/** Puntaje de los equipos confirmados en una etapa, según las evaluaciones enviadas con la rúbrica vigente. */
export async function getStageResults(stage: Stage, rubric: RubricView | null): Promise<StageResults> {
  const participants = await prisma.stageTeam.findMany({
    where: { stage },
    select: {
      team: {
        select: {
          id: true,
          name: true,
          _count: { select: { judgeAssignments: { where: { stage } } } },
          evaluations: {
            where: { stage, isCompleted: true, rubricId: rubric?.id ?? "" },
            select: { scores: { select: { criterionId: true, score: true } } },
          },
        },
      },
    },
  });
  return computeStageResults(
    rubric?.criteria ?? [],
    participants.map(({ team }) => ({
      id: team.id,
      name: team.name,
      judges: team._count.judgeAssignments,
      evaluations: team.evaluations.map((evaluation) => evaluation.scores),
    })),
    STAGE_SLOTS[stage],
  );
}

/** A la semifinal pasan los mejores promedios de los entregables; a la final, los de la semifinal. */
async function getCandidates(stage: Stage, rubric: RubricView | null) {
  if (stage === "SEMIFINAL") {
    const scoring = await getScoring();
    return {
      provisional: !scoring.final,
      items: scoring.rows.map(({ id, name, rank, qualified, tiedAtCutoff }) => ({ id, name, rank, qualified, tied: tiedAtCutoff })),
    };
  }
  const semifinal = await getStageResults("SEMIFINAL", rubric);
  return {
    provisional: !semifinal.complete,
    items: semifinal.rows.map(({ id, name, rank, qualified }) => ({
      id,
      name,
      rank,
      qualified,
      tied: semifinal.cutoffTie.includes(id),
    })),
  };
}

export async function getStageBoard(stage: Stage): Promise<StageBoard> {
  const rubric = await getActiveRubric();
  const [statuses, state, participants, judges, finalEvaluations, candidates, results] = await Promise.all([
    getStageStatuses(),
    prisma.evaluationStage.findUnique({ where: { stage }, select: { resultsPublishedAt: true } }),
    prisma.stageTeam.findMany({ where: { stage }, select: { teamId: true } }),
    prisma.user.findMany({
      where: { role: "JURADO" },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        judgeAssignments: { where: { stage }, select: { teamId: true } },
        evaluationsGiven: { select: { stage: true, isCompleted: true, rubricId: true } },
      },
    }),
    prisma.evaluation.count({ where: { stage: "FINAL" } }),
    getCandidates(stage, rubric),
    getStageResults(stage, rubric),
  ]);
  const names = judges.map((judge) => judge.name);
  const assignments = judges.reduce((sum, judge) => sum + judge.judgeAssignments.length, 0);

  return {
    stage,
    status: statuses[stage],
    statuses,
    blocker: !rubric
      ? "No hay una rúbrica activa."
      : openingBlocker({
          stage,
          status: statuses[stage],
          otherStatus: statuses[stage === "FINAL" ? "SEMIFINAL" : "FINAL"],
          assignments,
          finalEvaluations,
        }),
    publishedAt: state?.resultsPublishedAt?.toISOString() ?? null,
    rubric,
    teamIds: participants.map((row) => row.teamId),
    candidates: candidates.items,
    candidatesProvisional: candidates.provisional,
    judges: judges.map((judge) => ({
      id: judge.id,
      name: judge.name,
      email: judge.email,
      accessName: accessName(judge.name, names),
      teamIds: judge.judgeAssignments.map((row) => row.teamId),
      submitted: judge.evaluationsGiven.filter((row) => row.stage === stage && row.isCompleted && row.rubricId === rubric?.id).length,
      hasEvaluations: judge.evaluationsGiven.length > 0,
    })),
    results,
  };
}

export type TeamStageScore = { score: number; max: number; criteria: { name: string; value: number | null; max: number }[] };

export type TeamJuryResults = {
  /** Compite en la semifinal; null mientras la etapa no se abra o la postulación siga pendiente de revisión. */
  semifinalist: boolean | null;
  /** Notas publicadas de cada etapa; null mientras la directiva no las publique. */
  semifinal: TeamStageScore | null;
  final: TeamStageScore | null;
  /** Pasó a la final; null mientras la directiva no confirme a los finalistas. */
  finalist: boolean | null;
};

/**
 * Notas del jurado que un equipo puede ver en su portal (PTE-06, PTE-07). Solo entrega promedios: ni los comentarios
 * ni la nota de cada jurado llegan a los participantes.
 */
export async function getTeamJuryResults(teamId: string): Promise<TeamJuryResults> {
  const [stages, places, team] = await Promise.all([
    prisma.evaluationStage.findMany({ select: { stage: true, status: true, resultsPublishedAt: true } }),
    prisma.stageTeam.findMany({ select: { stage: true, teamId: true } }),
    prisma.team.findUnique({ where: { id: teamId }, select: { status: true } }),
  ]);
  // Una postulación sin revisar no tiene resultado: informar "No clasificado" sería falso.
  const reviewed = team !== null && team.status !== "PENDIENTE";
  const competes = (stage: Stage) => places.some((row) => row.stage === stage && row.teamId === teamId);
  const opened = stages.some((row) => row.stage === "SEMIFINAL" && row.status !== "BLOQUEADA");
  const isClosed = (stage: Stage) => stages.some((row) => row.stage === stage && row.status === "CERRADA");
  const isPublished = (stage: Stage) => isClosed(stage) && stages.some((row) => row.stage === stage && row.resultsPublishedAt);
  const rubric = isPublished("SEMIFINAL") || isPublished("FINAL") ? await getActiveRubric() : null;

  const scoreOf = async (stage: Stage): Promise<TeamStageScore | null> => {
    if (!isPublished(stage)) return null;
    const { rows, max } = await getStageResults(stage, rubric);
    const row = rows.find((candidate) => candidate.id === teamId);
    if (!row || row.score === null) return null;
    return {
      score: row.score,
      max,
      criteria: (rubric?.criteria ?? []).map((item) => ({ name: item.name, value: row.criteria[item.id] ?? null, max: item.maxScore })),
    };
  };
  const [semifinal, final] = await Promise.all([scoreOf("SEMIFINAL"), scoreOf("FINAL")]);
  return {
    semifinalist: reviewed && opened ? competes("SEMIFINAL") : null,
    semifinal,
    final,
    finalist: reviewed && isClosed("SEMIFINAL") && places.some((row) => row.stage === "FINAL") ? competes("FINAL") : null,
  };
}
