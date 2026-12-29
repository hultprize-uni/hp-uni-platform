import "server-only";
import { cache } from "react";
import { getActiveRubric, getStageStatuses, listAssignedTeams } from "../queries/jury.ts";
import { listAdditionalTimelineEvents } from "../queries/public.ts";
import { stageDates } from "./scoring.ts";

/** Rúbrica vigente y, por etapa, estado, fecha y equipos del jurado; una sola lectura por solicitud. */
export const getJuryBoard = cache(async (judgeId: string) => {
  const [rubric, statuses, dates] = await Promise.all([
    getActiveRubric(),
    getStageStatuses(),
    listAdditionalTimelineEvents().then(stageDates),
  ]);
  const rubricId = rubric?.id ?? null;
  const [semifinal, final] = await Promise.all([
    listAssignedTeams(judgeId, rubricId, "SEMIFINAL"),
    listAssignedTeams(judgeId, rubricId, "FINAL"),
  ]);
  return {
    rubric,
    stages: {
      SEMIFINAL: { status: statuses.SEMIFINAL, date: dates.SEMIFINAL, teams: semifinal },
      FINAL: { status: statuses.FINAL, date: dates.FINAL, teams: final },
    },
  };
});

export type JuryBoard = Awaited<ReturnType<typeof getJuryBoard>>;
