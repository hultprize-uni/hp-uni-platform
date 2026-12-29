import type { Metadata } from "next";
import { NoTeamNotice } from "@/components/portal/no-team-notice";
import { PhaseView } from "@/components/portal/phase-view";
import { requireRole } from "@/lib/auth/session";
import { FINALISTS, GRAND_FINALISTS, getPhaseStatus, getTeamJuryResults } from "@/lib/portal/phase";
import { getPortalUser } from "@/lib/portal/user";

export const metadata: Metadata = { title: "Fase final" };

export default async function PortalPhasePage() {
  const session = await requireRole("POSTULANTE");
  const user = await getPortalUser(session.authUserId);
  if (!user?.teamId) return <NoTeamNotice />;

  const [phase, jury] = await Promise.all([getPhaseStatus(user.teamId), getTeamJuryResults(user.teamId)]);
  return <PhaseView phase={phase} jury={jury} finalists={FINALISTS} grandFinalists={GRAND_FINALISTS} />;
}
