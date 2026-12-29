import "server-only";
import { getScoring } from "../queries/admin-deliverables.ts";
import { FINALISTS, GRAND_FINALISTS } from "../admin/scoring.ts";

export { FINALISTS, GRAND_FINALISTS };

export type PhaseStatus =
  | { published: false }
  | { published: true; semifinal: { qualified: boolean; rank: number | null; average: number | null } };

export { getTeamJuryResults, type TeamJuryResults, type TeamStageScore } from "../queries/jury-stages.ts";

/**
 * Resultado de la fase de entregables para un equipo. Los puntajes se calculan siempre, pero solo se muestran a los
 * participantes cuando la directiva activa SEMIFINAL_RESULTS_PUBLISHED=true y todas las notas están completas, para
 * no revelar posiciones provisionales.
 */
export async function getPhaseStatus(teamId: string): Promise<PhaseStatus> {
  if (process.env.SEMIFINAL_RESULTS_PUBLISHED !== "true") return { published: false };
  const scoring = await getScoring();
  if (!scoring.final) return { published: false };
  const row = scoring.rows.find((candidate) => candidate.id === teamId);
  return {
    published: true,
    semifinal: { qualified: row?.qualified ?? false, rank: row?.rank ?? null, average: row?.average ?? null },
  };
}
