import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getTeamForReview } from "@/lib/queries/admin-teams";
import { ReviewActions } from "@/components/admin/review-actions";
import { TeamMembersList } from "@/components/admin/team-members-list";
import { TeamStatusBadge } from "@/components/admin/team-status-badge";

export const metadata: Metadata = { title: "Detalle de la postulación" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const dateTimeFormat = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Lima",
});

export default async function TeamDetailPage({ params }: { params: Promise<{ teamId: string }> }) {
  await requireRole("ADMIN");
  const { teamId } = await params;
  if (!UUID.test(teamId)) notFound();
  const team = await getTeamForReview(teamId);
  if (!team) notFound();

  return (
    <main className="mx-auto w-full max-w-4xl px-5 pb-16 pt-8 sm:px-8 sm:pt-10">
      <Link
        href="/admin/inscripciones"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm text-white/60 hover:text-white"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Volver a inscripciones
      </Link>

      <header className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-balance break-words text-3xl font-bold leading-tight sm:text-4xl">{team.name}</h1>
            <TeamStatusBadge status={team.status} />
          </div>
          <p className="mt-3 text-sm text-white/60">
            Inscrito el {dateTimeFormat.format(new Date(team.registeredAt))}
            {team.statusUpdatedAt && ` · Última decisión el ${dateTimeFormat.format(new Date(team.statusUpdatedAt))}`}
          </p>
          {team.credentialsSentAt && (
            <p className="mt-1 text-sm text-brand-cyan">
              Credenciales enviadas el {dateTimeFormat.format(new Date(team.credentialsSentAt))}
            </p>
          )}
        </div>
        <ReviewActions teamId={team.id} teamName={team.name} status={team.status} showResend />
      </header>

      <section aria-labelledby="project-heading" className="mt-9 border-t border-white/10 pt-7">
        <h2 id="project-heading" className="text-lg font-semibold">
          Descripción del proyecto
        </h2>
        {team.projectDescription ? (
          <p className="mt-3 max-w-prose whitespace-pre-line text-sm leading-7 text-white/75">
            {team.projectDescription}
          </p>
        ) : (
          <p className="mt-3 text-sm text-white/50">El equipo no agregó una descripción del proyecto.</p>
        )}
      </section>

      <section aria-labelledby="members-heading" className="mt-9 border-t border-white/10 pt-7">
        <h2 id="members-heading" className="text-lg font-semibold">
          Integrantes ({team.members.length})
        </h2>
        <TeamMembersList members={team.members} />
      </section>
    </main>
  );
}
