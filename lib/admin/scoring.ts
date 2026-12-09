// Cálculo del scoring general y de los clasificados a la final (ADM-05). Lógica pura, sin acceso a datos.

/** Equipos que pasan a semifinal. */
export const FINALISTS = 24;
/** Equipos que llegan a la gran final. */
export const GRAND_FINALISTS = 9;

export type ScoringTeamInput = {
  id: string;
  name: string;
  /** Nota por clave de entregable; null mientras no está calificado o no se entregó. */
  grades: Record<string, number | null>;
  /** Momento en que se subió el último entregable; desempata a igual promedio y nota. */
  submittedAt?: string | null;
};

export type ScoringRow = ScoringTeamInput & {
  /** Promedio de las notas; solo existe cuando todos los entregables están calificados. */
  average: number | null;
  /** Posición; solo se comparte cuando el desempate no distingue a los equipos. Null si faltan notas. */
  rank: number | null;
  qualified: boolean;
  /** El equipo está en la nota de corte y comparte posición con otros equipos fuera del cupo. */
  tiedAtCutoff: boolean;
};

export type Scoring = {
  rows: ScoringRow[];
  completeCount: number;
  pendingCount: number;
  /** Equipos clasificados; puede superar el cupo si hay empate en la nota de corte. */
  qualifiedCount: number;
  /** El resultado es definitivo solo cuando todos los equipos tienen todas sus notas. */
  final: boolean;
  tieAtCutoff: boolean;
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Promedio simple de las notas de todos los entregables, o null si falta alguna. */
export function averageGrade(grades: Record<string, number | null>, keys: readonly string[]): number | null {
  if (keys.length === 0) return null;
  let sum = 0;
  for (const key of keys) {
    const grade = grades[key];
    if (grade === null || grade === undefined) return null;
    sum += grade;
  }
  return round2(sum / keys.length);
}

export function computeScoring(
  teams: readonly ScoringTeamInput[],
  keys: readonly string[],
  finalists: number = FINALISTS,
): Scoring {
  const withAverage = teams.map((team) => ({ team, average: averageGrade(team.grades, keys) }));
  // Regla de desempate: nota del último entregable y, si persiste, quién lo subió antes.
  const lastKey = keys[keys.length - 1];
  const uploaded = (team: ScoringTeamInput) => (team.submittedAt ? Date.parse(team.submittedAt) : Number.MAX_SAFE_INTEGER);
  const standing = (a: { team: ScoringTeamInput; average: number }, b: { team: ScoringTeamInput; average: number }) =>
    b.average - a.average ||
    (b.team.grades[lastKey] ?? 0) - (a.team.grades[lastKey] ?? 0) ||
    uploaded(a.team) - uploaded(b.team);

  const complete = withAverage
    .filter((item): item is { team: ScoringTeamInput; average: number } => item.average !== null)
    .sort((a, b) => standing(a, b) || a.team.name.localeCompare(b.team.name, "es"));
  const incomplete = withAverage
    .filter((item) => item.average === null)
    .sort((a, b) => a.team.name.localeCompare(b.team.name, "es"));

  // Posición de competencia: solo la comparten los equipos que el desempate no distingue.
  const rankOf = (target: (typeof complete)[number]) => 1 + complete.filter((item) => standing(item, target) < 0).length;
  const cutoff = complete.length >= finalists ? complete[finalists - 1] : null;
  const tieAtCutoff = cutoff !== null && complete.length > finalists && standing(cutoff, complete[finalists]) === 0;

  const rows: ScoringRow[] = [
    ...complete.map((item) => {
      const rank = rankOf(item);
      return {
        ...item.team,
        average: item.average,
        rank,
        qualified: rank <= finalists,
        tiedAtCutoff: tieAtCutoff && cutoff !== null && standing(item, cutoff) === 0,
      };
    }),
    ...incomplete.map(({ team }) => ({ ...team, average: null, rank: null, qualified: false, tiedAtCutoff: false })),
  ];
  return {
    rows,
    completeCount: complete.length,
    pendingCount: incomplete.length,
    qualifiedCount: rows.filter((row) => row.qualified).length,
    final: teams.length > 0 && incomplete.length === 0,
    tieAtCutoff,
  };
}

/** Valida y normaliza una nota ingresada: vacío significa quitar la nota; si no, un número de 0 a 20. */
export function parseGrade(raw: string | number | null | undefined, min = 0, max = 20): { ok: true; value: number | null } | { ok: false } {
  if (raw === null || raw === undefined || (typeof raw === "string" && raw.trim() === "")) return { ok: true, value: null };
  const value = typeof raw === "number" ? raw : Number(raw.trim().replace(",", "."));
  if (!Number.isFinite(value) || value < min || value > max) return { ok: false };
  // Una sola cifra decimal: las notas de la directiva se expresan, por ejemplo, 15 o 15,5.
  return { ok: true, value: Math.round(value * 10) / 10 };
}
