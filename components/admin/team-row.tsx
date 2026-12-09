import Link from "next/link";
import type { TeamRowView } from "@/lib/queries/admin-teams";
import { ReviewActions } from "./review-actions";
import { TeamStatusBadge } from "./team-status-badge";

const dateFormat = new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Lima" });

export function TeamRow({ team }: { team: TeamRowView }) {
  const leader = team.members.find((member) => member.isLeader) ?? team.members[0];
  return (
    <article className="rounded-xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-white/20 hover:bg-white/[0.05] sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-lg font-semibold">
              <Link
                href={`/admin/inscripciones/${team.id}`}
                className="hover:text-brand-pink-3 focus-visible:outline-2 focus-visible:outline-brand-pink"
              >
                {team.name}
              </Link>
            </h3>
            <TeamStatusBadge status={team.status} />
          </div>
          <p className="mt-2 text-sm text-white/60">
            {team.members.length} {team.members.length === 1 ? "integrante" : "integrantes"}
            {" · "}
            Inscrito el {dateFormat.format(new Date(team.registeredAt))}
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/75">
            {team.members.map((member) => (
              <li key={member.id} className="min-w-0">
                <span className="break-words">{member.name}</span>
                {member.universityCode && (
                  <span className="ml-1.5 text-xs text-white/40">{member.universityCode}</span>
                )}
              </li>
            ))}
          </ul>
          {leader && <p className="mt-2 break-all text-xs text-white/45">{leader.email}</p>}
          <Link
            href={`/admin/inscripciones/${team.id}`}
            className="mt-3 inline-flex min-h-9 items-center text-sm font-medium text-brand-pink-3 hover:text-white"
          >
            Ver detalle de la postulación
          </Link>
        </div>
        <ReviewActions teamId={team.id} teamName={team.name} status={team.status} />
      </div>
    </article>
  );
}
