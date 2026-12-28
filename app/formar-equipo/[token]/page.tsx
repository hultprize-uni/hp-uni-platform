import type { Metadata } from "next";
import Link from "next/link";
import { Link2Off } from "lucide-react";
import { BUTTON } from "@/components/admin/ui";
import { Message } from "@/components/matchmaking/message";
import { PublicShell } from "@/components/matchmaking/public-shell";
import { TeamForm } from "@/components/matchmaking/team-form";
import { firstName, invitationTokenSchema } from "@/lib/matchmaking/proposal";
import { findStartLinkOwner } from "@/lib/matchmaking/proposal-store";
import { prisma } from "@/lib/prisma";

// El token de la dirección es la credencial de la persona: la página no se indexa ni envía su URL a otros sitios.
export const metadata: Metadata = {
  title: "Invita a tu equipo | Hult Prize at UNI",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function InviteTeamPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const owner = invitationTokenSchema.safeParse(token).success ? await findStartLinkOwner(prisma, token) : null;

  return (
    <PublicShell>
      {owner ? (
        <TeamForm token={token} name={firstName(owner.name)} />
      ) : (
        <>
          <Message icon={Link2Off} title="Este enlace ya no sirve">
            Venció, ya se usó o ya tienes un equipo o una invitación pendiente.
          </Message>
          <div className="mt-6 text-center">
            <Link href="/formar-equipo" className={BUTTON.secondary}>
              Pedir otro enlace
            </Link>
          </div>
        </>
      )}
    </PublicShell>
  );
}
