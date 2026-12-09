import Link from "next/link";
import type { TeamRowView } from "@/lib/queries/admin-teams";
import { formatDate } from "./format";
import { ReviewActions } from "./review-actions";
import { TeamMembersInline } from "./team-members-inline";
import { TeamStatusBadge } from "./team-status-badge";
import motion from "./motion.module.css";

const HEAD = "px-4 py-3 text-left text-xs font-medium text-white/50";

/** Postulaciones en pantallas anchas: tabla con columnas alineadas para recorrer muchas filas con la vista. */
export function TeamTable({ teams }: { teams: TeamRowView[] }) {
  return (
    <div className="overflow-hidden border border-white/10">
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">Equipos y personas inscritas, con las pendientes de revisión primero</caption>
        <thead className="bg-white/[0.03]">
          <tr>
            <th scope="col" className={`${HEAD} w-[26%]`}>Equipo</th>
            <th scope="col" className={`${HEAD} w-[27%]`}>Integrantes</th>
            <th scope="col" className={`${HEAD} w-[19%]`}>Contacto del líder</th>
            <th scope="col" className={`${HEAD} w-[11%]`}>Estado</th>
            <th scope="col" className={`${HEAD} w-[17%]`}>Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {teams.map((team, index) => {
            const leader = team.members.find((member) => member.isLeader) ?? team.members[0];
            return (
              <tr
                key={team.id}
                style={{ "--i": index } as React.CSSProperties}
                className={`${motion.row} align-top transition-colors hover:bg-white/[0.03]`}
              >
                <th scope="row" className="px-4 py-4 text-left font-normal">
                  <Link
                    href={`/admin/inscripciones/${team.id}`}
                    className="break-words font-semibold leading-snug hover:text-brand-pink-3"
                  >
                    {team.name}
                  </Link>
                  <p className="mt-1 text-sm tabular-nums text-white/50">
                    {team.members.length} {team.members.length === 1 ? "integrante" : "integrantes"} · {formatDate(team.registeredAt)}
                  </p>
                </th>
                <td className="px-4 py-4">
                  <TeamMembersInline members={team.members} />
                </td>
                <td className="px-4 py-4 text-sm text-white/65">
                  {leader && (
                    <>
                      <p className="break-all">{leader.email}</p>
                      {leader.phone && <p className="mt-0.5 tabular-nums text-white/45">{leader.phone}</p>}
                    </>
                  )}
                </td>
                <td className="px-4 py-4">
                  <TeamStatusBadge status={team.status} />
                </td>
                <td className="px-4 py-4">
                  <ReviewActions
                    compact
                    teamId={team.id}
                    teamName={team.name}
                    status={team.status}
                    recipients={team.members.map((member) => member.email)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
