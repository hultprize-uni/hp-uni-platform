import type { TeamMemberView } from "@/lib/queries/admin-teams";

export function TeamMembersList({ members }: { members: TeamMemberView[] }) {
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {members.map((member) => (
        <li key={member.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{member.name}</p>
            {member.isLeader && (
              <span className="rounded-full border border-brand-pink/30 bg-brand-pink/10 px-2 py-0.5 text-[0.65rem] font-medium text-brand-pink-3">
                Líder
              </span>
            )}
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-white/45">Correo</dt>
              <dd className="min-w-0 break-all text-white/80">{member.email}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-white/45">Celular</dt>
              <dd className="text-white/80">{member.phone ?? "No indicado"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-white/45">Código UNI</dt>
              <dd className="text-white/80">{member.universityCode ?? "No indicado"}</dd>
            </div>
          </dl>
        </li>
      ))}
    </ul>
  );
}
