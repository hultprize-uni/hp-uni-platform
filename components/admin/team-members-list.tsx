import { Mail, MessageCircle } from "lucide-react";
import type { TeamDetailMember } from "@/lib/queries/admin-teams";
import { AVAILABILITY, INTERESTS, labelFor, SKILLS, type StoredMatchProfile } from "@/lib/matchmaking/profile";
import { isUniMemberView, whatsappLink } from "@/lib/admin/member-summary";
import { Avatar } from "./avatar";
import { BUTTON, pillClass, SURFACE } from "./ui";

export function TeamMembersList({ members }: { members: TeamDetailMember[] }) {
  // Con una sola persona (inscripción individual) no hay a quién liderar: el rol se asigna al formar el equipo.
  const showLeader = members.length > 1;
  return (
    <ul className="mt-3 grid gap-3 md:grid-cols-2">
      {members.map((member) => {
        const whatsapp = whatsappLink(member.phone);
        return (
          <li key={member.id} className={`${SURFACE} p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center gap-2">
              <Avatar name={member.name} />
              <p className="font-semibold [overflow-wrap:anywhere]">{member.name}</p>
              {showLeader && member.isLeader && <span className={pillClass("brand")}>Líder</span>}
              {isUniMemberView(member) && <span className={pillClass("info")}>Alumno UNI</span>}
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
            {member.matchProfile && <MatchProfile profile={member.matchProfile} />}
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`mailto:${member.email}`} className={BUTTON.secondary}>
                <Mail aria-hidden="true" className="size-4" />
                Escribir
              </a>
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={BUTTON.secondary}>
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

/** Respuestas con las que el sistema sugiere equipo. Quien prefiere ir solo no tiene criterios que mostrar. */
function MatchProfile({ profile }: { profile: StoredMatchProfile }) {
  const rows = profile.lookingForTeam
    ? [
        { label: "Perfil", value: profile.skill ? labelFor(SKILLS, profile.skill) : "Sin respuesta" },
        {
          label: "Temas",
          value: profile.interests.length
            ? profile.interests.map((item) => labelFor(INTERESTS, item)).join(", ")
            : "Sin respuesta",
        },
        {
          label: "Horarios",
          value: profile.availability.length
            ? profile.availability.map((item) => labelFor(AVAILABILITY, item)).join(", ")
            : "Sin respuesta",
        },
      ]
    : [];
  return (
    <div className="mt-4 border-t border-white/10 pt-3">
      <h3 className="text-sm font-semibold">Criterios de matchmaking</h3>
      {profile.lookingForTeam ? (
        <dl className="mt-2 space-y-1.5 text-sm">
          {rows.map(({ label, value }) => (
            <div key={label} className="flex gap-3">
              <dt className="w-20 shrink-0 text-white/50">{label}</dt>
              <dd className="min-w-0 text-white/85">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-white/65">Prefiere competir solo; no pidió ayuda para formar equipo.</p>
      )}
    </div>
  );
}
