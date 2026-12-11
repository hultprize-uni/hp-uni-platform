import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { listIndividuals } from "@/lib/queries/matchmaking";
import { MatchmakingView } from "@/components/admin/matchmaking-view";

export const metadata: Metadata = { title: "Formar equipos" };

export default async function MatchmakingPage() {
  await requireRole("ADMIN");
  return <MatchmakingView people={await listIndividuals()} />;
}
