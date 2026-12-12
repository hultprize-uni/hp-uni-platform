"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, Search, UsersRound, X } from "lucide-react";
import type { SentProposal } from "@/lib/actions/admin/matchmaking";
import type { Completion, Suggestion } from "@/lib/matchmaking/engine";
import { AVAILABILITY, INTERESTS, labelFor, SKILLS } from "@/lib/matchmaking/profile";
import type { SendProposalInput } from "@/lib/matchmaking/proposal";
import {
  hasUniMember,
  MAX_TEAM_SIZE,
  MIN_TEAM_SIZE,
  NEEDS_UNI_MESSAGE,
  seekState,
  summarizeSelection,
  type Individual,
  type SeekState,
} from "@/lib/matchmaking/team-formation";
import type { ProposalSummary } from "@/lib/queries/matchmaking";
import { Avatar } from "./avatar";
import { CompletionList } from "./completion-list";
import { PageHeader } from "./page-header";
import { ProposalList } from "./proposal-list";
import { SendProposalDialog } from "./send-proposal-dialog";
import { SuggestionList } from "./suggestion-list";
import { BUTTON, chipClass, FIELD, PAGE, pillClass, SURFACE } from "./ui";
import motion from "./motion.module.css";

type Filter = "TODOS" | SeekState;
type Tab = "SUGERENCIAS" | "PERSONAS" | "INVITACIONES";
type Draft = { members: Individual[]; origin: SendProposalInput["origin"] };

const FILTERS: { value: Filter; label: string }[] = [
  { value: "TODOS", label: "Todos" },
  { value: "BUSCA", label: "Buscan equipo" },
  { value: "SIN_PERFIL", label: "Sin respuestas" },
  { value: "SOLO", label: "Prefieren ir solos" },
];

// Permite buscar "nunez" y encontrar "Núñez".
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

type Props = {
  people: Individual[];
  suggestions: Suggestion[];
  completions: Completion[];
  proposals: ProposalSummary[];
};

