import type { Metadata } from "next";
import { WelcomeView } from "@/components/jurado/welcome-view";
import { requireRole } from "@/lib/auth/session";
import { assignedTeams } from "@/lib/jurado/mock-data";
import { firstName } from "@/lib/portal/format";
import { getPortalUser } from "@/lib/portal/user";

export const metadata: Metadata = {
  title: "Evaluación",
};

export default async function JuryDashboardPage() {
  const session = await requireRole("JURADO");
  const user = await getPortalUser(session.authUserId);

  return <WelcomeView firstName={firstName(user?.name ?? session.email)} teams={assignedTeams} />;
}
