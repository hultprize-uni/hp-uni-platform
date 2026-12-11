import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { suggestCompletions, suggestGroups, toCandidates } from "@/lib/matchmaking/engine";
import { resolveExpiredProposals } from "@/lib/matchmaking/notify";
import { listIndividuals, listOpenTeams, listProposals, listRejectedPairs } from "@/lib/queries/matchmaking";
import { MatchmakingView } from "@/components/admin/matchmaking-view";

export const metadata: Metadata = { title: "Formar equipos" };

export default async function MatchmakingPage() {
  await requireRole("ADMIN");
  // Las propuestas vencidas se resuelven antes de leer, sin esperar a la tarea diaria.
  await resolveExpiredProposals().catch(() => console.error("[MATCH_EXPIRY_ERROR]"));
  const [people, proposals, rejected, openTeams] = await Promise.all([
    listIndividuals(),
    listProposals(),
    listRejectedPairs(),
    listOpenTeams(),
  ]);
  const candidates = toCandidates(people);
  const suggestions = suggestGroups(candidates, rejected);
  // Para completar equipos solo se usa a quienes no entran en ningún grupo nuevo.
  const grouped = new Set(suggestions.flatMap((suggestion) => suggestion.memberIds));
  const completions = suggestCompletions(openTeams, candidates.filter((item) => !grouped.has(item.userId)), rejected);

  return (
    <MatchmakingView people={people} proposals={proposals} suggestions={suggestions} completions={completions} />
  );
}
