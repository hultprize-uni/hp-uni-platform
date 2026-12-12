import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TeamEvaluationWorkspace } from "@/components/jurado/team-evaluation-workspace";
import { requireRole } from "@/lib/auth/session";
import { assignedTeams } from "@/lib/jurado/mock-data";

export const metadata: Metadata = {
  title: "Evaluación de equipo",
};

export default async function TeamEvaluationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("JURADO");
  const { id } = await params;
  const index = assignedTeams.findIndex((assignedTeam) => assignedTeam.id === id);

  if (index === -1) notFound();

  const team = assignedTeams[index];
  const nextTeamId = assignedTeams[index + 1]?.id ?? null;

  return <TeamEvaluationWorkspace key={team.id} team={team} teams={assignedTeams} nextTeamId={nextTeamId} />;
}
