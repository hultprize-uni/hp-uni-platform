import type { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { csvResponse, toCsv } from "@/lib/admin/csv";
import { parseTeamKind, parseTeamStatus } from "@/lib/admin/team-review";
import { listTeamsForExport } from "@/lib/queries/admin-team-list";
import { limaDay } from "@/lib/analytics/visits";
import { STATUS_VIEW } from "@/components/admin/team-status-badge";

/** Descarga las inscripciones, una fila por integrante, respetando la búsqueda y el filtro activos. */
export async function GET(request: NextRequest) {
  await requireRole("ADMIN");
  const params = request.nextUrl.searchParams;
  const teams = await listTeamsForExport({
    search: params.get("q")?.slice(0, 120),
    status: parseTeamStatus(params.get("estado")),
    kind: parseTeamKind(params.get("tipo")),
  });
  const rows = teams.flatMap((team) =>
    team.members.map((member) => [
      team.name,
      STATUS_VIEW[team.status].label,
      member.name,
      // En una inscripción individual el rol de líder aún no existe.
      team.members.length > 1 ? (member.isLeader ? "Sí" : "No") : "",
      member.email,
      member.phone,
      member.universityCode,
      limaDay(team.createdAt),
    ]),
  );
  const csv = toCsv(["Equipo", "Estado", "Integrante", "Líder", "Correo", "Celular", "Código UNI", "Inscrito"], rows);
  return csvResponse(`inscripciones-${limaDay(new Date())}.csv`, csv);
}
