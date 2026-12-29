// Reglas puras de las etapas del jurado: estados, transiciones y puntaje final. Sin acceso a datos ni a Next, para
// probarlas con node --test.
import { GRAND_FINALISTS } from "../admin/scoring.ts";

export const STAGES = ["SEMIFINAL", "FINAL"] as const;
export type Stage = (typeof STAGES)[number];
export type StageStatus = "BLOQUEADA" | "ABIERTA" | "CERRADA";

export const STAGE_INFO: Record<Stage, { slug: "semifinal" | "final"; label: string; format: string; photo: string }> = {
  SEMIFINAL: { slug: "semifinal", label: "Semifinal", format: "Pitch de 4 minutos", photo: "/fotos/DSC05426.webp" },
  FINAL: { slug: "final", label: "Final", format: "Pitch de 5 minutos y 5 de preguntas", photo: "/fotos/hero-1.webp" },
};

/** Cupos que se deciden con el puntaje de cada etapa: los finalistas y el equipo ganador (bases 4.1.3 y 4.1.4). */
export const STAGE_SLOTS: Record<Stage, number> = { SEMIFINAL: GRAND_FINALISTS, FINAL: 1 };

export function parseStage(slug: unknown): Stage | null {
  return STAGES.find((stage) => STAGE_INFO[stage].slug === slug) ?? null;
}

type Situation = {
  stage: Stage;
  status: StageStatus;
  /** Estado de la otra etapa. */
  otherStatus: StageStatus;
  /** Parejas de jurado y equipo asignadas en la etapa. */
  assignments: number;
  /** Evaluaciones, incluso en borrador, que ya tiene la final. */
  finalEvaluations: number;
};

/** Motivo por el que la etapa no se puede abrir, o null si se puede. Abrir una etapa cerrada es reabrirla. */
export function openingBlocker({ stage, status, otherStatus, assignments, finalEvaluations }: Situation): string | null {
  if (status === "ABIERTA") return "La etapa ya está abierta.";
  if (stage === "FINAL" && otherStatus !== "CERRADA") return "Primero cierra la semifinal.";
  if (stage === "SEMIFINAL" && finalEvaluations > 0)
    return "La final ya tiene calificaciones, así que la semifinal no se puede reabrir.";
  if (assignments === 0) return "Asigna equipos al menos a un jurado antes de abrir la etapa.";
  return null;
}

export type ResultCriterion = { id: string; maxScore: number; weight: number };

export type ResultTeam = {
  id: string;
  name: string;
  /** Jurados que tienen asignado al equipo. */
  judges: number;
  /** Notas de cada evaluación enviada. */
  evaluations: { criterionId: string; score: number }[][];
};

export type ResultRow = {
  id: string;
  name: string;
  judges: number;
  submitted: number;
  /** Promedio de los jurados en cada criterio, en la escala del criterio. */
  criteria: Record<string, number | null>;
  /** Puntaje final: promedio de los puntajes ponderados de cada jurado. Null sin evaluaciones enviadas. */
  score: number | null;
  /** Puesto; los equipos con el mismo puntaje lo comparten. */
  rank: number | null;
  tied: boolean;
  qualified: boolean;
};

export type StageResults = {
  rows: ResultRow[];
  /** Escala del puntaje: la de los criterios si todos la comparten; si no, 100. */
  max: number;
  submitted: number;
  expected: number;
  /** Todas las evaluaciones asignadas fueron enviadas. */
  complete: boolean;
  /** Equipos empatados en el último cupo, que el jurado debe decidir. Vacío si no hay empate. */
  cutoffTie: string[];
};

const round = (value: number, decimals: number) => Math.round(value * 10 ** decimals) / 10 ** decimals;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Escala común de la rúbrica; con máximos distintos el puntaje se expresa sobre 100. */
export function scoreScale(criteria: readonly { maxScore: number }[]): number {
  return criteria.length > 0 && criteria.every((criterion) => criterion.maxScore === criteria[0].maxScore)
    ? criteria[0].maxScore
    : 100;
}

/**
 * Puntaje final de una etapa. Cada jurado aporta el promedio ponderado de sus notas y el puntaje del equipo es el
 * promedio de sus jurados, de modo que tener más o menos jurados no da ventaja. Las bases resuelven los empates por
 * deliberación: aquí solo se señalan.
 */
export function computeStageResults(criteria: readonly ResultCriterion[], teams: readonly ResultTeam[], slots: number): StageResults {
  const max = scoreScale(criteria);
  const weight = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);

  const scored = teams.map((team) => {
    const totals = team.evaluations.map((scores) => {
      const byId = new Map(scores.map((item) => [item.criterionId, item.score]));
      const sum = criteria.reduce((acc, item) => acc + ((byId.get(item.id) ?? 0) / item.maxScore) * item.weight, 0);
      return weight === 0 ? 0 : (sum / weight) * max;
    });
    const averages = criteria.map((criterion) => {
      const values = team.evaluations.flatMap((scores) => scores.filter((item) => item.criterionId === criterion.id).map((item) => item.score));
      return [criterion.id, values.length ? round(mean(values), 2) : null] as const;
    });
    return {
      id: team.id,
      name: team.name,
      judges: team.judges,
      submitted: team.evaluations.length,
      criteria: Object.fromEntries(averages),
      // Cuatro decimales evitan falsos desempates por redondeo binario.
      score: totals.length ? round(mean(totals), 4) : null,
    };
  });

  const ranked = scored.filter((row): row is typeof row & { score: number } => row.score !== null);
  const rankOf = (score: number) => 1 + ranked.filter((row) => row.score > score).length;
  const rows = scored
    .map((row): ResultRow => {
      if (row.score === null) return { ...row, rank: null, tied: false, qualified: false };
      const rank = rankOf(row.score);
      const tied = ranked.some((other) => other.id !== row.id && other.score === row.score);
      return { ...row, rank, tied, qualified: rank <= slots };
    })
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.name.localeCompare(b.name, "es"));

  const qualified = rows.filter((row) => row.qualified);
  const last = qualified.at(-1);
  const submitted = rows.reduce((sum, row) => sum + row.submitted, 0);
  const expected = rows.reduce((sum, row) => sum + row.judges, 0);
  return {
    rows,
    max,
    submitted,
    expected,
    complete: rows.length > 0 && rows.every((row) => row.judges > 0 && row.submitted >= row.judges),
    cutoffTie: last && qualified.length > slots ? rows.filter((row) => row.score === last.score).map((row) => row.id) : [],
  };
}

const SCORE = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatScore = (value: number | null): string => (value === null ? "—" : SCORE.format(value));
