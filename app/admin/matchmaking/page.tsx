import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { suggestGroups, toCandidates } from "@/lib/matchmaking/engine";
import { resolveExpiredProposals } from "@/lib/matchmaking/notify";
import { listIndividuals, listProposals, listRejectedPairs } from "@/lib/queries/matchmaking";
import { MatchmakingView } from "@/components/admin/matchmaking-view";

export const metadata: Metadata = { title: "Formar equipos" };

export default async function MatchmakingPage() {
  await requireRole("ADMIN");
  // Las propuestas vencidas se resuelven antes de leer, sin esperar a la tarea diaria.
  await resolveExpiredProposals().catch(() => console.error("[MATCH_EXPIRY_ERROR]"));
  const [people, proposals, rejected] = await Promise.all([listIndividuals(), listProposals(), listRejectedPairs()]);
  return (
    <MatchmakingView people={people} proposals={proposals} suggestions={suggestGroups(toCandidates(people), rejected)} />
  );
}
