import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Lock, Users } from "lucide-react";
import { BUTTON, pillClass } from "@/components/admin/ui";
import motion from "@/components/portal/portal.module.css";
import type { AssignedTeam } from "@/lib/jurado/mock-data";
import { AssignedTeamCard } from "./assigned-team-card";

type Props = { firstName: string; teams: AssignedTeam[] };

/** Bienvenida del jurado: elegir la etapa a evaluar y retomar los equipos asignados. Presentacional. */
export function WelcomeView({ firstName, teams }: Props) {
  const evaluated = teams.filter((team) => team.evaluationStatus === "completed").length;
  const next = teams.find((team) => team.evaluationStatus !== "completed") ?? teams[0];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-9 sm:px-8 sm:pt-12">
      <section aria-labelledby="bienvenida">
        <h1 id="bienvenida" className="max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Hola, {firstName}. ¿Qué vas a evaluar hoy?
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65 sm:text-base">
          Las notas de semifinal y final se guardan por separado. Puedes editar una nota hasta que la directiva cierre la etapa.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article
            className={`${motion.rise} ${motion.lift} group flex flex-col overflow-hidden rounded border border-brand-pink/35 bg-(--hp-panel)`}
            style={{ "--i": 0 } as React.CSSProperties}
          >
            <div className="relative h-44 overflow-hidden">
              <Image
                src="/fotos/DSC05401.webp"
                alt=""
                fill
                sizes="(min-width: 768px) 28rem, 100vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-(--hp-panel) to-transparent" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-2xl font-semibold">Semifinal</h2>
                <span className={pillClass("info")}>Abierta</span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-white/70">
                <li className="flex items-center gap-2.5">
                  <Users aria-hidden="true" className="size-4 text-white/45" />
                  {teams.length} {teams.length === 1 ? "equipo" : "equipos"} · pitch de 4 minutos
                </li>
                <li className="flex items-center gap-2.5">
                  <Check aria-hidden="true" className="size-4 text-white/45" />
                  {evaluated} de {teams.length} evaluados
                </li>
              </ul>
              {next && (
                <Link href={`/jurado/equipos/${next.id}`} className={`${BUTTON.primary} mt-6 w-full`}>
                  {evaluated > 0 && evaluated < teams.length ? "Continuar la semifinal" : "Evaluar semifinal"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              )}
            </div>
          </article>

          <article
            className={`${motion.rise} flex flex-col overflow-hidden rounded border border-white/10 bg-(--hp-panel) opacity-80`}
            style={{ "--i": 1 } as React.CSSProperties}
          >
            <div className="relative h-44 overflow-hidden">
              <Image src="/fotos/ganador-1.webp" alt="" fill sizes="(min-width: 768px) 28rem, 100vw" className="object-cover grayscale" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-(--hp-panel) to-transparent" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-2xl font-semibold text-white/85">Final</h2>
                <span className={pillClass("neutral")}>
                  <Lock aria-hidden="true" className="size-3" />
                  Bloqueada
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-white/60">
                <li className="flex items-center gap-2.5">
                  <Users aria-hidden="true" className="size-4 text-white/40" />
                  Los mejores equipos de la semifinal
                </li>
                <li className="flex items-center gap-2.5">
                  <Lock aria-hidden="true" className="size-4 text-white/40" />
                  Se abre al cerrar la semifinal
                </li>
              </ul>
              <span className={`${BUTTON.secondary} mt-6 w-full cursor-not-allowed opacity-60`} aria-disabled="true">
                Aún no disponible
                <Lock aria-hidden="true" />
              </span>
            </div>
          </article>
        </div>
      </section>

      <section aria-labelledby="equipos-asignados" className="mt-12">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-lg font-semibold" id="equipos-asignados">
            Tus equipos
          </h2>
          <span className="text-xs text-white/50">Datos de demostración</span>
        </div>
        {teams.length > 0 ? (
          <ul className="space-y-3">
            {teams.map((team) => (
              <li key={team.id}>
                <AssignedTeamCard team={team} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
            <h3 className="text-base font-semibold">Aún no tienes equipos asignados</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/55">
              Cuando el equipo organizador te asigne propuestas, aparecerán aquí para su evaluación.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
