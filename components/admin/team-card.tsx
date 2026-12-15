import Link from "next/link";
import type { TeamRowView } from "@/lib/queries/admin-teams";
import { Avatar } from "./avatar";
import { formatDate } from "./format";
import { ReviewActions } from "./review-actions";
import { TeamStatusBadge } from "./team-status-badge";

/** Postulación en pantallas estrechas: lo esencial y las acciones al pie. */
export function TeamCard({ team }: { team: TeamRowView }) {
  const leader = team.members.find((member) => member.isLeader) ?? team.members[0];
  return (
    <article className="p-4">
      <div className="flex items-start gap-3">
        <Avatar name={leader?.name ?? team.name} />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-snug [overflow-wrap:anywhere]">
            <Link href={`/admin/inscripciones/${team.id}`} className="inline-block py-0.5 underline-offset-4 hover:underline">
              {team.name}
            </Link>
          </h3>
          {leader && (
            <p className="text-sm text-white/65 [overflow-wrap:anywhere]">
              {leader.name}
              {team.members.length > 1 && ` y ${team.members.length - 1} más`}
            </p>
          )}
          <p className="mt-0.5 break-all text-xs text-white/55">{leader?.email}</p>
        </div>
        <TeamStatusBadge status={team.status} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs tabular-nums text-white/55">Recibido el {formatDate(team.registeredAt)}</span>
        <ReviewActions
          inRow
          teamId={team.id}
          teamName={team.name}
          status={team.status}
          memberCount={team.members.length}
          recipients={team.members.map((member) => member.email)}
        />
      </div>
    </article>
  );
}
