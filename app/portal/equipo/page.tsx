import type { Metadata } from "next";
import { NoTeamNotice } from "@/components/portal/no-team-notice";
import { TeamView } from "@/components/portal/team-view";
import { requireRole } from "@/lib/auth/session";
import { getPortalUser } from "@/lib/portal/user";
import { getTeamView } from "@/lib/queries/portal";

export const metadata: Metadata = { title: "Equipo" };

const DATE = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Lima" });

export default async function PortalTeamPage() {
  const session = await requireRole("POSTULANTE");
  const user = await getPortalUser(session.authUserId);
  if (!user?.teamId) return <NoTeamNotice />;
  const team = await getTeamView(user.teamId);
  if (!team) return <NoTeamNotice />;

  return (
    <TeamView
      teamName={team.name}
      registeredLabel={DATE.format(new Date(team.registeredAt))}
      members={team.members}
      currentUserName={user.name}
    />
  );
}
