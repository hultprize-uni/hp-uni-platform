"use client";

import { Send, SlidersHorizontal, Sparkles } from "lucide-react";
import type { Suggestion } from "@/lib/matchmaking/engine";
import { AVAILABILITY, INTERESTS, labelFor, SKILLS } from "@/lib/matchmaking/profile";
import type { Individual } from "@/lib/matchmaking/team-formation";
import { Avatar } from "./avatar";
import { BUTTON, pillClass, SURFACE } from "./ui";

type Props = {
  suggestions: Suggestion[];
  people: Individual[];
  onSend: (members: Individual[]) => void;
  onAdjust: (members: Individual[]) => void;
};

/** Grupos armados por el sistema. La directiva decide cuáles envía y puede cambiarlos antes. */
export function SuggestionList({ suggestions, people, onSend, onAdjust }: Props) {
  if (!suggestions.length) {
    return (
      <div className={`${SURFACE} mt-4 px-6 py-12 text-center`}>
        <Sparkles aria-hidden="true" className="mx-auto size-8 text-white/40" />
        <h2 className="mt-3 text-base font-semibold">Todavía no hay grupos que sugerir</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/65">
          Se necesitan al menos dos personas que busquen equipo, hayan respondido las preguntas y coincidan en algún
          horario.
        </p>
      </div>
    );
  }

  return (
    <ul className="mt-4 grid gap-4 md:grid-cols-2">
      {suggestions.map((suggestion) => {
        const members = suggestion.memberIds.flatMap((id) => people.find((person) => person.userId === id) ?? []);
        const names = members.map((member) => member.name).join(", ");
        return (
          <li key={suggestion.memberIds.join()} className={`${SURFACE} flex flex-col p-4`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{members.length} personas</h2>
              <span className={pillClass(suggestion.score >= 70 ? "success" : "neutral")}>
                Compatibilidad {suggestion.score} de 100
              </span>
            </div>
            <ul className="mt-3 space-y-2.5">
              {members.map((member) => (
                <li key={member.userId} className="flex items-center gap-2.5">
                  <Avatar name={member.name} className="size-8 text-[0.6875rem]" />
                  <span className="min-w-0 flex-1 truncate text-sm">{member.name}</span>
                  {member.isUni && <span className={pillClass("info")}>UNI</span>}
                  {member.profile?.skill && (
                    <span className={pillClass("brand")}>{labelFor(SKILLS, member.profile.skill)}</span>
                  )}
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-sm">
              <div className="flex gap-2">
                <dt className="shrink-0 text-white/50">Pueden reunirse</dt>
                <dd>{suggestion.commonAvailability.map((value) => labelFor(AVAILABILITY, value)).join(", ")}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="shrink-0 text-white/50">Temas en común</dt>
                <dd>
                  {suggestion.sharedInterests.length
                    ? suggestion.sharedInterests.map((value) => labelFor(INTERESTS, value)).join(", ")
                    : "Ninguno"}
                </dd>
              </div>
            </dl>
            <div className="mt-auto flex flex-wrap gap-2 pt-4">
              <button type="button" onClick={() => onSend(members)} className={`${BUTTON.primary} flex-1`} aria-label={`Enviar propuesta a ${names}`}>
                <Send aria-hidden="true" />
                Enviar propuesta
              </button>
              <button type="button" onClick={() => onAdjust(members)} className={BUTTON.secondary} aria-label={`Cambiar integrantes del grupo de ${names}`}>
                <SlidersHorizontal aria-hidden="true" />
                Cambiar
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
