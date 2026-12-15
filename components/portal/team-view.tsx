import { Mail, Phone, IdCard } from "lucide-react";
import { Avatar } from "@/components/admin/avatar";
import { pillClass, SURFACE } from "@/components/admin/ui";
import motion from "./portal.module.css";
import { SectionTitle } from "./section-title";

export type TeamMemberItem = {
  id: string;
  name: string;
  email: string;
  universityCode: string | null;
  phone: string | null;
  isLeader: boolean;
};

type Props = { teamName: string; registeredLabel: string; members: TeamMemberItem[]; currentUserName: string };

/** Equipo del participante: nombre, fecha de inscripción e integrantes con su contacto. Presentacional. */
export function TeamView({ teamName, registeredLabel, members, currentUserName }: Props) {
  // La etiqueta de líder solo tiene sentido cuando hay más de una persona.
  const showLeader = members.length > 1;

  return (
    <div className="space-y-8">
      <SectionTitle
        as="h1"
        title={teamName}
        description={`Inscrito el ${registeredLabel}. ${members.length} ${members.length === 1 ? "integrante" : "integrantes"}.`}
      />

      <section aria-labelledby="integrantes">
        <h2 id="integrantes" className="text-lg font-semibold">
          Integrantes
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {members.map((member, index) => (
            <li
              key={member.id}
              className={`${SURFACE} ${motion.rise} ${motion.lift} p-5`}
              style={{ "--i": index } as React.CSSProperties}
            >
              <div className="flex items-center gap-3">
                <Avatar name={member.name} className="size-11 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{member.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {member.name === currentUserName && <span className={pillClass("info")}>Tú</span>}
                    {showLeader && member.isLeader && <span className={pillClass("brand")}>Líder</span>}
                  </div>
                </div>
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2.5">
                  <dt className="sr-only">Correo</dt>
                  <Mail aria-hidden="true" className="size-4 shrink-0 text-white/45" />
                  <dd className="min-w-0 truncate text-white/80">{member.email}</dd>
                </div>
                <div className="flex items-center gap-2.5">
                  <dt className="sr-only">Código UNI</dt>
                  <IdCard aria-hidden="true" className="size-4 shrink-0 text-white/45" />
                  <dd className="text-white/80">{member.universityCode ?? "Sin código UNI"}</dd>
                </div>
                {member.phone && (
                  <div className="flex items-center gap-2.5">
                    <dt className="sr-only">Celular</dt>
                    <Phone aria-hidden="true" className="size-4 shrink-0 text-white/45" />
                    <dd className="text-white/80">{member.phone}</dd>
                  </div>
                )}
              </dl>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
