import type { Metadata } from "next";
import theme from "@/components/admin/theme.module.css";
import { JuryHeader } from "@/components/jurado/jury-header";
import { requireRole } from "@/lib/auth/session";
import { getJuryBoard } from "@/lib/jurado/board";
import { firstName } from "@/lib/portal/format";
import { getPortalUser } from "@/lib/portal/user";

export const metadata: Metadata = {
  title: {
    default: "Jurado | Hult Prize at UNI",
    template: "%s | Hult Prize at UNI",
  },
  robots: { index: false, follow: false },
};

export default async function JuradoLayout({ children }: LayoutProps<"/jurado">) {
  const session = await requireRole("JURADO");
  const [user, { stages }] = await Promise.all([getPortalUser(session.authUserId), getJuryBoard(session.authUserId)]);
  const name = user?.name ?? session.email ?? "Jurado";

  return (
    <div className={`${theme.shell} min-h-dvh bg-brand-ink text-white selection:bg-brand-pink selection:text-white`}>
      <JuryHeader
        name={name}
        firstName={firstName(name)}
        stages={{
          SEMIFINAL: { date: stages.SEMIFINAL.date, teamIds: stages.SEMIFINAL.teams.map((team) => team.id) },
          FINAL: { date: stages.FINAL.date, teamIds: stages.FINAL.teams.map((team) => team.id) },
        }}
      />
      {children}
    </div>
  );
}
