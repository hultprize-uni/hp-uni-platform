"use client";

import { useState, useTransition } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { sendJoinProposalAction, type SentProposal } from "@/lib/actions/admin/matchmaking";
import type { Completion } from "@/lib/matchmaking/engine";
import { AVAILABILITY, labelFor, SKILLS } from "@/lib/matchmaking/profile";
import type { Individual } from "@/lib/matchmaking/team-formation";
import { Avatar } from "./avatar";
import { BUTTON, pillClass, SURFACE } from "./ui";

type Props = {
  completions: Completion[];
  people: Individual[];
  onSent: (result: SentProposal & { teamName: string }) => void;
};

/** Equipos con lugar libre y la persona sola que mejor encaja en cada uno. */
export function CompletionList({ completions, people, onSent }: Props) {
  return (
    <section aria-labelledby="completions-heading" className="mt-8">
      <h2 id="completions-heading" className="text-base font-semibold">
        Completar equipos
      </h2>
      <p className="mt-1 text-sm leading-6 text-white/60">
        Equipos con lugar libre. La persona se suma solo si ella y quien lidera el equipo aceptan.
      </p>
      <ul className="mt-3 grid gap-4 md:grid-cols-2">
        {completions.map((completion) => {
          const person = people.find((item) => item.userId === completion.userId);
          return person ? (
            <CompletionCard key={completion.teamId} completion={completion} person={person} onSent={onSent} />
          ) : null;
        })}
      </ul>
    </section>
  );
}

function CompletionCard({
  completion,
  person,
  onSent,
}: {
  completion: Completion;
  person: Individual;
  onSent: Props["onSent"];
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await sendJoinProposalAction({ teamId: completion.teamId, userId: completion.userId });
        if (!result.success || !result.data) return setError(result.message);
        onSent({ ...result.data, teamName: completion.teamName });
      } catch {
        setError("No pudimos conectar con el servicio. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <li className={`${SURFACE} flex flex-col p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold">{completion.teamName}</h3>
          <p className="text-xs text-white/55">{completion.size} integrantes</p>
        </div>
        {completion.score !== null && (
          <span className={pillClass(completion.score >= 70 ? "success" : "neutral")}>
            Compatibilidad {completion.score} de 100
          </span>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2.5 rounded bg-(--hp-raised) p-2">
        <Avatar name={person.name} className="size-8 text-[0.6875rem]" />
        <span className="min-w-0 flex-1 truncate text-sm">{person.name}</span>
        {person.profile?.skill && <span className={pillClass("brand")}>{labelFor(SKILLS, person.profile.skill)}</span>}
      </div>
      <p className="mt-2 text-xs leading-5 text-white/55">
        {completion.score === null
          ? "El equipo no respondió las preguntas, así que no hay horarios que comparar."
          : `Pueden reunirse: ${completion.commonAvailability.map((value) => labelFor(AVAILABILITY, value)).join(", ")}`}
      </p>

      {error && (
        <p role="alert" className="mt-2 text-sm leading-6 text-[#ff9aa0]">
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-3">
        {confirming ? (
          <>
            <p className="w-full text-sm text-white/70">Se enviará un correo a la persona y a quien lidera el equipo.</p>
            <button type="button" disabled={pending} aria-busy={pending} onClick={send} className={BUTTON.primary}>
              {pending ? "Enviando..." : "Enviar correos"}
              {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
            </button>
            <button type="button" disabled={pending} onClick={() => setConfirming(false)} className={BUTTON.ghost}>
              Cancelar
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={BUTTON.secondary}
            aria-label={`Proponer que ${person.name} se sume a ${completion.teamName}`}
          >
            <UserPlus aria-hidden="true" />
            Proponer
          </button>
        )}
      </div>
    </li>
  );
}
