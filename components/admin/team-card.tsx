import Link from "next/link";
import { Eye } from "lucide-react";
import type { TeamRowView } from "@/lib/queries/admin-teams";
import { formatDate } from "./format";
import { ReviewActions } from "./review-actions";
import { TeamMembersInline } from "./team-members-inline";
import { TeamStatusBadge } from "./team-status-badge";
import { secondaryClass } from "./review-styles";

/** Postulación en pantallas estrechas: una tarjeta con lo esencial y las acciones al pie. */
export function TeamCard({ team }: { team: TeamRowView }) {
  const leader = team.members.find((member) => member.isLeader) ?? team.members[0];
  return (
    <article className=" border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 break-words text-lg font-semibold leading-snug">
          <Link href={`/admin/inscripciones/${team.id}`} className="hover:text-brand-pink-3">
            {team.name}
          </Link>
        </h3>
        <TeamStatusBadge status={team.status} />
      </div>
      <p className="mt-1.5 text-sm tabular-nums text-white/55">
        {team.members.length} {team.members.length === 1 ? "integrante" : "integrantes"} · {formatDate(team.registeredAt)}
      </p>
      <div className="mt-3">
        <TeamMembersInline members={team.members} />
        {leader && <p className="mt-1 break-all text-sm text-white/50">{leader.email}</p>}
      </div>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-t border-white/10 pt-4">
        <ReviewActions
          teamId={team.id}
          teamName={team.name}
          status={team.status}
          recipients={team.members.map((member) => member.email)}
        />
        <Link
          href={`/admin/inscripciones/${team.id}`}
          aria-label={`Ver el detalle de ${team.name}`}
          className={`inline-flex items-center justify-center gap-1.5 border font-medium transition-colors ${secondaryClass()}`}
        >
          <Eye aria-hidden="true" className="size-4" />
          Ver detalle
        </Link>
      </div>
    </article>
  );
}
