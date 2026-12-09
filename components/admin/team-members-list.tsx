import { Mail, MessageCircle } from "lucide-react";
import type { TeamMemberView } from "@/lib/queries/admin-teams";
import { isUniMemberView, whatsappLink } from "@/lib/admin/member-summary";

const LINK = "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/15 px-3 text-sm text-white/80 hover:bg-white/5 hover:text-white";

export function TeamMembersList({ members }: { members: TeamMemberView[] }) {
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {members.map((member) => {
        const whatsapp = whatsappLink(member.phone);
        return (
          <li key={member.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="break-words font-semibold">{member.name}</p>
              {member.isLeader && (
                <span className="rounded-full border border-brand-pink/30 bg-brand-pink/10 px-2 py-0.5 text-[0.7rem] font-medium text-brand-pink-3">
                  Líder
                </span>
              )}
              {isUniMemberView(member) && (
                <span className="rounded-full border border-brand-cyan/30 bg-brand-cyan/10 px-2 py-0.5 text-[0.7rem] font-medium text-brand-cyan">
                  Alumno UNI
                </span>
              )}
            </div>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex gap-3">
                <dt className="w-20 shrink-0 text-white/50">Correo</dt>
                <dd className="min-w-0 break-all text-white/85">{member.email}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-20 shrink-0 text-white/50">Celular</dt>
                <dd className="tabular-nums text-white/85">{member.phone ?? "No indicado"}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-20 shrink-0 text-white/50">Código UNI</dt>
                <dd className="tabular-nums text-white/85">{member.universityCode ?? "No indicado"}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`mailto:${member.email}`} className={LINK}>
                <Mail aria-hidden="true" className="size-4" />
                Escribir
              </a>
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={LINK}>
                  <MessageCircle aria-hidden="true" className="size-4" />
                  WhatsApp
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
