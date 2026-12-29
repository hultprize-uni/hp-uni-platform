import type { NextRequest } from "next/server";
import { csvResponse, toCsv } from "@/lib/admin/csv";
import { limaDay } from "@/lib/analytics/visits";
import { requireRole } from "@/lib/auth/session";
import { parseStage, STAGE_INFO } from "@/lib/jurado/stages";
import { getActiveRubric } from "@/lib/queries/jury";
import { getStageResults } from "@/lib/queries/jury-stages";

/** Descarga los resultados de una etapa del jurado, en el orden de la clasificación. */
export async function GET(request: NextRequest) {
  await requireRole("ADMIN");
  const stage = parseStage(request.nextUrl.searchParams.get("etapa")) ?? "SEMIFINAL";
  const rubric = await getActiveRubric();
  const criteria = rubric?.criteria ?? [];
  const { rows, max } = await getStageResults(stage, rubric);
  const headers = ["Puesto", "Nombre del equipo", ...criteria.map((item) => item.name), `Puntaje final (sobre ${max})`, "Evaluaciones enviadas", "Jurados asignados"];
  const values = rows.map((row) => [
    row.rank,
    row.name,
    ...criteria.map((item) => row.criteria[item.id]),
    row.score === null ? null : Math.round(row.score * 100) / 100,
    row.submitted,
    row.judges,
  ]);
  return csvResponse(`jurado-${STAGE_INFO[stage].slug}-${limaDay(new Date())}.csv`, toCsv(headers, values));
}
