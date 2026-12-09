import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getTeamForReview } from "@/lib/queries/admin-teams";
import { formatDateTime } from "@/components/admin/format";
import { ReviewActions } from "@/components/admin/review-actions";
import { TeamMembersList } from "@/components/admin/team-members-list";
import { TeamStatusBadge } from "@/components/admin/team-status-badge";
import motion from "@/components/admin/motion.module.css";

export const metadata: Metadata = { title: "Detalle de la postulación" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function TeamDetailPage({ params }: { params: Promise<{ teamId: string }> }) {
  await requireRole("ADMIN");
  const { teamId } = await params;
  if (!UUID.test(teamId)) notFound();
  const team = await getTeamForReview(teamId);
  if (!team) notFound();

  const history = [
    { label: "Inscripción recibida", at: team.registeredAt },
    ...(team.statusUpdatedAt
      ? [{ label: team.status === "RECHAZADA" ? "Postulación rechazada" : "Postulación aceptada", at: team.statusUpdatedAt }]
      : []),
    ...(team.credentialsSentAt ? [{ label: "Credenciales enviadas por correo", at: team.credentialsSentAt }] : []),
  ];

  return (
    <main className={`${motion.enter} mx-auto w-full max-w-4xl px-5 pb-20 pt-8 sm:px-8 sm:pt-10`}>
      <nav aria-label="Ruta de navegación">
        <ol className="flex items-center gap-1.5 text-sm text-white/55">
          <li>
            <Link href="/admin/inscripciones" className="inline-flex min-h-9 items-center hover:text-white">
              Inscripciones
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li aria-current="page" className="min-w-0 truncate text-white/80">
            {team.name}
          </li>
        </ol>
      </nav>

      <header className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-balance break-words text-3xl font-bold leading-tight sm:text-4xl">{team.name}</h1>
            <TeamStatusBadge status={team.status} />
          </div>
          <p className="mt-3 text-sm text-white/60">
            {team.members.length} {team.members.length === 1 ? "integrante" : "integrantes"}
          </p>
        </div>
        <ReviewActions
          teamId={team.id}
          teamName={team.name}
          status={team.status}
          recipients={team.members.map((member) => member.email)}
          showResend
        />
      </header>

      <section aria-labelledby="members-heading" className="mt-10 border-t border-white/10 pt-7">
        <h2 id="members-heading" className="text-lg font-semibold">
          Integrantes
        </h2>
        <TeamMembersList members={team.members} />
      </section>

      <section aria-labelledby="project-heading" className="mt-10 border-t border-white/10 pt-7">
        <h2 id="project-heading" className="text-lg font-semibold">
          Descripción del proyecto
        </h2>
        {team.projectDescription ? (
          <p className="mt-3 max-w-prose whitespace-pre-line text-pretty text-sm leading-7 text-white/75">
            {team.projectDescription}
          </p>
        ) : (
          <p className="mt-3 text-sm text-white/55">El equipo no agregó una descripción del proyecto.</p>
        )}
      </section>

      <section aria-labelledby="history-heading" className="mt-10 border-t border-white/10 pt-7">
        <h2 id="history-heading" className="text-lg font-semibold">
          Historial
        </h2>
        <ol className="mt-4 space-y-3">
          {history.map((entry) => (
            <li key={entry.label} className="flex items-baseline gap-3 text-sm">
              <span aria-hidden="true" className="size-1.5 shrink-0 translate-y-[-1px] bg-brand-pink" />
              <span className="text-white/85">{entry.label}</span>
              <span className="text-white/50">{formatDateTime(entry.at)}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
