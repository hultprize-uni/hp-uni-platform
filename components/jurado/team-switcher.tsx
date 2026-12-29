"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import type { AssignedTeamSummary } from "@/lib/queries/jury";
import { cn } from "@/lib/utils";

type Props = { slug: string; teams: AssignedTeamSummary[]; currentId: string };

/** Cambio de equipo: columna con nombres en pantallas anchas y tira de números en las angostas. */
export function TeamSwitcher({ slug, teams, currentId }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const sent = teams.filter((team) => team.evaluationState === "completed").length;

  // El equipo en pantalla queda a la vista sin mover la página.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !current) return;
    list.scrollLeft = current.offsetLeft - list.clientWidth / 2 + current.offsetWidth / 2;
    list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2;
  }, [currentId]);

  return (
    <nav aria-label="Tus equipos" className="min-w-0 lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100dvh-7.5rem)] lg:flex-col lg:self-start">
      <div className="mb-2 flex items-center justify-between px-1 text-sm">
        <span className="font-medium text-white/80">Equipos</span>
        <span className="tabular-nums text-white/60">
          <span className="font-semibold text-brand-pink-3">{sent}</span> / {teams.length}
          <span className="sr-only"> evaluados</span>
        </span>
      </div>
      <ol
        ref={listRef}
        className="relative -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:min-h-0 lg:flex-col lg:gap-0.5 lg:overflow-y-auto lg:px-1 lg:[scrollbar-width:thin]"
      >
        {teams.map((team, index) => {
          const current = team.id === currentId;
          const done = team.evaluationState === "completed";
          const draft = team.evaluationState === "in-progress";
          return (
            <li key={team.id} className="shrink-0">
              <Link
                href={`/jurado/${slug}/${team.id}`}
                aria-current={current ? "page" : undefined}
                title={team.name}
                className={cn(
                  "relative flex min-h-11 min-w-11 items-center justify-center gap-2.5 rounded text-sm transition-colors max-lg:border lg:justify-start lg:px-3",
                  current
                    ? "bg-brand-pink/15 font-semibold text-white max-lg:border-brand-pink"
                    : done
                      ? "text-white/70 hover:bg-white/5 hover:text-white max-lg:border-(--hp-success)/35"
                      : "text-white/80 hover:bg-white/5 hover:text-white max-lg:border-white/15",
                )}
              >
                <span className={cn("tabular-nums lg:w-5 lg:text-xs", current ? "lg:text-brand-pink-3" : "lg:text-white/45")}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="sr-only lg:not-sr-only lg:min-w-0 lg:flex-1 lg:truncate">{team.name}</span>
                {done ? (
                  <Check aria-label="Enviada" className="size-3.5 text-(--hp-success) max-lg:absolute max-lg:right-0.5 max-lg:top-0.5 lg:size-4" />
                ) : draft ? (
                  <span role="img" aria-label="Borrador" className="size-2 rounded-full bg-brand-yellow max-lg:absolute max-lg:right-1.5 max-lg:top-1.5" />
                ) : (
                  current && <ChevronRight aria-hidden="true" className="hidden size-4 text-brand-pink-3 lg:block" />
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
