import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth/session";
import { findSlot } from "@/lib/deliverables/rules";
import { parseStage } from "@/lib/jurado/stages";
import { httpsUrl } from "@/lib/public-content";
import { getAssignedTeamDetail } from "@/lib/queries/jury";
import { DELIVERABLES_BUCKET, signedUrl } from "@/lib/supabase/storage";

/**
 * Abre un entregable de un equipo asignado. La URL firmada dura pocos minutos, por lo que se genera en cada visita
 * y no al cargar la pantalla de calificación.
 */
export async function GET(_request: NextRequest, { params }: RouteContext<"/jurado/[etapa]/[id]/entregables/[key]">) {
  const session = await requireRole("JURADO");
  const { etapa, id, key } = await params;
  const stage = parseStage(etapa);
  const slot = findSlot(key);
  const team = stage && slot ? await getAssignedTeamDetail(session.authUserId, id, null, stage) : null;
  if (!team) redirect("/jurado");

  const source = team.deliverables.find((item) => item.title === slot?.title)?.source;
  let url: string | null = null;
  if (source?.kind === "link") url = httpsUrl(source.value);
  else if (source) {
    url = await signedUrl(DELIVERABLES_BUCKET, source.value).catch((error) => {
      console.error("[JURY_DELIVERABLE_ERROR]", error);
      return null;
    });
  }
  redirect(url ?? `/jurado/${etapa}/${encodeURIComponent(id)}?archivo=error`);
}
