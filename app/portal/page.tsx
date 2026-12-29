import type { Metadata } from "next";
import { HomeView, type HomeData } from "@/components/portal/home-view";
import { NoTeamNotice } from "@/components/portal/no-team-notice";
import { requireRole } from "@/lib/auth/session";
import { DELIVERABLE_SLOTS, SLOT_SHORT_TITLES, parseDeadline } from "@/lib/deliverables/rules";
import { firstName, upcomingEvents } from "@/lib/portal/format";
import { basesUrl } from "@/lib/portal/nav";
import { getPhaseStatus, getTeamJuryResults } from "@/lib/portal/phase";
import { getPortalUser } from "@/lib/portal/user";
import { getPortalSummary, listDeliverableReviews } from "@/lib/queries/portal";
import { listTimelineEvents } from "@/lib/queries/public";

export const metadata: Metadata = { title: "Inicio" };

export default async function PortalHomePage() {
  const session = await requireRole("POSTULANTE");
  const user = await getPortalUser(session.authUserId);
  if (!user?.teamId) return <NoTeamNotice />;

  const now = new Date();
  const deadline = parseDeadline(process.env.DELIVERABLES_DEADLINE);
  const [summary, reviews, phase, jury, timeline] = await Promise.all([
    getPortalSummary(user.teamId, deadline, now),
    listDeliverableReviews(user.teamId),
    getPhaseStatus(user.teamId),
    getTeamJuryResults(user.teamId),
    listTimelineEvents(),
  ]);
  if (!summary) return <NoTeamNotice />;

  const data: HomeData = {
    firstName: firstName(user.name),
    teamName: summary.team.name,
    memberCount: summary.team.memberCount,
    deliverables: DELIVERABLE_SLOTS.map((slot, index) => ({
      key: slot.key,
      title: SLOT_SHORT_TITLES[slot.key],
      status: reviews[index]?.status ?? "PENDIENTE",
      reviewStatus: reviews[index]?.reviewStatus ?? "SIN_REVISAR",
    })),
    deadlineIso: summary.deadline,
    isOpen: summary.isOpen,
    phaseLabel: jury.finalist ? "Clasificaste a la final" : jury.semifinalist === null && !phase.published ? "Bloqueada" : (jury.semifinalist ?? (phase.published && phase.semifinal.qualified)) ? "Clasificaste a semifinal" : "No clasificaste",
    basesLabel: basesUrl() ? "Documento disponible" : "Próximamente",
    events: upcomingEvents(timeline, now, 4).map(({ id, title, description, date }) => ({ id, title, description, date })),
    now,
  };

  return <HomeView data={data} />;
}
