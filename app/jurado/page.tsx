import type { Metadata } from "next";
import { WelcomeView } from "@/components/jurado/welcome-view";
import { requireRole } from "@/lib/auth/session";
import { getJuryBoard } from "@/lib/jurado/board";
import { firstName } from "@/lib/portal/format";
import { getPortalUser } from "@/lib/portal/user";

export const metadata: Metadata = { title: { absolute: "Portal del jurado | Hult Prize at UNI" } };

export default async function JuryDashboardPage() {
  const session = await requireRole("JURADO");
  const [user, board] = await Promise.all([getPortalUser(session.authUserId), getJuryBoard(session.authUserId)]);
  return <WelcomeView firstName={firstName(user?.name ?? session.email)} board={board} />;
}
