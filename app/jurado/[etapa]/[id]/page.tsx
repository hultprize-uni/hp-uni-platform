import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TeamEvaluationWorkspace, type TeamMaterial } from "@/components/jurado/team-evaluation-workspace";
import { requireRole } from "@/lib/auth/session";
import { DELIVERABLE_SLOTS, SLOT_SHORT_TITLES } from "@/lib/deliverables/rules";
import { getJuryBoard } from "@/lib/jurado/board";
import { parseStage } from "@/lib/jurado/stages";
import { getAssignedTeamDetail } from "@/lib/queries/jury";

export const metadata: Metadata = { title: "Calificar equipo" };

export default async function TeamEvaluationPage({ params, searchParams }: PageProps<"/jurado/[etapa]/[id]">) {
  const session = await requireRole("JURADO");
  const [{ etapa, id }, { enviado, archivo }] = await Promise.all([params, searchParams]);
  const stage = parseStage(etapa);
  if (!stage) notFound();

  const { rubric, stages } = await getJuryBoard(session.authUserId);
  const { status, teams } = stages[stage];
  // Antes de abrir la etapa no se adelanta qué equipos compiten.
  if (status === "BLOQUEADA" || !rubric) redirect("/jurado");
  const team = await getAssignedTeamDetail(session.authUserId, id, rubric.id, stage);
  if (!team) notFound();

  // El pitch deck va primero: es lo que se presenta ante el jurado.
  const materials = DELIVERABLE_SLOTS.map((slot): TeamMaterial => ({
    key: slot.key,
    title: SLOT_SHORT_TITLES[slot.key],
    available: team.deliverables.some((item) => item.title === slot.title),
  })).reverse();

  return (
    <TeamEvaluationWorkspace
      key={`${stage}-${team.id}`}
      stage={stage}
      open={status === "ABIERTA"}
      rubric={rubric}
      team={{ id: team.id, name: team.name, project: team.project, memberCount: team.memberCount }}
      evaluation={team.evaluation}
      materials={materials}
      teams={teams}
      sentTeam={teams.find((item) => item.id === enviado)?.name ?? null}
      fileError={archivo === "error"}
    />
  );
}
