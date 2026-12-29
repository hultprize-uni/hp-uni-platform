"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/admin/avatar";
import { chipClass, pillClass, SURFACE } from "@/components/admin/ui";
import { partialAverage } from "@/lib/jurado/scoring";
import { formatScore, STAGE_INFO, type Stage } from "@/lib/jurado/stages";
import type { AssignedTeamSummary, CriterionView } from "@/lib/queries/jury";

type Filter = "todos" | "pendientes" | "enviadas";

type Props = { stage: Stage; closed: boolean; criteria: CriterionView[]; teams: AssignedTeamSummary[] };

function State({ team, total }: { team: AssignedTeamSummary; total: number }) {
  if (team.evaluationState === "completed")
    return (
      <span className={pillClass("success")}>
        <Check aria-hidden="true" className="size-3" />
        Enviada
      </span>
    );
  if (team.evaluationState === "in-progress")
    return (
      <span className={pillClass("warning")}>
        Borrador: {Object.keys(team.scores).length} de {total}
      </span>
    );
  return <span className={pillClass("neutral")}>Sin calificar</span>;
}

/** Equipos del jurado en la etapa, con su estado y el puntaje que lleva cada uno. */
export function AssignedTeams({ stage, closed, criteria, teams }: Props) {
  const [filter, setFilter] = useState<Filter>("todos");
  const { slug, label } = STAGE_INFO[stage];
  const sent = teams.filter((team) => team.evaluationState === "completed");
  const pending = teams.filter((team) => team.evaluationState !== "completed");
  const visible = filter === "todos" ? teams : filter === "enviadas" ? sent : pending;
  const filters: { value: Filter; label: string }[] = [
    { value: "todos", label: `Todos (${teams.length})` },
    { value: "pendientes", label: `Pendientes (${pending.length})` },
    { value: "enviadas", label: `Enviadas (${sent.length})` },
  ];

  return (
    <section aria-labelledby="equipos-asignados" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="equipos-asignados" className="text-xl font-semibold tracking-tight">
          Tus equipos de {label.toLowerCase()}
        </h2>
        {!closed && (
          <div role="group" aria-label="Filtrar equipos" className="flex flex-wrap gap-2">
            {filters.map((item) => (
              <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)} className={chipClass(filter === item.value)}>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <p role="status" className={`${SURFACE} mt-4 px-5 py-8 text-center text-sm text-white/70`}>
          {filter === "pendientes" ? "Ya enviaste la evaluación de todos tus equipos. Gracias." : "Todavía no envías ninguna evaluación."}
        </p>
      ) : (
        <ol className={`${SURFACE} mt-4 divide-y divide-white/10`}>
          {visible.map((team) => {
            const average = partialAverage(criteria, team.scores);
            return (
              <li key={team.id}>
                <Link
                  href={`/jurado/${slug}/${team.id}`}
                  className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.04] focus-visible:outline-offset-[-2px]! sm:gap-4 sm:px-5"
                >
                  <span aria-hidden="true" className="hidden w-6 text-xs tabular-nums text-white/45 sm:block">
                    {String(teams.indexOf(team) + 1).padStart(2, "0")}
                  </span>
                  <Avatar name={team.name} className="size-10 rounded! text-xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold [overflow-wrap:anywhere]">{team.name}</span>
                    {team.project && <span className="mt-0.5 line-clamp-1 text-xs leading-5 text-white/60">{team.project}</span>}
                    <span className="mt-2 block sm:hidden">
                      <State team={team} total={criteria.length} />
                    </span>
                  </span>
                  <span className="hidden shrink-0 sm:block">
                    <State team={team} total={criteria.length} />
                  </span>
                  <span className="w-12 shrink-0 text-right text-base font-semibold tabular-nums">
                    {average && <span className="sr-only">Tu puntaje: </span>}
                    <span className={average ? undefined : "text-white/35"}>{formatScore(average?.value ?? null)}</span>
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-pink-3 motion-reduce:transform-none"
                  />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
