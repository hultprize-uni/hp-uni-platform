import { requireRole } from "@/lib/auth/session";
import { csvResponse, toCsv } from "@/lib/admin/csv";
import { limaDay } from "@/lib/analytics/visits";
import { SLOT_SHORT_TITLES, DELIVERABLE_SLOTS } from "@/lib/deliverables/rules";
import { getScoring } from "@/lib/queries/admin-deliverables";

/** Descarga la tabla completa de puntajes, en el orden de la clasificación. */
export async function GET() {
  await requireRole("ADMIN");
  const scoring = await getScoring();
  const rows = scoring.rows.map((row) => [
    row.rank,
    row.name,
    ...DELIVERABLE_SLOTS.map((slot) => row.grades[slot.key]),
    row.average,
    row.qualified ? "Clasificado" : row.average === null ? "Faltan notas" : "No clasifica",
  ]);
  const headers = ["Puesto", "Equipo", ...DELIVERABLE_SLOTS.map((slot) => SLOT_SHORT_TITLES[slot.key]), "Promedio", "Estado"];
  return csvResponse(`puntajes-${limaDay(new Date())}.csv`, toCsv(headers, rows));
}