/** Pestaña Formar equipos: enviar los grupos sugeridos, armar uno a mano y seguir las respuestas. */
export function MatchmakingView({ people, suggestions, completions, proposals }: Props) {
  const ideas = suggestions.length + completions.length;
  const [tab, setTab] = useState<Tab>(ideas ? "SUGERENCIAS" : "PERSONAS");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("TODOS");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // Distingue un grupo sugerido que se ajustó a mano de uno que las personas acordaron por su cuenta.
  const [selectionOrigin, setSelectionOrigin] = useState<SendProposalInput["origin"]>("ACORDADA");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sent, setSent] = useState<(SentProposal & { teamName: string }) | null>(null);

  // En el orden en que se eligieron; quien ya no está en la lista deja de contar.
  const selected = selectedIds.flatMap((id) => people.find((person) => person.userId === id) ?? []);
  const full = selected.length >= MAX_TEAM_SIZE;
  const ready = selected.length >= MIN_TEAM_SIZE;
  // Con el tamaño correcto, falta que alguien del grupo sea de la UNI para poder enviar.
  const missingUni = ready && !hasUniMember(selected);
  const canSend = ready && !missingUni;
  const open = proposals.filter((proposal) => proposal.status === "ENVIADA").length;
  const tabs: { value: Tab; label: string; count: number }[] = [
    { value: "SUGERENCIAS", label: "Sugerencias", count: ideas },
    { value: "PERSONAS", label: "Personas", count: people.length },
    { value: "INVITACIONES", label: "Invitaciones", count: open },
  ];

  const term = plain(query.trim());
  const visible = people.filter(
    (person) =>
      (filter === "TODOS" || seekState(person.profile) === filter) &&
      (!term || plain(`${person.name} ${person.email}`).includes(term)),
  );
  const count = (value: Filter) =>
    value === "TODOS" ? people.length : people.filter((person) => seekState(person.profile) === value).length;

  function toggle(id: string) {
    setSent(null);
    if (selected.length === 0) setSelectionOrigin("ACORDADA");
    setSelectedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function adjust(members: Individual[]) {
    setSent(null);
    setQuery("");
    setFilter("TODOS");
    setSelectedIds(members.map((member) => member.userId));
    setSelectionOrigin("SUGERIDA");
    setTab("PERSONAS");
  }

  const send = () => setDraft({ members: selected, origin: selectionOrigin });

  function showSent(result: SentProposal & { teamName: string }) {
    setDraft(null);
    setSelectedIds([]);
    setSent(result);
    setTab("INVITACIONES");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader
        title="Formar equipos"
        description="Personas inscritas por su cuenta. Propón grupos y cada participante decide si se une."
      />

      <div role="status">{sent && <SentBanner {...sent} />}</div>

      <div role="group" aria-label="Secciones" className="mt-6 flex gap-1 overflow-x-auto border-b border-white/10">
        {tabs.map(({ value, label, count }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={`-mb-px flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-1 text-[0.8125rem] font-semibold transition-colors sm:flex-none sm:gap-2 sm:px-4 sm:text-sm ${
              tab === value ? "border-brand-pink text-white" : "border-transparent text-white/60 hover:text-white"
            }`}
          >
            {label}
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-xs tabular-nums text-white/75 sm:px-2">{count}</span>
          </button>
        ))}
      </div>

      {tab === "SUGERENCIAS" && (
        <>
          {(suggestions.length > 0 || completions.length === 0) && (
            <SuggestionList
              suggestions={suggestions}
              people={people}
              onSend={(members) => setDraft({ members, origin: "SUGERIDA" })}
              onAdjust={adjust}
            />
          )}
          {completions.length > 0 && <CompletionList completions={completions} people={people} onSent={showSent} />}
        </>
      )}

      {tab === "INVITACIONES" && <ProposalList proposals={proposals} />}

      {tab === "PERSONAS" && (people.length === 0 ? (
        <div className={`${SURFACE} mt-4 px-6 py-12 text-center`}>
          <UsersRound aria-hidden="true" className="mx-auto size-8 text-white/40" />
          <h2 className="mt-3 text-base font-semibold">No hay personas sin equipo</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/65">
            Cuando alguien se inscriba de forma individual, aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-5">
          <section aria-labelledby="people-heading" className="min-w-0">
            <h2 id="people-heading" className="sr-only">
              Personas sin equipo
            </h2>
            <div className="relative">
              <label htmlFor="people-search" className="sr-only">
                Buscar por nombre o correo
              </label>
              <input
                id="people-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre o correo"
                className={`${FIELD} pl-10`}
              />
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/50" />
            </div>
            <div role="group" aria-label="Filtrar personas" className="mt-3 flex flex-wrap gap-2">
              {FILTERS.filter(({ value }) => value === "TODOS" || count(value) > 0).map(({ value, label }) => (
                <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={chipClass(filter === value)}>
                  {label}
                  <span className="tabular-nums text-white/55">{count(value)}</span>
                </button>
              ))}
            </div>

            {visible.length > 0 ? (
              <ul className={`${SURFACE} mt-4 divide-y divide-white/10 overflow-hidden`}>
                {visible.map((person) => {
                  const checked = selected.includes(person);
                  return (
                    <li key={person.userId}>
                      <PersonRow person={person} checked={checked} disabled={full && !checked} onToggle={() => toggle(person.userId)} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className={`${SURFACE} mt-4 px-6 py-10 text-center`}>
                <p className="text-sm text-white/65">Nadie coincide con la búsqueda.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("TODOS");
                  }}
                  className={`${BUTTON.secondary} mt-4`}
                >
                  Ver a todos
                </button>
              </div>
            )}
          </section>

          <aside aria-labelledby="draft-heading" className={`${SURFACE} sticky top-6 hidden p-4 lg:block`}>
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="draft-heading" className="text-base font-semibold">
                Nuevo equipo
              </h2>
              <p aria-live="polite" className="text-sm tabular-nums text-white/60">
                {selected.length} de {MAX_TEAM_SIZE}
              </p>
            </div>
            <ol className="mt-3 space-y-2">
              {Array.from({ length: MAX_TEAM_SIZE }, (_, seat) => {
                const person = selected[seat];
                return person ? (
                  <li key={person.userId} className="flex min-h-12 items-center gap-2.5 rounded bg-(--hp-raised) py-1 pl-2">
                    <Avatar name={person.name} className="size-8 text-[0.6875rem]" />
                    <span className="min-w-0 flex-1 truncate text-sm">{person.name}</span>
                    <button
                      type="button"
                      onClick={() => toggle(person.userId)}
                      aria-label={`Quitar a ${person.name}`}
                      className="flex size-10 shrink-0 items-center justify-center rounded text-white/55 transition-colors hover:text-white"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </li>
                ) : (
                  <li key={`seat-${seat}`} className="flex min-h-12 items-center gap-2.5 rounded border border-dashed border-white/15 pl-2 text-sm text-white/40">
                    <span aria-hidden="true" className="size-8 rounded-full border border-dashed border-white/20" />
                    Lugar libre
                  </li>
                );
              })}
            </ol>
            {ready && <Compatibility people={selected} />}
            {missingUni && (
              <p role="alert" className="mt-3 flex gap-2 text-sm leading-5 text-brand-yellow">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {NEEDS_UNI_MESSAGE}
              </p>
            )}
            <button type="button" disabled={!canSend} onClick={send} className={`${BUTTON.primary} mt-4 w-full`}>
              Enviar propuesta
            </button>
            {!ready && (
              <p className="mt-2 text-center text-xs text-white/55">Elige al menos {MIN_TEAM_SIZE} personas de la lista.</p>
            )}
          </aside>

          {selected.length > 0 && (
            <div className="sticky bottom-3 z-10 mt-3 flex items-center gap-3 rounded border border-white/20 bg-(--hp-raised) p-3 shadow-2xl lg:hidden">
              <div className="flex -space-x-2">
                {selected.map((person) => (
                  <Avatar key={person.userId} name={person.name} className="size-8 text-[0.6875rem] ring-2 ring-(--hp-raised)" />
                ))}
              </div>
              <p aria-live="polite" className="min-w-0 flex-1 text-sm leading-tight">
                {!ready ? "Elige una más" : missingUni ? "Falta alguien de la UNI" : `${selected.length} de ${MAX_TEAM_SIZE}`}
              </p>
              <button type="button" onClick={() => setSelectedIds([])} className={`${BUTTON.ghost} px-2`} aria-label="Quitar la selección">
                <X aria-hidden="true" />
              </button>
              <button type="button" disabled={!canSend} onClick={send} className={BUTTON.primary}>
                Enviar propuesta
              </button>
            </div>
          )}
        </div>
      ))}

      {draft && (
        <SendProposalDialog
          members={draft.members}
          origin={draft.origin}
          onClose={() => setDraft(null)}
          onSent={showSent}
        />
      )}
    </main>
  );
}

function SentBanner({ teamName, sent, failed }: SentProposal & { teamName: string }) {
  const Icon = failed.length ? CircleAlert : CircleCheck;
  return (
    <div
      className={`mt-6 flex gap-3 rounded border p-4 ${
        failed.length ? "border-brand-yellow/40 bg-brand-yellow/10" : "border-(--hp-success)/40 bg-(--hp-success)/10"
      }`}
    >
      <Icon aria-hidden="true" className={`size-6 shrink-0 ${failed.length ? "text-brand-yellow" : "text-(--hp-success)"}`} />
      <p className="min-w-0 text-sm leading-6">
        <span className="block break-words font-semibold">
          Propuesta «{teamName}» enviada a {sent === 1 ? "1 persona" : `${sent} personas`}
        </span>
        <span className="text-white/70">
          {failed.length
            ? `No pudimos escribir a ${failed.join(", ")}. Usa «Reenviar correo» en la propuesta.`
            : "Cuando respondan, el equipo se formará solo y aparecerá en Inscripciones."}
        </span>
      </p>
    </div>
  );
}

function PersonRow({ person, checked, disabled, onToggle }: { person: Individual; checked: boolean; disabled: boolean; onToggle: () => void }) {
  const state = seekState(person.profile);
  const { profile } = person;
  return (
    <label
      className={`flex gap-3 px-4 py-3.5 transition-colors ${checked ? "bg-brand-pink/10" : "hover:bg-white/[0.03]"} ${
        disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"
      }`}
    >
      <input type="checkbox" checked={checked} disabled={disabled} onChange={onToggle} className="mt-2.5 size-4 shrink-0 accent-brand-pink" />
      <Avatar name={person.name} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="break-words text-sm font-semibold">{person.name}</span>
          {person.isUni && <span className={pillClass("info")}>Alumno UNI</span>}
          {state === "BUSCA" && profile?.skill && <span className={pillClass("brand")}>{labelFor(SKILLS, profile.skill)}</span>}
          {state === "SIN_PERFIL" && <span className={pillClass("neutral")}>Sin respuestas</span>}
          {state === "SOLO" && <span className={pillClass("warning")}>Prefiere ir solo</span>}
          {person.accepted && <span className={pillClass("success")}>Ya tiene acceso</span>}
        </span>
        <span className="mt-0.5 block break-all text-xs leading-5 text-white/55">
          {person.email}
          {person.phone ? ` · ${person.phone}` : ""}
        </span>
        {state === "BUSCA" && profile && (
          <span className="mt-1.5 flex flex-col gap-x-4 gap-y-0.5 text-xs leading-5 text-white/80 sm:flex-row sm:flex-wrap">
            <span>
              <span className="text-white/45">Temas </span>
              {profile.interests.map((value) => labelFor(INTERESTS, value)).join(", ")}
            </span>
            <span>
              <span className="text-white/45">Puede </span>
              {profile.availability.map((value) => labelFor(AVAILABILITY, value)).join(", ")}
            </span>
          </span>
        )}
      </span>
    </label>
  );
}

/** Lo que conviene saber antes de juntar a estas personas: qué saben hacer y si pueden reunirse. */
function Compatibility({ people }: { people: Individual[] }) {
  const { skills, commonAvailability, unknown } = summarizeSelection(people);
  const answered = people.length - unknown;
  return (
    <dl className="mt-4 space-y-2 border-t border-white/10 pt-3 text-sm">
      {skills.length > 0 && (
        <div>
          <dt className="text-xs text-white/55">Perfiles</dt>
          <dd>{skills.map((value) => labelFor(SKILLS, value)).join(", ")}</dd>
        </div>
      )}
      {answered >= 2 && (
        <div>
          <dt className="text-xs text-white/55">Horarios en común</dt>
          <dd className={commonAvailability.length ? "" : "text-brand-yellow"}>
            {commonAvailability.length
              ? commonAvailability.map((value) => labelFor(AVAILABILITY, value)).join(", ")
              : "No coinciden en ninguno"}
          </dd>
        </div>
      )}
      {unknown > 0 && (
        <p className="text-xs text-white/55">
          {unknown === 1 ? "1 persona no respondió las preguntas." : `${unknown} personas no respondieron las preguntas.`}
        </p>
      )}
    </dl>
  );
}
