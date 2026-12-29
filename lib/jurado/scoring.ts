import { scoreScale, type Stage } from "./stages.ts";

// Reglas puras de la pantalla de calificación. Sin acceso a datos ni a Next, para probarlas con node --test.

export type ScoreOption = { value: number; label: string | null };

const FIVE_POINT_LABELS = ["Insuficiente", "En desarrollo", "Adecuado", "Sólido", "Excepcional"];
const MAX_BUTTONS = 10;

/**
 * Notas que se ofrecen como botones, de 1 al máximo del criterio. Devuelve null si el máximo no es un entero o
 * excede los diez botones; en ese caso la nota se ingresa como número.
 */
export function scoreOptions(maxScore: number): ScoreOption[] | null {
  if (!Number.isInteger(maxScore) || maxScore < 1 || maxScore > MAX_BUTTONS) return null;
  return Array.from({ length: maxScore }, (_, index) => ({
    value: index + 1,
    label: maxScore === FIVE_POINT_LABELS.length ? FIVE_POINT_LABELS[index] : null,
  }));
}

type WeightedCriterion = { id: string; maxScore: number; weight: number };

/**
 * Promedio ponderado de los criterios ya puntuados. Conserva la escala de la rúbrica cuando todos los criterios la
 * comparten; con escalas distintas se expresa sobre 100. Null mientras no haya notas.
 */
export function partialAverage(
  criteria: readonly WeightedCriterion[],
  scores: Readonly<Record<string, number | null | undefined>>,
): { value: number; max: number } | null {
  const scored = criteria.filter((criterion) => typeof scores[criterion.id] === "number");
  const weight = scored.reduce((sum, criterion) => sum + criterion.weight, 0);
  if (weight === 0) return null;
  const max = scoreScale(criteria);
  const sum = scored.reduce(
    (total, criterion) => total + ((scores[criterion.id] as number) / criterion.maxScore) * criterion.weight,
    0,
  );
  return { value: Math.round((sum / weight) * max * 100) / 100, max };
}

type TeamState = { id: string; evaluationState: "pending" | "in-progress" | "completed" };

/** Siguiente equipo sin evaluación enviada; al llegar al final de la lista continúa desde el inicio. */
export function nextPendingTeam<T extends TeamState>(teams: readonly T[], currentId: string): T | null {
  const index = teams.findIndex((team) => team.id === currentId);
  const ordered = [...teams.slice(index + 1), ...teams.slice(0, Math.max(index, 0))];
  return ordered.find((team) => team.evaluationState !== "completed") ?? null;
}

type DatedEvent = { title: string; date: string };

/** Fechas ISO de la semifinal y la final según los títulos del cronograma; null si el hito no existe. */
export function stageDates(events: readonly DatedEvent[]): Record<Stage, string | null> {
  const find = (pattern: RegExp) => events.find((event) => pattern.test(event.title))?.date ?? null;
  return { SEMIFINAL: find(/semifinal/i), FINAL: find(/\bfinal\b/i) };
}

// Las fechas del cronograma se guardan a medianoche UTC.
const LONG_DATE = new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const SHORT_DATE = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", timeZone: "UTC" });

/** "Jueves 28 de enero". */
export function stageLongDate(iso: string): string {
  const text = LONG_DATE.format(new Date(iso)).replace(",", "");
  return text.charAt(0).toLocaleUpperCase("es-PE") + text.slice(1);
}

export const stageShortDate = (iso: string): string => SHORT_DATE.format(new Date(iso));
