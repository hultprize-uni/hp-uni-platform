import Link from "next/link";
import type { TeamRowView } from "@/lib/queries/admin-teams";
import { Avatar } from "./avatar";
import { formatDate, formatDayMonth } from "./format";
import { ReviewActions } from "./review-actions";
import { TeamStatusBadge } from "./team-status-badge";
import { TH } from "./ui";
import motion from "./motion.module.css";

/** Postulaciones en pantallas anchas. Cada fila es un equipo, presentado por la persona que lo lidera. */
export function TeamTable({ teams }: { teams: TeamRowView[] }) {
  return (
    <table className="w-full table-fixed border-collapse text-left">
      <caption className="sr-only">Equipos inscritos, con los pendientes de revisión primero</caption>
      <thead className="bg-(--hp-panel-head)">
        <tr>
          <th scope="col" className={`${TH} w-[26%]`}>Postulante</th>
          <th scope="col" className={`${TH} w-[12%]`}>Código</th>
          <th scope="col" className={`${TH} w-[16%]`}>Equipo</th>
          <th scope="col" className={`${TH} w-[8%]`}>Recibido</th>
          <th scope="col" className={`${TH} w-[11%]`}>Estado</th>
          <th scope="col" className={`${TH} w-[27%] text-right`}>Acciones</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/10 border-y border-white/10">
        {teams.map((team, index) => {
          const leader = team.members.find((member) => member.isLeader) ?? team.members[0];
          const name = leader?.name ?? "Sin integrantes";
          return (
            <tr key={team.id} style={{ "--i": index } as React.CSSProperties} className={`${motion.row} transition-colors hover:bg-white/[0.03]`}>
              <th scope="row" className="px-4 py-3 text-left font-normal">
                <div className="flex items-center gap-3">
                  <Avatar name={name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium" title={name}>{name}</p>
                    <p className="truncate text-xs text-white/55" title={leader?.email}>{leader?.email}</p>
                  </div>
                </div>
              </th>
              <td className="px-4 py-3 text-sm tabular-nums text-white/75">{leader?.universityCode ?? "—"}</td>
              <td className="px-4 py-3">
                <Link
                  href={`/admin/inscripciones/${team.id}`}
                  className="block truncate py-0.5 text-sm underline-offset-4 hover:text-brand-pink-3 hover:underline"
                  title={team.name}
                >
                  {team.name}
                </Link>
                <span className="text-xs text-white/55">
                  {team.members.length} {team.members.length === 1 ? "integrante" : "integrantes"}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-sm tabular-nums text-white/75" title={formatDate(team.registeredAt)}>
                {formatDayMonth(team.registeredAt)}
              </td>
              <td className="px-4 py-3">
                <TeamStatusBadge status={team.status} />
              </td>
              <td className="px-4 py-3">
                <ReviewActions
                  inRow
                  teamId={team.id}
                  teamName={team.name}
                  status={team.status}
                  memberCount={team.members.length}
                  recipients={team.members.map((member) => member.email)}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
